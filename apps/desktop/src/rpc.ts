import type { AppRpc } from '@kontor/rpc';
import { BrowserView } from 'electrobun/main/browser-view';

import { streamMails } from './mail/stream-mails';

// Stops the mailbox being watched; one mailbox at a time.
let watching: AbortController | undefined;

/** What apps/web may ask apps/desktop, and how apps/desktop pushes mail back. */
export const rpc = BrowserView.defineRPC<AppRpc>({
  handlers: {
    requests: {
      // Answers at once; mail and errors, a refused login too, follow as messages.
      connect: account => {
        watching?.abort();
        watching = new AbortController();
        void streamMails(account, rpc.send, watching.signal);
      },
    },
  },
});
