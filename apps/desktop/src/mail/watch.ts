import { on } from 'node:events';

import type { Mail } from '@kontor/rpc';
import type { FetchOptions, ImapFlow } from 'imapflow';

import { toMail } from './to-mail';

// shortcut: only the newest 50 messages on connect; add paging when the UI scrolls back further.
const recent = 50;

/**
 * Yields INBOX in batches: first the newest messages, then new ones as they arrive. The first batch
 * may be empty.
 *
 * Never finishes by itself: throws when the connection drops or `signal` aborts, and logs out.
 *
 * After a reconnect pass `lastKnownUid`, the last message you already have, to get only newer ones.
 */
export async function* watch(connection: ImapFlow, signal: AbortSignal, lastKnownUid = 0) {
  // Logs out however this ends, without hiding the error that ended it.
  await using client = connection;
  // `on` below stops listening on abort, but the logout after it can still fail; unheard, that
  // error would crash the app.
  client.on('error', () => {});
  // Subscribed first, so mail that arrives while INBOX loads is not missed.
  // Also rejects when the connection drops.
  const pushes = on(client, 'exists', { signal, close: ['close'] });
  const inbox = await client.mailboxOpen('INBOX', { readOnly: true });

  /** Fetches the messages from `range` not yielded yet, e.g. `117:*` is 117 up to the newest. */
  const fetch = async (range: string, options?: FetchOptions) => {
    const mails: Mail[] = [];
    for await (const msg of client.fetch(
      range,
      { uid: true, envelope: true, flags: true },
      options,
    )) {
      // `n:*` also returns the last message when it is below n.
      if (msg.uid <= lastKnownUid) continue;
      mails.push(toMail(msg.uid, msg.envelope, msg.flags));
      lastKnownUid = msg.uid;
    }
    return mails;
  };

  // Even when empty: the first batch tells the caller that the mailbox is connected.
  if (lastKnownUid > 0) {
    // shortcut: trusts UIDs across reconnects; start over when the server changes UIDVALIDITY.
    yield fetch(`${lastKnownUid + 1}:*`, { uid: true });
  } else {
    // The newest 50, by index (1 is the oldest message).
    yield fetch(`${Math.max(1, inbox.exists - recent + 1)}:*`);
  }
  // imapflow idles between commands and emits `exists` when the server reports new mail.
  for await (const _ of pushes) {
    // By UID: removing a message shifts the indexes after it, UIDs never change.
    const mails = await fetch(`${lastKnownUid + 1}:*`, { uid: true });
    if (mails.length > 0) yield mails;
  }
  // imapflow emits `close` without `error` when the server hangs up.
  throw new Error('The server closed the connection');
}
