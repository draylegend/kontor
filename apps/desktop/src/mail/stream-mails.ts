import type { Account } from '@kontor/rpc';

import { saveAccount } from '../auth/keychain';
import { isRefused, login } from '../auth/login';
import type { rpc } from '../rpc';
import { watch } from './watch';

/**
 * Sends the inbox to the window, then each new or changed mail; after a drop signs in again and
 * goes on. Stores the account once the server has accepted it, unless it is `stored` already.
 */
export const streamMails = async (
  account: Account,
  send: typeof rpc.send,
  signal: AbortSignal,
  stored = false,
) => {
  // UID of the newest message sent so far.
  let lastKnownUid = 0;
  let failures = 0;
  let hasConnected = false;
  while (!signal.aborted) {
    const started = Date.now();
    try {
      // oxlint-disable-next-line no-await-in-loop -- one connection at a time
      for await (const mails of watch(await login(account), signal, lastKnownUid)) {
        // A newer connect replaced this mailbox while its login or fetch was running.
        if (signal.aborted) return;
        if (!hasConnected) send.signedIn(true);
        // Only the first time: a reconnect must not bring back an account the user has deleted.
        // Not awaited: the OS may ask the user first, and mail must not wait for that.
        if (!hasConnected && !stored) void saveAccount(account, send);
        hasConnected = true;
        // Connected: clears the error of the last drop.
        send.mailError('');
        send.mails(mails);
        // A changed mail may be older than the newest.
        lastKnownUid = Math.max(lastKnownUid, mails.at(-1)?.uid ?? 0);
      }
    } catch (error) {
      // Stopped by a newer connect, not a failure.
      if (signal.aborted) return;
      send.mailError(String(error));
      const refused = isRefused(error);
      // Until the first connection too: the stored account may never work, and the form is the only
      // way to enter another.
      if (refused || !hasConnected) send.signedIn(false);
      // A refused account stays refused, and retrying could lock it.
      if (refused) return;
      // 1 s, 2 s, 4 s … 60 s; from the start again once a connection has held for a minute.
      if (Date.now() - started > 60_000) failures = 0;
      // oxlint-disable-next-line no-await-in-loop -- the next login waits for this pause
      await Bun.sleep(Math.min(1000 * 2 ** failures, 60_000));
      failures += 1;
    }
  }
};
