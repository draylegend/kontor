// A minimal IMAP client (RFC 9051) on Bun's TLS sockets, no library: tagged commands, untagged
// data collected per command, and IDLE (RFC 2177) for changes pushed by the server in real time.
// IMAP, not a provider's REST API, so one client serves every mail provider.

import type { Socket } from 'bun';

import { parseResponse } from './imap-parser.ts';
import type { ImapResponse } from './imap-parser.ts';

export type { ImapResponse, ImapValue } from './imap-parser.ts';

export interface ImapServer {
  readonly hostname: string;
  readonly port: number;
  // Off only for tests against a local plain-TCP server.
  readonly tls: boolean;
}

interface Pending {
  readonly tag: string;
  readonly untagged: ImapResponse[];
  readonly done: PromiseWithResolvers<readonly ImapResponse[]>;
}

// Untagged data that means the selected mailbox changed.
const CHANGES = new Set(['EXISTS', 'EXPUNGE', 'FETCH']);

// Runs `run` when `signal` aborts, at once if it already has.
const onAbort = (signal: Readonly<AbortSignal>, run: () => void): void => {
  if (signal.aborted) {
    run();
  }
  signal.addEventListener('abort', run, { once: true });
};

/** One connection to an IMAP server. */
export class Imap {
  #buffer = new Uint8Array();
  #closed: Error | undefined;
  #counter = 0;
  readonly #greeting = Promise.withResolvers<void>();
  #onContinue: (() => void) | undefined;
  #onUntagged: ((response: ImapResponse) => void) | undefined;
  #pending: Pending | undefined;
  #socket: Socket | undefined;

  /**
   * Connects and waits for the server's greeting.
   * @param server - Host, port and TLS.
   * @returns The connected client.
   */
  static async connect(server: ImapServer): Promise<Imap> {
    const imap = new Imap();
    imap.#socket = await Bun.connect({
      hostname: server.hostname,
      port: server.port,
      socket: {
        close: () => {
          imap.#fail(new Error('IMAP connection closed'));
        },
        // oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- Bun's socket, buffer and error types have no readonly form
        data: (_socket: Readonly<Socket>, data: Readonly<Buffer>) => {
          imap.#receive(data);
        },
        // oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- Bun's socket, buffer and error types have no readonly form
        error: (_socket: Readonly<Socket>, error: Readonly<Error>) => {
          imap.#fail(error);
        },
      },
      tls: server.tls,
    });
    await imap.#greeting.promise;
    return imap;
  }

  /**
   * Sends one command; a continuation request (a failed SASL login) gets an empty answer.
   * @param command - The command without its tag, e.g. `SELECT "INBOX"`.
   * @returns The untagged responses received while it ran.
   */
  command(command: string): Promise<readonly ImapResponse[]> {
    if (this.#closed !== undefined) {
      return Promise.reject(this.#closed);
    }
    this.#counter += 1;
    const pending: Pending = {
      done: Promise.withResolvers(),
      tag: `k${String(this.#counter)}`,
      untagged: [],
    };
    this.#pending = pending;
    this.#socket?.write(`${pending.tag} ${command}\r\n`);
    return pending.done.promise;
  }

  /**
   * Waits in IDLE until the selected mailbox changes, `ms` passes or `signal` aborts.
   * @param ms - The longest wait; servers drop IDLE after about 30 minutes (RFC 2177).
   * @param signal - Ends the wait early.
   */
  async idle(ms: number, signal: Readonly<AbortSignal>): Promise<void> {
    const started = Promise.withResolvers<void>();
    const wake = Promise.withResolvers<void>();
    this.#onContinue = started.resolve;
    this.#onUntagged = response => {
      if (CHANGES.has(String(response.values[0]))) {
        wake.resolve();
      }
    };
    const finished = this.command('IDLE');
    await Promise.race([started.promise, finished]);
    onAbort(AbortSignal.any([signal, AbortSignal.timeout(ms)]), wake.resolve);
    await Promise.race([wake.promise, finished]);
    await this.#endIdle(finished);
  }

  /** Logs out and closes the connection; never throws. */
  close(): void {
    this.#socket?.end();
    this.#fail(new Error('IMAP connection closed'));
  }

  async #endIdle(finished: Readonly<Promise<readonly ImapResponse[]>>): Promise<void> {
    this.#onContinue = undefined;
    this.#onUntagged = undefined;
    this.#socket?.write('DONE\r\n');
    await finished;
  }

  #fail(error: Readonly<Error>): void {
    this.#closed ??= error;
    this.#greeting.reject(error);
    this.#pending?.done.reject(error);
    this.#pending = undefined;
  }

  // oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- Bun's socket, buffer and error types have no readonly form
  #receive(data: Readonly<Uint8Array>): void {
    const buffer = new Uint8Array(this.#buffer.length + data.length);
    buffer.set(this.#buffer);
    buffer.set(data, this.#buffer.length);
    this.#buffer = buffer;
    for (let next = parseResponse(this.#buffer); next; next = parseResponse(this.#buffer)) {
      this.#buffer = this.#buffer.subarray(next.length);
      this.#handle(next.response);
    }
  }

  #handle(response: ImapResponse): void {
    const pending = this.#pending;
    if (response.tag === '+') {
      this.#continue();
    } else if (response.tag === '*') {
      this.#greeting.resolve();
      this.#onUntagged?.(response);
      pending?.untagged.push(response);
    } else if (pending?.tag === response.tag) {
      this.#pending = undefined;
      this.#finish(pending, response);
    }
  }

  #continue(): void {
    if (this.#onContinue === undefined) {
      this.#socket?.write('\r\n');
    } else {
      this.#onContinue();
    }
  }

  // oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- collects responses
  #finish(pending: Pending, response: ImapResponse): void {
    if (response.kind === 'OK') {
      pending.done.resolve(pending.untagged);
    } else {
      pending.done.reject(new Error(`IMAP ${response.kind}: ${response.text}`));
    }
  }
}
