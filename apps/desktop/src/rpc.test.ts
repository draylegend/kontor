import { beforeEach, expect, mock, setSystemTime, spyOn, test } from 'bun:test';
import { once } from 'node:events';
import { setImmediate } from 'node:timers/promises';

import type { AppRpc } from '@kontor/rpc';
import type { Updater } from 'electrobun/main/updater';
import type { ElectrobunRPCConfig } from 'electrobun/view';
import { ImapFlow } from 'imapflow';

import type { isRefused, login } from './auth/login';
import type { watch } from './mail/watch';
import type { rpc } from './rpc';

let rpcConfig: ElectrobunRPCConfig<AppRpc, 'bun'> | undefined;
const sent: Parameters<typeof rpc.send.mails>[0][] = [];
const errors: Parameters<typeof rpc.send.mailError>[0][] = [];
const keychainErrors: Parameters<typeof rpc.send.keychainError>[0][] = [];
const signedIns: Parameters<typeof rpc.send.signedIn>[0][] = [];
// How the next logins end, in order; after the last one the server refuses the account.
const logins: (typeof login)[] = [];
// The pauses between logins, skipped.
const sleep = spyOn(Bun, 'sleep').mockResolvedValue();
// Stands in for the real keychain: values by entry name.
const keychain = new Map<string, string>();
const save = spyOn(Bun.secrets, 'set').mockImplementation(({ name, value }) => {
  keychain.set(name, value);
  return Promise.resolve();
});
const load = spyOn(Bun.secrets, 'get').mockImplementation(({ name }) =>
  Promise.resolve(keychain.get(name) ?? null),
);

const refused = () => Promise.reject(new Error('refused'));
const offline = () => Promise.reject(new Error('offline'));
// Never connects; its host names the mailbox, so a test sees whose mail reached the window.
const mailbox = (host: string) => () =>
  Promise.resolve(new ImapFlow({ host, port: 993, auth: { user: '', pass: '' }, logger: false }));

// One mock for both: outside the app every electrobun/main path resolves to the same file.
await mock.module('electrobun/main/browser-view', () => ({
  Updater: {
    getLocalInfo: () =>
      Promise.resolve({
        identifier: 'test',
        name: '',
        version: '',
        hash: '',
        channel: '',
        baseUrl: '',
      }),
  } satisfies Partial<typeof Updater>,
  BrowserView: {
    defineRPC: (config: typeof rpcConfig) => {
      rpcConfig = config;
      return {
        send: {
          mails: mails => {
            sent.push(mails);
          },
          mailError: error => {
            errors.push(error);
          },
          keychainError: error => {
            keychainErrors.push(error);
          },
          signedIn: accepted => {
            signedIns.push(accepted);
          },
        } satisfies Partial<typeof rpc.send>,
      };
    },
  },
}));
await mock.module('./auth/login', () => ({
  login: (account => (logins.shift() ?? refused)(account)) satisfies typeof login,
  isRefused: (error => String(error) === 'Error: refused') satisfies typeof isRefused,
}));
await mock.module('./mail/watch', () => ({
  // Yields one message, the next after the one before the reconnect; ends only by rejecting, like the real one.
  async *watch(...[client, signal, progress = {}]: Parameters<typeof watch>) {
    progress.oldest = (progress.oldest ?? 0) + 1;
    yield [{ uid: progress.oldest, from: client.host, subject: '', date: '', unread: false }];
    if (client.host === 'drops') throw new Error('connection dropped');
    await once(signal, 'abort');
    signal.throwIfAborted();
  },
}));
await import('./rpc');

const requests = rpcConfig?.handlers.requests;
// rpc.ts gives one handler per request, never the single catch-all function.
if (typeof requests !== 'object') throw new TypeError('rpc.ts did not define its requests');

/** What the form does; then lets the mailbox run until it has to wait. */
const connect = async (user = '') => {
  await requests.connect?.({ user, pass: '' });
  await setImmediate();
};

/** Puts an account into the keychain for the next resume. */
const store = () => {
  keychain.set('user', 'stored');
  keychain.set('stored', 'secret');
};

/** What the window does when it opens. */
const resume = async () => {
  await requests.resume?.();
  await setImmediate();
};

// The mocks outlive a test; what they recorded must not.
beforeEach(() => {
  sent.length = 0;
  errors.length = 0;
  keychainErrors.length = 0;
  signedIns.length = 0;
  logins.length = 0;
  keychain.clear();
  sleep.mockClear();
  save.mockClear();
  setSystemTime();
});

test('a refused account is reported and not tried again', async () => {
  await connect();

  expect(errors).toEqual(['Error: refused']);
  expect(sleep).not.toHaveBeenCalled();
});

