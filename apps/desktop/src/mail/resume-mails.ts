import { loadAccount } from '../auth/keychain';
import type { rpc } from '../rpc';
import { streamMails } from './stream-mails';

/** Streams the mailbox stored in the OS keychain; without one the window has to ask for it. */
export const resumeMails = async (send: typeof rpc.send, signal: AbortSignal) => {
  try {
    const account = await loadAccount();
    // A newer request took over while the keychain was read.
    if (signal.aborted) return;
    if (account) await streamMails(account, send, signal, true);
    else send.signedIn(false);
  } catch (error) {
    if (signal.aborted) return;
    send.keychainError(String(error));
    send.signedIn(false);
  }
};
