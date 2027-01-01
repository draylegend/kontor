import type { Mail } from '@kontor/rpc';
import type { FetchOptions, ImapFlow } from 'imapflow';

import { toMail } from './to-mail';
import { watchChanges } from './watch-changes';

// shortcut: only the newest 50 messages on connect; add paging when the UI scrolls back further.
const recent = 50;

/** How far INBOX is loaded. `watch` keeps it up to date; pass the same one after a reconnect. */
export interface Progress {
  /** UID of the oldest message loaded. */
  oldest?: number;
  /** The state of INBOX (RFC 7162) up to which every change is loaded. */
  changedSince?: bigint | undefined;
}

/**
 * Yields INBOX in batches: first the newest messages, or after a reconnect what changed meanwhile,
 * then new and changed ones, e.g. read elsewhere. The first batch may be empty, and a message may
 * come again unchanged.
 *
 * Never finishes by itself: throws when the connection drops or `signal` aborts, and logs out.
 */
export async function* watch(connection: ImapFlow, signal: AbortSignal, progress: Progress = {}) {
  // Logs out however this ends, without hiding the error that ended it.
  await using client = connection;
  // Subscribed first, so what changes while INBOX loads is not missed.
  const { changes, wake } = watchChanges(client, signal);
  const inbox = await client.mailboxOpen('INBOX', { readOnly: true });
  // The state on opening, not a later one: servers may report changes out of order (RFC 7162), so a
  // later state could hide a mail not reported yet.
  const { highestModseq } = inbox;

  /** Fetches the messages from `range`, e.g. `117:*` is 117 up to the newest. */
  const fetch = async (range: string, options?: FetchOptions) => {
    const { oldest = 1 } = progress;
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

  // By UID: removing a message shifts the indexes after it, UIDs never change.
  // shortcut: trusts UIDs across reconnects; start over when the server changes UIDVALIDITY.
  const fetchChanged = () =>
    fetch(`${progress.oldest}:*`, { uid: true, changedSince: progress.changedSince });

  // At first the newest 50, by index (1 is the oldest message).
  const mails = await (progress.oldest === undefined
    ? fetch(`${Math.max(1, inbox.exists - recent + 1)}:*`)
    : fetchChanged());
  progress.oldest ??= mails[0]?.uid ?? 1;
  // Only now: after a drop before this line the next connection has to ask for the same changes.
  progress.changedSince = highestModseq;
  // Even when empty: the first batch tells the caller that the mailbox is connected.
  yield mails;
  // imapflow idles between commands; the server then reports new mail and changed flags.
  for await (const _ of changes) {
    const changed = await fetchChanged();
    if (changed.length > 0) yield changed;
  }
}
