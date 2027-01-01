import { afterEach, beforeEach, expect, test } from 'bun:test';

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

test('tells read mails from unread ones', async () => {
  server.control.addMessage('INBOX', { raw: '\r\n', flags: ['\\Seen'] });
  deliver('new');
  const mails = watch(client, new AbortController().signal);

  expect((await mails.next()).value?.map(mail => mail.unread)).toEqual([false, true]);
  await mails.return();
});

test('after a reconnect yields only what arrived since', async () => {
  deliver('seen');
  deliver('missed');
  const mails = watch(client, new AbortController().signal, 1);

  expect((await mails.next()).value?.map(mail => mail.subject)).toEqual(['missed']);
  await mails.return();
});

test('yields an empty batch when nothing arrived since, so the caller knows it is connected', async () => {
  deliver('seen');
  const mails = watch(client, new AbortController().signal, 1);

  expect((await mails.next()).value).toEqual([]);
  await mails.return();
});

test('rejects when the server closes the connection', async () => {
  const mails = watch(client, new AbortController().signal);
  expect((await mails.next()).value).toEqual([]);
  const end = mails.next();
  await server.stop();

  expect(await end.catch(String)).toBe('Error: The server closed the connection');
});

test('rejects with the cause when the connection breaks', async () => {
  const mails = watch(client, new AbortController().signal);
  await mails.next();
  const end = mails.next();
  // What imapflow does on a socket error, e.g. when the network goes away.
  client.emit('error', new Error('ECONNRESET'));
  client.close();

  expect(await end.catch(String)).toBe('Error: ECONNRESET');
  expect(client.usable).toBe(false);
});

test('a connection that breaks during the logout does not crash the app', async () => {
  const stop = new AbortController();
  const mails = watch(client, stop.signal);
  await mails.next();
  const end = mails.next();
  stop.abort();

  // Emitting an error nobody listens to throws.
  expect(() => client.emit('error', new Error('ECONNRESET'))).not.toThrow();
  expect(await end.catch(String)).toStartWith('AbortError');
});
