import type { AppRpc } from '@kontor/rpc';
import { BrowserView } from 'electrobun/main/browser-view';

import { resumeMails } from './mail/resume-mails';
import { streamMails } from './mail/stream-mails';

// Stops the mailbox being watched; one mailbox at a time.
let watching: AbortController | undefined;

/** Stops the mailbox being watched; the signal stops the next one. */
const replaceWatching = () => {
  watching?.abort();
  watching = new AbortController();
  return watching.signal;
};

/** What apps/web may ask apps/desktop, and how apps/desktop pushes mail back. */
export const rpc = BrowserView.defineRPC<AppRpc>({
  handlers: {
    requests: {
      // Both answer at once; mail and errors, a refused login too, follow as messages.
      connect: account => {
        void streamMails(account, rpc.send, replaceWatching());
      },
      resume: () => {
        void resumeMails(rpc.send, replaceWatching());
      },
    },
  },
});
