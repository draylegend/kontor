import { beforeEach, expect, mock, setSystemTime, spyOn, test } from 'bun:test';
import { once } from 'node:events';
import { setImmediate } from 'node:timers/promises';

import type { AppRpc } from '@kontor/rpc';
import type { ElectrobunRPCConfig } from 'electrobun/view';
import { ImapFlow } from 'imapflow';

import type { isRefused, login } from './auth/login';
import type { watch } from './mail/watch';
import type { rpc } from './rpc';

let rpcConfig: ElectrobunRPCConfig<AppRpc, 'bun'> | undefined;
const sent: Parameters<typeof rpc.send.mails>[0][] = [];
const errors: Parameters<typeof rpc.send.mailError>[0][] = [];
// How the next logins end, in order; after the last one the server refuses the account.
const logins: (typeof login)[] = [];
// The pauses between logins, skipped.
const sleep = spyOn(Bun, 'sleep').mockResolvedValue();

const refused = () => Promise.reject(new Error('refused'));
const offline = () => Promise.reject(new Error('offline'));
// Never connects; its host names the mailbox, so a test sees whose mail reached the window.
const mailbox = (host: string) => () =>
  Promise.resolve(new ImapFlow({ host, port: 993, auth: { user: '', pass: '' }, logger: false }));

await mock.module('electrobun/main/browser-view', () => ({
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
  // Yields one message, the next after the last known; ends only by rejecting, like the real one.
  async *watch(...[client, signal, lastKnownUid = 0]: Parameters<typeof watch>) {
    yield [{ uid: lastKnownUid + 1, from: client.host, subject: '', date: '' }];
    if (client.host === 'drops') throw new Error('connection dropped');
    await once(signal, 'abort');
    signal.throwIfAborted();
  },
}));
await import('./rpc');

/** What the form does; then lets the mailbox run until it has to wait. */
const connect = async () => {
  const requests = rpcConfig?.handlers.requests;
  // rpc.ts gives one handler per request, never the single catch-all function.
  if (typeof requests !== 'object') throw new TypeError('rpc.ts did not define its requests');
  await requests.connect?.({ user: '', pass: '' });
  await setImmediate();
};

// The mocks outlive a test; what they recorded must not.
beforeEach(() => {
  sent.length = 0;
  errors.length = 0;
  logins.length = 0;
  sleep.mockClear();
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
