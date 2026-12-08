// Label changes from the page wait here until the sync's connection is free: IMAP runs one command
// at a time, and the connection is usually in IDLE. Each change answers with the state after it.

import type { LabelAction } from '../../shared/label-action.ts';
import type { Imap } from '../mail/imap.ts';
import { changeLabel } from './mailbox.ts';
import type { GmailState } from './types.ts';

interface Queued {
  readonly action: LabelAction;
  readonly done: PromiseWithResolvers<GmailState>;
}

// The label to show after a change: the new or renamed one, or none when it was deleted.
const shownAfter = (action: LabelAction, shown: string): string => {
  if (action.kind === 'delete' && action.name === shown) {
    return '';
  }
  if (action.kind === 'rename' && action.name === shown) {
    return action.to;
  }
  if (action.kind === 'rename' || action.kind === 'delete') {
    return shown;
  }
  return action.name;
};

/** Label changes waiting for the connection. */
export class LabelQueue {
  readonly #applied: Queued[] = [];
  readonly #waiting: Queued[] = [];

  /**
   * Queues a change.
   * @param action - The change.
   * @returns The state once it is done and the labels reloaded.
   */
  add(action: LabelAction): Promise<GmailState> {
    const queued: Queued = { action, done: Promise.withResolvers() };
    this.#waiting.push(queued);
    return queued.done.promise;
  }

  /**
   * Runs the waiting changes in Gmail; a failed one is rejected at once, the others wait for
   * {@link settle}.
   * @param imap - A signed-in connection.
   * @param shown - The label shown now.
   * @returns The label to show next; empty for the default one.
   */
  async apply(imap: Readonly<Imap>, shown: string): Promise<string> {
    let next = shown;
    for (const queued of this.#waiting.splice(0)) {
      try {
        // oxlint-disable-next-line no-await-in-loop -- IMAP runs one command at a time
        await changeLabel(imap, queued.action);
        next = shownAfter(queued.action, next);
        this.#applied.push(queued);
      } catch (error) {
        queued.done.reject(error);
      }
    }
    return next;
  }

  /**
   * Answers the applied changes.
   * @param state - The state after them.
   */
  settle(state: GmailState): void {
    for (const queued of this.#applied.splice(0)) {
      queued.done.resolve(state);
    }
  }

  /**
   * Rejects every change: the sync stopped.
   * @param error - Why.
   */
  rejectAll(error: Readonly<Error>): void {
    for (const queued of [...this.#applied.splice(0), ...this.#waiting.splice(0)]) {
      queued.done.reject(error);
    }
  }
}
