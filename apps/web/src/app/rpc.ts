import { signal } from '@angular/core';
import type { AppRpc, Mail } from '@kontor/rpc';
import { Electroview } from 'electrobun/view';

/** INBOX as apps/desktop pushed it: each mail by its UID, newest first. */
export const mails = signal<ReadonlyMap<number, Mail>>(new Map());

/** Why INBOX stopped updating, empty while it updates. */
export const mailError = signal('');

/** Why the account was not stored in the OS keychain, empty when it was. */
export const keychainError = signal('');

/** False when the user has to sign in; true at first, so the form does not flash on start. */
export const signedIn = signal(true);

/** Whether the window is maximized. */
export const maximized = signal(false);

const rpc = Electroview.defineRPC<AppRpc>({
  handlers: {
    messages: {
      mails: changed => {
        // A mail already in the list is replaced, a new one added.
        mails.update(
          all =>
            new Map(
              [...all, ...changed.map(mail => [mail.uid, mail] as const)].toSorted(
                ([a], [b]) => b - a,
              ),
            ),
        );
      },
      mailError: error => {
        mailError.set(error);
      },
      keychainError: error => {
        keychainError.set(error);
      },
      signedIn: accepted => {
        signedIn.set(accepted);
      },
      maximized: value => {
        maximized.set(value);
      },
    },
  },
});
// oxlint-disable-next-line no-new -- Electroview wires the transport into rpc and keeps it
new Electroview({ rpc });

/** The only way apps/web reaches apps/desktop. */
export default rpc;
