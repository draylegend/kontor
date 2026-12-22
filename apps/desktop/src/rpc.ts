import type { AppRpc } from '@kontor/rpc';
import { BrowserView } from 'electrobun/main/browser-view';
import type { ImapFlow } from 'imapflow';

import { login } from './auth/login';
import { watch } from './mail/watch';

// Stops the mailbox being watched; one mailbox at a time.
let watching: AbortController | undefined;

/** What apps/web may ask apps/desktop, and how apps/desktop pushes mail back. */
export const rpc = BrowserView.defineRPC<AppRpc>({
  handlers: {
    requests: {
      // Answers once signed in, so a refused account reaches the window.
      connect: async account => {
        watching?.abort();
        // Taken before the login: a newer connect replaces `watching` while this one waits.
        const { signal } = (watching = new AbortController());
        const client = await login(account).catch((error: unknown) => {
          // Replaced by a newer connect: its refusal would show next to the new mailbox.
          if (!signal.aborted) throw error;
        });
        if (!client) return;
        // shortcut: a dropped connection is only reported; reconnect in the sync step.
        streamMails(client, signal).catch((error: unknown) => {
          // Aborted by a newer connect: a stop, not a failure.
          if (!signal.aborted) rpc.send.mailError(String(error));
        });
      },
    },
  },
});

/** Sends the inbox to the window, then each new mail, until `signal` aborts. */
const streamMails = async (client: ImapFlow, signal: AbortSignal) => {
  for await (const mails of watch(client, signal)) {
    // A newer connect replaced this mailbox while its login or fetch was running.
    if (signal.aborted) break;
    rpc.send.mails(mails);
  }
};
