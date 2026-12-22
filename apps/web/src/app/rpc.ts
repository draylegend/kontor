import { signal } from '@angular/core';
import type { AppRpc, Mail } from '@kontor/rpc';
import { Electroview } from 'electrobun/view';

/** INBOX as apps/desktop pushed it, newest first. */
export const mails = signal<readonly Mail[]>([]);

/** Why INBOX stopped updating, empty while it updates. */
export const mailError = signal('');

const rpc = Electroview.defineRPC<AppRpc>({
  // Electrobun gives up after 1 s; a mailbox login takes longer and imapflow has its own timeouts.
  maxRequestTime: Infinity,
  handlers: {
    messages: {
      mails: added => {
        mails.update(all => [...added.toReversed(), ...all]);
      },
      mailError: error => {
        mailError.set(error);
      },
    },
  },
});
// oxlint-disable-next-line no-new -- Electroview wires the transport into rpc and keeps it
new Electroview({ rpc });

/** The only way apps/web reaches apps/desktop. */
export default rpc;
