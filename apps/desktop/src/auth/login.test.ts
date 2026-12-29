import { expect, spyOn, test } from 'bun:test';
import { platform, release } from 'node:os';

import { ImapFlow } from 'imapflow';
import imapkit from 'imapkit';

import { isRefused, login } from './login';

test('tells a refused account from a server that cannot be reached', async () => {
  // An IMAP server in memory; its only account is testuser/testpass.
  const server = imapkit();
  const port = await server.start(0);
  const connect = () =>
    new ImapFlow({
      host: '127.0.0.1',
      port,
      secure: false,
      auth: { user: 'testuser', pass: 'wrong' },
      logger: false,
    })
      .connect()
      // As login wraps it.
      .catch((error: unknown) => new Error('login failed', { cause: error }));

  const refused = await connect();
  await server.stop();
  const unreachable = await connect();

  expect(isRefused(refused)).toBe(true);
  expect(isRefused(unreachable)).toBe(false);
});

test('sends neither the OS nor its version to the mail server', async () => {
  const server = imapkit({ plugins: ['ID'], journal: true });
  const port = await server.start(0);
  // login always goes to Gmail; this sends it to the server above.
  spyOn(ImapFlow.prototype, 'connect').mockImplementationOnce(function local(this: ImapFlow) {
    Object.assign(this, { host: '127.0.0.1', port, secureConnection: false });
    // The real one: the mock is used up.
    return this.connect();
  });
  const client = await login({ user: 'testuser', pass: 'testpass' });
  await client.logout();
  await server.stop();
  const received = JSON.stringify(server.control.journal());

  expect(received).toContain('"command":"ID"');
  expect(received).not.toContain(platform());
  expect(received).not.toContain(release());
});
