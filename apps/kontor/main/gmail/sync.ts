// Live Gmail sync in the main process over IMAP IDLE: Gmail pushes every change of the shown label
// on an open connection, and its threads reload at once. No polling and no Cloud Pub/Sub (that
// needs a billing account and IAM setup in the user's project). IMAP tells nothing when a label is
// created, renamed or deleted in Gmail, so the label list is read again on every wake-up: a change
// in the mailbox, a change from the page, a renewed IDLE.

import { Check } from 'typebox/value';

import { errorText } from '../../shared/error-text.ts';
import { LabelActionSchema } from '../../shared/label-action.ts';
import type { LabelAction } from '../../shared/label-action.ts';
import type { Imap, ImapServer } from '../mail/imap.ts';
import { gmailAddress } from './gmail-api.ts';
import { LabelQueue } from './label-queue.ts';
import { GMAIL_IMAP, listLabels, listThreads, openGmail, selectLabel } from './mailbox.ts';
import { getGmailSession } from './sign-in.ts';
import type { GmailState } from './types.ts';

export type { GmailState } from './types.ts';

// IDLE is renewed well before servers drop it (RFC 2177: after 30 minutes at the earliest).
const IDLE_MS = 540_000;
// Shown until the user picks another label, and when the shown one is deleted.
const DEFAULT_LABEL = 'INBOX';
const ERROR_RETRY_MS = 5000;

export interface SyncOptions {
  readonly errorRetryMs?: number;
  readonly idleMs?: number;
  readonly server?: ImapServer;
}

const DEFAULTS: Required<SyncOptions> = {
  errorRetryMs: ERROR_RETRY_MS,
  idleMs: IDLE_MS,
  server: GMAIL_IMAP,
};

export const DISCONNECTED_STATE: GmailState = {
  connected: false,
  error: '',
  label: '',
  labels: [],
  threads: [],
};

const sleep = (ms: number, signal: Readonly<AbortSignal>): Promise<void> => {
  const { promise, resolve } = Promise.withResolvers<void>();
  const onAbort = (): void => {
    clearTimeout(timer);
    resolve();
  };
  const timer = setTimeout(() => {
    signal.removeEventListener('abort', onAbort);
    resolve();
  }, ms);
  signal.addEventListener('abort', onAbort, { once: true });
  return promise;
};

type Ready = (state: GmailState) => void;

/** The main-process Gmail sync: start, stop and the current state. */
export class GmailSync {
  #controller: AbortController | undefined;
  #current: GmailState = DISCONNECTED_STATE;
  // True after a connection delivered threads: when it drops, the next one starts at once.
  #healthy = false;
  #label = DEFAULT_LABEL;
  readonly #queue = new LabelQueue();
  readonly #onState: (state: GmailState) => void;
  readonly #options: Required<SyncOptions>;
  // Start is shared: the window's first state request and the launch call run it once.
  #starting: Promise<GmailState> | undefined;
  // Ends the current IDLE early, so a change from the page runs at once.
  #wake: AbortController | undefined;

  /**
   * @param onState - Receives every state update so the window updates in real time.
   * @param options - Faster retries and a local server for unit tests.
   */
  constructor(onState: (state: GmailState) => void, options: SyncOptions = {}) {
    this.#onState = onState;
    this.#options = { ...DEFAULTS, ...options };
  }

  /** @returns The last published state. */
  state(): GmailState {
    return this.#current;
  }

  /** @returns The state after the first load; keeps syncing while connected. */
  start(): Promise<GmailState> {
    this.#starting ??= this.#begin();
    return this.#starting;
  }

  /**
   * Shows, creates, renames or deletes a label in Gmail.
   * @param action - The change.
   * @returns The state after it.
   */
  changeLabel(action: LabelAction): Promise<GmailState> {
    // The page's input crosses RPC unchecked: its type is only a promise.
    if (!Check(LabelActionSchema, action)) {
      return Promise.reject(new Error('Label names must not be empty'));
    }
    if (!this.#current.connected) {
      return Promise.reject(new Error('Gmail is not connected'));
    }
    const done = this.#queue.add(action);
    this.#wake?.abort();
    return done;
  }

  /** Stops syncing and closes the connection. */
  stop(): void {
    this.#queue.rejectAll(new Error('Gmail sync stopped'));
    this.#controller?.abort();
    this.#controller = undefined;
    this.#starting = undefined;
    this.#publish(DISCONNECTED_STATE);
  }

  #publish(next: GmailState): void {
    this.#current = next;
    this.#onState(next);
  }

  async #begin(): Promise<GmailState> {
    this.#controller?.abort();
    const controller = new AbortController();
    this.#controller = controller;
    const ready = Promise.withResolvers<GmailState>();
    void this.#loop(controller.signal, ready.resolve);
    try {
      return await ready.promise;
    } finally {
      this.#starting = undefined;
    }
  }

  async #loop(signal: Readonly<AbortSignal>, ready: Ready): Promise<void> {
    while (!signal.aborted) {
      // oxlint-disable-next-line no-await-in-loop -- one connection after the other
      await this.#attempt(signal, ready);
    }
  }

  // Servers close long connections: one that delivered threads is retried at once and quietly;
  // a failing one shows its error and waits.
  async #attempt(signal: Readonly<AbortSignal>, ready: Ready): Promise<void> {
    try {
      await this.#connect(signal, ready);
    } catch (error) {
      if (this.#retryLater(error, signal)) {
        ready(this.#current);
        await sleep(this.#options.errorRetryMs, signal);
      }
    }
  }

  #retryLater(error: unknown, signal: Readonly<AbortSignal>): boolean {
    if (signal.aborted) {
      return false;
    }
    if (this.#healthy) {
      this.#healthy = false;
      return false;
    }
    this.#publish({ ...this.#current, connected: true, error: errorText(error) });
    return true;
  }

  async #connect(signal: Readonly<AbortSignal>, ready: Ready): Promise<void> {
    const session = await getGmailSession();
    if (session === undefined) {
      this.stop();
      ready(this.#current);
      return;
    }
    const email = await gmailAddress(session.accessToken, signal);
    const imap = await openGmail(email, session.accessToken, this.#options.server);
    try {
      await this.#watch(imap, signal, ready);
    } finally {
      imap.close();
    }
  }

  async #watch(imap: Readonly<Imap>, signal: Readonly<AbortSignal>, ready: Ready): Promise<void> {
    while (!signal.aborted) {
      // oxlint-disable-next-line no-await-in-loop -- one round per change
      await this.#round(imap, signal, ready);
    }
  }

  async #round(imap: Readonly<Imap>, signal: Readonly<AbortSignal>, ready: Ready): Promise<void> {
    const next = await this.#queue.apply(imap, this.#label);
    const labels = await listLabels(imap);
    // Falls back when the label is gone, deleted here or in Gmail.
    this.#label = labels.find(label => label.name === next)?.name ?? DEFAULT_LABEL;
    const threads = await listThreads(imap, await selectLabel(imap, this.#label));
    this.#publish({ connected: true, error: '', label: this.#label, labels, threads });
    this.#healthy = true;
    ready(this.#current);
    this.#queue.settle(this.#current);
    this.#wake = new AbortController();
    await imap.idle(this.#options.idleMs, AbortSignal.any([signal, this.#wake.signal]));
  }
}
