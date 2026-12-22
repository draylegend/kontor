import { afterEach, beforeEach, expect, test } from 'bun:test';
import { once } from 'node:events';

import { ImapFlow } from 'imapflow';
import imapkit from 'imapkit';

import { watch } from './watch';

let server: ReturnType<typeof imapkit>;
let client: ImapFlow;

beforeEach(async () => {
  // An IMAP server in memory; its only account is testuser/testpass.
  server = imapkit({ plugins: ['IDLE'] });
  client = new ImapFlow({
    host: '127.0.0.1',
    port: await server.start(0),
    secure: false,
    auth: { user: 'testuser', pass: 'testpass' },
    logger: false,
    // As in login.ts: IDLE right after each command.
    autoIdleDelay: 0,
  });
  await client.connect();
});

afterEach(async () => {
  await server.stop();
});

const deliver = (subject: string) =>
  server.control.addMessage('INBOX', { raw: `Subject: ${subject}\r\n\r\n` });

test('yields the inbox, then each new mail once; logs out on abort', async () => {
  deliver('one');
  deliver('two');
  const stop = new AbortController();
  const mails = watch(client, stop.signal);
  const subjects = async () => ((await mails.next()).value ?? []).map(mail => mail.subject);

  expect(await subjects()).toEqual(['one', 'two']);
  deliver('three');
  expect(await subjects()).toEqual(['three']);

  const end = mails.next();
  stop.abort();
  expect(await end.catch(String)).toStartWith('AbortError');
  expect(client.usable).toBe(false);
});

test('rejects when the server closes the connection', async () => {
  const end = watch(client, new AbortController().signal).next();
  await once(client, 'mailboxOpen');
  await server.stop();

  expect(await end.catch(String)).toBe('Error: The server closed the connection');
});

test('rejects with the cause when the connection breaks', async () => {
  const end = watch(client, new AbortController().signal).next();
  await once(client, 'mailboxOpen');
  // What imapflow does on a socket error, e.g. when the network goes away.
  client.emit('error', new Error('ECONNRESET'));
  client.close();

  expect(await end.catch(String)).toBe('Error: ECONNRESET');
  expect(client.usable).toBe(false);
});

test('a connection that breaks during the logout does not crash the app', async () => {
  const stop = new AbortController();
  const end = watch(client, stop.signal).next();
  await once(client, 'mailboxOpen');
  stop.abort();

  // Emitting an error nobody listens to throws.
  expect(() => client.emit('error', new Error('ECONNRESET'))).not.toThrow();
  expect(await end.catch(String)).toStartWith('AbortError');
});
