import type { Account } from '@kontor/rpc';
import { Updater } from 'electrobun/main/updater';

import type { rpc } from '../rpc';

// Each password is stored under its address. The keychain cannot list its entries, so this one
// holds the address to sign in with.
// shortcut: one mailbox; keep a list of addresses when several are added.
const current = 'user';

/** Stores the account in the OS keychain and tells the window whether that worked; never rejects. */
export const saveAccount = async ({ user, pass }: Account, send: typeof rpc.send) => {
  try {
    const { identifier: service } = await Updater.getLocalInfo();
    // For Windows: keeps a domain profile from copying the password to other computers.
    const persist = 'local';
    // The password first: if it fails, the account stored before stays in use.
    await Bun.secrets.set({ service, name: user, value: pass, persist });
    await Bun.secrets.set({ service, name: current, value: user, persist });
    send.keychainError('');
  } catch (error) {
    send.keychainError(String(error));
  }
};

/** The account `saveAccount` stored, or null. */
export const loadAccount = async (): Promise<Account | null> => {
  const { identifier: service } = await Updater.getLocalInfo();
  const user = await Bun.secrets.get({ service, name: current });
  if (user === null) return null;
  const pass = await Bun.secrets.get({ service, name: user });
  return pass === null ? null : { user, pass };
};