test('after a drop says why, then goes on from the next message', async () => {
  logins.push(mailbox('drops'), mailbox('stays'));
  await connect();

  expect(errors).toEqual(['', 'Error: connection dropped', '']);
  expect(sent.flat().map(mail => `${mail.from} ${mail.uid}`)).toEqual(['drops 1', 'stays 2']);
});

test('pauses longer after each failure, and from the start after a long connection', async () => {
  const dropsAfterMinute = () => {
    setSystemTime(Date.now() + 61_000);
    return mailbox('drops')();
  };
  logins.push(...Array.from({ length: 7 }, () => offline), dropsAfterMinute, mailbox('drops'));
  await connect();

  expect(sleep.mock.calls.flat()).toEqual([
    1000, 2000, 4000, 8000, 16_000, 32_000, 60_000, 1000, 2000,
  ]);
});

test('a newer connect stops the older mailbox without an error', async () => {
  logins.push(mailbox('old'), mailbox('new'));
  await connect();
  await connect();

  expect(sent.flat().map(mail => mail.from)).toEqual(['old', 'new']);
  expect(errors).toEqual(['', '']);
});

test('a login that ends after a newer connect reaches the window neither way', async () => {
  const signedIn = Promise.withResolvers<ImapFlow>();
  const notSignedIn = Promise.withResolvers<ImapFlow>();
  logins.push(
    () => signedIn.promise,
    () => notSignedIn.promise,
    mailbox('new'),
  );
  await connect();
  await connect();
  await connect();
  signedIn.resolve(await mailbox('old')());
  notSignedIn.reject(new Error('refused'));
  await setImmediate();

  expect(sent.flat().map(mail => mail.from)).toEqual(['new']);
  expect(errors).toEqual(['']);
});

test('stores only an account the server accepted and no newer connect replaced', async () => {
  const signedIn = Promise.withResolvers<ImapFlow>();
  logins.push(() => signedIn.promise, mailbox('new'));
  await connect('replaced');
  await connect('accepted');
  signedIn.resolve(await mailbox('replaced')());
  await connect('refused');

  expect(save.mock.calls.flat().map(({ name, value, persist }) => [name, value, persist])).toEqual([
    ['accepted', '', 'local'],
    ['user', 'accepted', 'local'],
  ]);
  expect(keychainErrors).toEqual(['']);
});

test('a reconnect does not store the account again', async () => {
  logins.push(mailbox('drops'), mailbox('stays'));
  await connect('new');

  expect(sent.flat().map(mail => mail.from)).toEqual(['drops', 'stays']);
  expect(save.mock.calls.flat().map(({ name }) => name)).toEqual(['new', 'user']);
});

test('says why the account was not stored, keeps the one before, and mail still arrives', async () => {
  store();
  save.mockRejectedValueOnce(new Error('keychain locked'));
  logins.push(mailbox('stays'));
  await connect('new');

  expect([...keychain]).toEqual([
    ['user', 'stored'],
    ['stored', 'secret'],
  ]);
  expect(keychainErrors).toEqual(['Error: keychain locked']);
  expect(sent.flat().map(mail => mail.from)).toEqual(['stays']);
  expect(errors).toEqual(['']);
});

test('signs in with the stored account when the window opens', async () => {
  store();
  const accounts: Parameters<typeof login>[0][] = [];
  logins.push(account => {
    accounts.push(account);
    return mailbox('stays')();
  });
  await resume();

  expect(accounts).toEqual([{ user: 'stored', pass: 'secret' }]);
  expect(save).not.toHaveBeenCalled();
  expect(signedIns).toEqual([true]);
  expect(sent.flat().map(mail => mail.from)).toEqual(['stays']);
});

test('asks for the account when none is stored', async () => {
  await resume();

  expect(signedIns).toEqual([false]);
  expect(errors).toEqual([]);
});

test('asks for the account again when the server refuses the stored one', async () => {
  store();
  await resume();

  expect(signedIns).toEqual([false]);
  expect(errors).toEqual(['Error: refused']);
});

test('says why the stored account cannot be read, and asks for it', async () => {
  load.mockRejectedValueOnce(new Error('keychain locked'));
  await resume();

  expect(keychainErrors).toEqual(['Error: keychain locked']);
  expect(signedIns).toEqual([false]);
});

test('offers the form until the stored account connects, and keeps trying', async () => {
  store();
  logins.push(offline, mailbox('stays'));
  await resume();

  expect(signedIns).toEqual([false, true]);
  expect(errors).toEqual(['Error: offline', '']);
});

test('a keychain that fails after a newer connect does not bring the form back', async () => {
  const read = Promise.withResolvers<string | null>();
  load.mockReturnValueOnce(read.promise);
  logins.push(mailbox('new'));
  await resume();
  await connect();
  read.reject(new Error('keychain locked'));
  await setImmediate();

  expect(signedIns).toEqual([true]);
  expect(keychainErrors).toEqual(['']);
});
