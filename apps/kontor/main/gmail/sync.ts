// Live Gmail sync in the main process over IMAP IDLE: Gmail pushes every change of the `Kontor`
// label on an open connection, and the threads reload at once. No polling and no Cloud Pub/Sub
// (that needs a billing account and IAM setup in the user's project).

import { errorText } from '../../shared/error-text.ts';
import type { Imap, ImapServer } from '../mail/imap.ts';
import { gmailAddress } from './gmail-api.ts';
import { GMAIL_IMAP, listThreads, openGmail, selectKontor } from './mailbox.ts';
import { getGmailSession } from './sign-in.ts';
import type { GmailState } from './types.ts';

export type { GmailState } from './types.ts';

// IDLE is renewed well before servers drop it (RFC 2177: after 30 minutes at the earliest).
const IDLE_MS = 540_000;
// Gmail sends nothing when a label is created, so a missing `Kontor` label is checked again.
const LABEL_RETRY_MS = 10_000;
const ERROR_RETRY_MS = 5000;

export interface SyncOptions {
  readonly errorRetryMs?: number;
  readonly idleMs?: number;
  readonly labelRetryMs?: number;
  readonly server?: ImapServer;
}

const DEFAULTS: Required<SyncOptions> = {
  errorRetryMs: ERROR_RETRY_MS,
  idleMs: IDLE_MS,
  labelRetryMs: LABEL_RETRY_MS,
  server: GMAIL_IMAP,
};

export const DISCONNECTED_STATE: GmailState = {
  connected: false,
  error: '',
  labelMissing: false,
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
  readonly #onState: (state: GmailState) => void;
  readonly #options: Required<SyncOptions>;
  // Start is shared: the window's first state request and the launch call run it once.
  #starting: Promise<GmailState> | undefined;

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

  /** Stops syncing and closes the connection. */
  stop(): void {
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
    const count = await selectKontor(imap);
    if (count === undefined) {
      this.#publish({ ...DISCONNECTED_STATE, connected: true, labelMissing: true });
      ready(this.#current);
      await sleep(this.#options.labelRetryMs, signal);
      return;
    }
    this.#publish({
      ...DISCONNECTED_STATE,
      connected: true,
      threads: await listThreads(imap, count),
    });
    this.#healthy = true;
    ready(this.#current);
    await imap.idle(this.#options.idleMs, signal);
  }
}
