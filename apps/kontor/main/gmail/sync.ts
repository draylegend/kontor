// Live Gmail sync in the main process: loads the threads labeled `Kontor`, then polls
// `history.list` (2 quota units of the 6,000 a user gets per minute) and reloads them when the
// label changes. Polling, not Cloud Pub/Sub push: push needs Cloud Billing, the broad `pubsub`
// scope and IAM changes in the user's project; every 2.5 s is close enough to real time.

import { findKontorLabelId, listHistoryChanges, listKontorThreads } from './gmail-api.ts';
import { getGmailSession } from './sign-in.ts';
import type { GmailState } from './types.ts';

export type { GmailState } from './types.ts';

const ACTIVE_POLL_MS = 2500;
const BACKGROUND_POLL_MS = 15_000;
const LABEL_RETRY_MS = 10_000;
const ERROR_RETRY_MS = 5000;

export interface SyncTimings {
  readonly activePollMs?: number;
  readonly backgroundPollMs?: number;
  readonly errorRetryMs?: number;
  readonly isActive?: () => boolean;
  readonly labelRetryMs?: number;
}

const DEFAULT_TIMINGS: Required<SyncTimings> = {
  activePollMs: ACTIVE_POLL_MS,
  backgroundPollMs: BACKGROUND_POLL_MS,
  errorRetryMs: ERROR_RETRY_MS,
  isActive: () => true,
  labelRetryMs: LABEL_RETRY_MS,
};

export const DISCONNECTED_STATE: GmailState = {
  connected: false,
  error: '',
  labelMissing: false,
  lastSyncedAt: '',
  mode: 'idle',
  threads: [],
};

const LIVE = { connected: true, error: '', mode: 'polling' } as const;

const errorText = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
};

const now = (): string => new Date().toISOString();

const sleep = (ms: number, signal: Readonly<AbortSignal>): Promise<void> => {
  if (signal.aborted) {
    return Promise.resolve();
  }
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

/** The main-process Gmail sync: start, stop, manual refresh and the current state. */
export class GmailSync {
  #controller: AbortController | undefined;
  #current: GmailState = DISCONNECTED_STATE;
  #cursor = '';
  #labelId = '';
  readonly #onState: (state: GmailState) => void;
  // One sync at a time: the poll loop and Refresh share the cursor, so a second sync waits for
  // the first instead of racing it (an older snapshot would overwrite a newer one).
  #queue = Promise.resolve();
  // Start is shared: the window's first state request and the launch call run it once.
  #starting: Promise<GmailState> | undefined;
  readonly #timings: Required<SyncTimings>;

  /**
   * @param onState - Receives every state update so the window updates in real time.
   * @param timings - Interval overrides for fast unit tests, and the window's focus.
   */
  constructor(onState: (state: GmailState) => void, timings: SyncTimings = {}) {
    this.#onState = onState;
    this.#timings = { ...DEFAULT_TIMINGS, ...timings };
  }

  /** @returns The last published state. */
  state(): GmailState {
    return this.#current;
  }

  /** @returns The state after the first sync; starts polling when connected. */
  start(): Promise<GmailState> {
    this.#starting ??= this.#startOnce();
    return this.#starting;
  }

  /** Stops polling and forgets the cursor. */
  stop(): void {
    this.#reset();
    this.#starting = undefined;
    this.#publish(DISCONNECTED_STATE);
  }

  /** @returns The state after an immediate sync (or a start when not running). */
  async refresh(): Promise<GmailState> {
    const controller = this.#controller;
    if (controller === undefined || !this.#current.connected) {
      return this.start();
    }
    try {
      await this.#sync(controller.signal);
    } catch (error) {
      this.#publish({ ...this.#current, error: errorText(error) });
    }
    return this.#current;
  }

  #reset(): void {
    this.#controller?.abort();
    this.#controller = undefined;
    this.#cursor = '';
    this.#labelId = '';
  }

  #publish(next: GmailState): void {
    this.#current = next;
    this.#onState(next);
  }

  async #startOnce(): Promise<GmailState> {
    try {
      return await this.#run();
    } finally {
      this.#starting = undefined;
    }
  }

  async #run(): Promise<GmailState> {
    this.#reset();
    const controller = new AbortController();
    this.#controller = controller;
    try {
      await this.#sync(controller.signal);
    } catch (error) {
      if (!controller.signal.aborted) {
        this.#publish({ ...this.#current, ...LIVE, error: errorText(error) });
      }
    }
    void this.#poll(controller.signal);
    return this.#current;
  }

  // Each round schedules the next one instead of awaiting it, so no promise chain grows.
  async #poll(signal: Readonly<AbortSignal>): Promise<void> {
    await sleep(this.#waitMs(), signal);
    if (signal.aborted) {
      return;
    }
    try {
      await this.#sync(signal);
    } catch (error) {
      if (!signal.aborted) {
        this.#publish({ ...this.#current, error: errorText(error) });
        await sleep(this.#timings.errorRetryMs, signal);
      }
    }
    void this.#poll(signal);
  }

  #waitMs(): number {
    if (this.#current.labelMissing) {
      return this.#timings.labelRetryMs;
    }
    if (this.#timings.isActive()) {
      return this.#timings.activePollMs;
    }
    return this.#timings.backgroundPollMs;
  }

  async #sync(signal: Readonly<AbortSignal>): Promise<void> {
    const previous = this.#queue;
    const { promise, resolve } = Promise.withResolvers<void>();
    this.#queue = promise;
    try {
      await previous;
      if (!signal.aborted) {
        await this.#syncOnce(signal);
      }
    } finally {
      resolve();
    }
  }

  async #syncOnce(signal: Readonly<AbortSignal>): Promise<void> {
    const session = await getGmailSession();
    if (session === undefined) {
      this.stop();
      return;
    }
    if (!(await this.#hasLabel(session.accessToken, signal))) {
      return;
    }
    if (this.#cursor !== '' && !(await this.#changed(session.accessToken, signal))) {
      return;
    }
    await this.#reload(session.accessToken, signal);
  }

  async #reload(accessToken: string, signal: Readonly<AbortSignal>): Promise<void> {
    const snapshot = await listKontorThreads(accessToken, this.#labelId, signal);
    this.#cursor = snapshot.historyId;
    this.#publish({ ...LIVE, labelMissing: false, lastSyncedAt: now(), threads: snapshot.threads });
  }

  async #hasLabel(accessToken: string, signal: Readonly<AbortSignal>): Promise<boolean> {
    if (this.#labelId === '') {
      this.#labelId = await findKontorLabelId(accessToken, signal);
    }
    if (this.#labelId === '') {
      this.#publish({ ...LIVE, labelMissing: true, lastSyncedAt: now(), threads: [] });
      return false;
    }
    return true;
  }

  // False when the label is unchanged since the cursor; then only the sync time moves.
  async #changed(accessToken: string, signal: Readonly<AbortSignal>): Promise<boolean> {
    const delta = await listHistoryChanges(
      accessToken,
      { historyId: this.#cursor, labelId: this.#labelId },
      signal,
    );
    if (delta.expired || delta.changed) {
      return true;
    }
    this.#cursor = delta.historyId;
    this.#publish({ ...this.#current, ...LIVE, lastSyncedAt: now() });
    return false;
  }
}
