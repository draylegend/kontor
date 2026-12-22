import { on } from 'node:events';

import type { Mail } from '@kontor/rpc';
import type { ImapFlow } from 'imapflow';

import { toMail } from './to-mail';

// shortcut: only the newest 50 messages on connect; add paging when the UI scrolls back further.
const recent = 50;

/**
 * Yields the newest messages of INBOX, then each new batch as the server pushes it (IDLE). Ends
 * only by rejecting: when `signal` aborts or the connection drops. Logs out when it ends.
 */
export async function* watch(connection: ImapFlow, signal: AbortSignal) {
  // Logs out however this ends, without hiding the error that ended it.
  await using client = connection;
  // `on` below stops listening on abort, but the logout after it can still fail; unheard, that
  // error would crash the app.
  client.on('error', () => {});
  // Subscribed first, so mail that arrives while INBOX loads is not missed.
  // Also rejects when the connection drops.
  const pushes = on(client, 'exists', { signal, close: ['close'] });
  const inbox = await client.mailboxOpen('INBOX', { readOnly: true });
  // UID of the first message not yielded yet.
  let next = 1;

  /** Fetches the messages from `range` not yielded yet, e.g. `117:*` is 117 up to the newest. */
  const fetch = async (range: string, byUid = false) => {
    const mails: Mail[] = [];
    for await (const msg of client.fetch(range, { uid: true, envelope: true }, { uid: byUid })) {
      // `n:*` also returns the last message when it is below n.
      if (msg.uid < next) continue;
      mails.push(toMail(msg.uid, msg.envelope));
      next = msg.uid + 1;
    }
    return mails;
  };

  // The newest 50 by index (1 is the oldest message).
  if (inbox.exists > 0) yield await fetch(`${Math.max(1, inbox.exists - recent + 1)}:*`);
  // imapflow idles between commands and emits `exists` when the server reports new mail.
  for await (const _ of pushes) {
    // By UID: removing a message shifts the indexes after it, UIDs never change.
    const mails = await fetch(`${next}:*`, true);
    if (mails.length > 0) yield mails;
  }
  // imapflow emits `close` without `error` when the server hangs up.
  throw new Error('The server closed the connection');
}
