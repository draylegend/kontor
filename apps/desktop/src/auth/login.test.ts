import { expect, test } from 'bun:test';

import { ImapFlow } from 'imapflow';
import imapkit from 'imapkit';

import { isRefused } from './login';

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
