import type { ImapFlow } from 'imapflow';

/**
 * Signals in `changes` that the open mailbox has new mail or other flags; `wake` signals by hand.
 *
 * Never ends by itself: throws when the connection drops or `signal` aborts.
 */
export const watchChanges = (client: ImapFlow, signal: AbortSignal) => {
  signal.throwIfAborted();
  let controller: ReadableStreamDefaultController<true> | undefined;
  const changes = new ReadableStream<true>({
    start: created => {
      controller = created;
    },
  });
  // One waiting signal is enough: the next fetch gets everything that changed until then.
  const wake = () => {
    if (controller?.desiredSize === 1) controller.enqueue(true);
  };
  const stop = () => controller?.error(signal.reason);
  client.on('exists', wake);
  client.on('flags', wake);
  // Stays subscribed: an error during the logout that nobody hears would crash the app.
  client.on('error', error => controller?.error(error));
  // imapflow emits `close` without `error` when the server hangs up.
  client.on('close', () => {
    // The signal outlives the connection: it is shared by all reconnects.
    signal.removeEventListener('abort', stop);
    controller?.error(new Error('The server closed the connection'));
  });
  signal.addEventListener('abort', stop);
  return { changes, wake };
};
