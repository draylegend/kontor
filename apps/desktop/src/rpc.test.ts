import { beforeEach, expect, mock, test } from 'bun:test';

import type { Account, AppRpc } from '@kontor/rpc';
import type { ElectrobunRPCConfig } from 'electrobun/view';
import { ImapFlow } from 'imapflow';

import type { login } from './auth/login';
import type { watch } from './mail/watch';
import type { rpc } from './rpc';

let rpcConfig: ElectrobunRPCConfig<AppRpc, 'bun'> | undefined;
const sent: Parameters<typeof rpc.send.mails>[0][] = [];
const errors: Parameters<typeof rpc.send.mailError>[0][] = [];
// The client each user's login resolves to; a user missing here is refused.
const logins = new Map<string, Promise<ImapFlow>>();
// Never connects; its host names the account, so a test sees whose mail reached the window.
const clientOf = (user: string) =>
  Promise.resolve(new ImapFlow({ host: user, port: 993, auth: { user, pass: '' }, logger: false }));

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
  login: (({ user }) =>
    logins.get(user) ?? Promise.reject(new Error(`${user} refused`))) satisfies typeof login,
}));
await mock.module('./mail/watch', () => ({
  // One batch from the client it was given.
  *watch(...[client, signal]: Parameters<typeof watch>) {
    // Like the real one, rejects once aborted.
    if (client.host === 'stopped') signal.throwIfAborted();
    if (client.host === 'dropped') throw new Error('connection dropped');
    yield [{ uid: 1, from: client.host, subject: '', date: '' }];
  },
}));
await import('./rpc');
const connect = async (account: Account) => {
  const requests = rpcConfig?.handlers.requests;
  // rpc.ts gives one handler per request, never the single catch-all function.
  if (typeof requests !== 'object') throw new TypeError('rpc.ts did not define its requests');
  await requests.connect?.(account);
};

// The mocks outlive a test; what they recorded must not.
beforeEach(() => {
  sent.length = 0;
  errors.length = 0;
  logins.clear();
});

test('a refused login rejects connect, so the form shows why', async () => {
  expect(await connect({ user: 'nobody', pass: '' }).catch(String)).toBe('Error: nobody refused');
  expect(sent).toEqual([]);
});

test('a newer connect drops the mail of the one it replaced', async () => {
  const slow = Promise.withResolvers<ImapFlow>();
  logins.set('old', slow.promise);
  logins.set('new', clientOf('new'));

  const old = connect({ user: 'old', pass: '' });
  await connect({ user: 'new', pass: '' });
  void clientOf('old').then(slow.resolve);
  await old;
  // Lets both background loops run to their end.
  await Bun.sleep(0);

  expect(sent.map(([mail]) => mail?.from)).toEqual(['new']);
});

test('a login refused after a newer connect is not reported', async () => {
  const slow = Promise.withResolvers<ImapFlow>();
  logins.set('typo', slow.promise);
  logins.set('new', clientOf('new'));

  const typo = connect({ user: 'typo', pass: '' });
  await connect({ user: 'new', pass: '' });
  slow.reject(new Error('typo refused'));

  expect(await typo.catch(String)).toBeUndefined();
});

test('a mailbox stopped by a newer connect is not reported as an error', async () => {
  const slow = Promise.withResolvers<ImapFlow>();
  logins.set('stopped', slow.promise);
  logins.set('new', clientOf('new'));

  const stopped = connect({ user: 'stopped', pass: '' });
  await connect({ user: 'new', pass: '' });
  slow.resolve(clientOf('stopped'));
  await stopped;
  // Lets the background loop reach its error.
  await Bun.sleep(0);

  expect(errors).toEqual([]);
});

test('a mailbox that fails after login tells the window why', async () => {
  logins.set('dropped', clientOf('dropped'));

  await connect({ user: 'dropped', pass: '' });
  // Lets the background loop reach its error.
  await Bun.sleep(0);

  expect(errors).toEqual(['Error: connection dropped']);
});
