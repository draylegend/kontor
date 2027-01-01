import type { Mail } from '@kontor/rpc';
import type { FetchOptions, ImapFlow } from 'imapflow';

import { toMail } from './to-mail';
import { watchChanges } from './watch-changes';

// shortcut: only the newest 50 messages on connect; add paging when the UI scrolls back further.
const recent = 50;

/**
 * Yields INBOX in batches: first the newest messages, then new and changed ones, e.g. read
 * elsewhere. The first batch may be empty, and a message may come again unchanged.
 *
 * Never finishes by itself: throws when the connection drops or `signal` aborts, and logs out.
 *
 * After a reconnect pass `lastKnownUid`, the last message you already have, to get only newer ones.
 */
export async function* watch(connection: ImapFlow, signal: AbortSignal, lastKnownUid = 0) {
  // Logs out however this ends, without hiding the error that ended it.
  await using client = connection;
  // Subscribed first, so what changes while INBOX loads is not missed.
  const { changes, wake } = watchChanges(client, signal);
  const inbox = await client.mailboxOpen('INBOX', { readOnly: true });
  // The oldest message to report.
  let oldest = lastKnownUid + 1;
  // Stays as it was on opening: servers may report changes out of order (RFC 7162), so a later
  // state could hide a mail not reported yet.
  const changedSince = inbox.highestModseq;

  /** Fetches the messages from `range`, e.g. `117:*` is 117 up to the newest. */
  const fetch = async (range: string, options?: FetchOptions) => {
    const mails: Mail[] = [];
    for await (const msg of client.fetch(
      range,
      { uid: true, envelope: true, flags: true },
      options,
    )) {
      // Not an answer but a change the server reported meanwhile: has flags only.
      if (!msg.envelope) wake();
      // `n:*` also returns the last message when it is below n.
      else if (msg.uid >= oldest) mails.push(toMail(msg.uid, msg.envelope, msg.flags));
    }
    return mails;
  };

  // Even when empty: the first batch tells the caller that the mailbox is connected.
  if (lastKnownUid > 0) {
    // shortcut: trusts UIDs across reconnects; start over when the server changes UIDVALIDITY.
    yield fetch(`${oldest}:*`, { uid: true });
  } else {
    // The newest 50, by index (1 is the oldest message).
    const mails = await fetch(`${Math.max(1, inbox.exists - recent + 1)}:*`);
    oldest = mails[0]?.uid ?? oldest;
    yield mails;
  }
  // imapflow idles between commands; the server then reports new mail and changed flags.
  for await (const _ of changes) {
    // By UID: removing a message shifts the indexes after it, UIDs never change.
    const mails = await fetch(`${oldest}:*`, { uid: true, changedSince });
    if (mails.length > 0) yield mails;
  }
}
