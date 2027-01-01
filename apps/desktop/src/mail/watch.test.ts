import { afterEach, beforeEach, expect, spyOn, test } from 'bun:test';

import { ImapFlow } from 'imapflow';
import imapkit from 'imapkit';

import { type Progress, watch } from './watch';

let server: ReturnType<typeof imapkit>;
let port: number;
let client: ImapFlow;

const connect = async () => {
  const connection = new ImapFlow({
    host: '127.0.0.1',
    port,
    secure: false,
    auth: { user: 'testuser', pass: 'testpass' },
    logger: false,
    // As in login.ts: IDLE right after each command.
    autoIdleDelay: 0,
  });
  await connection.connect();
  return connection;
};

beforeEach(async () => {
  // An IMAP server in memory, with the extensions of Gmail that watch uses; its only account is
  // testuser/testpass.
  server = imapkit({ plugins: ['IDLE', 'ENABLE', 'CONDSTORE'] });
  port = await server.start(0);
  client = await connect();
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

test('yields a mail again when it is read or marked unread elsewhere', async () => {
  const { uid } = deliver('one');
  deliver('two');
  const mails = watch(client, new AbortController().signal);
  await mails.next();
  const next = async () =>
    ((await mails.next()).value ?? []).map(mail => [mail.subject, mail.unread]);

  server.control.setFlags('INBOX', [uid], ['\\Seen'], 'add');
  expect(await next()).toEqual([['one', false]]);
  server.control.setFlags('INBOX', [uid], ['\\Seen'], 'remove');
  expect(await next()).toEqual([['one', true]]);
  await mails.return();
});

test('a change reported during a fetch comes with the next batch', async () => {
  const change = { seq: 1, uid: 1, flags: new Set<string>() };
  spyOn(client, 'fetch')
    .mockImplementationOnce(async function* () {
      yield await Promise.resolve(change);
    })
    .mockImplementationOnce(async function* () {
      yield await Promise.resolve({ ...change, envelope: { subject: 'one' } });
    });
  const mails = watch(client, new AbortController().signal);

  expect((await mails.next()).value).toEqual([]);
  expect((await mails.next()).value?.map(mail => mail.subject)).toEqual(['one']);
  await mails.return();
});

test('does not miss a mail reported after a newer change', async () => {
  const mails = watch(client, new AbortController().signal);
  await mails.next();
  // As after a flag change that is newer than the mails still to be reported.
  Object.assign(client.mailbox, { highestModseq: 1000n });
  deliver('one');
  await mails.next();
  deliver('two');

  expect((await mails.next()).value?.map(mail => mail.subject)).toContain('two');
  await mails.return();
});

test('leaves no listener on the signal after a drop', async () => {
  const { signal } = new AbortController();
  const added = spyOn(signal, 'addEventListener');
  const removed = spyOn(signal, 'removeEventListener');
  const mails = watch(client, signal);
  await mails.next();
  const end = mails.next();
  await server.stop();
  await end.catch(String);

  expect(added).toHaveBeenCalled();
  expect(removed.mock.calls).toEqual(added.mock.calls);
});

test('after a reconnect yields what changed meanwhile', async () => {
  const { uid } = deliver('read meanwhile');
  deliver('unchanged');
  const { signal } = new AbortController();
  const progress: Progress = {};
  const before = watch(client, signal, progress);
  await before.next();
  await before.return();
  server.control.setFlags('INBOX', [uid], ['\\Seen'], 'add');
  deliver('new');

  // Drops before the changes arrive, so the connection after it has to get them.
  const dropped = await connect();
  spyOn(dropped, 'fetch').mockImplementationOnce(() => {
    throw new Error('connection dropped');
  });
  expect(await watch(dropped, signal, progress).next().catch(String)).toBe(
    'Error: connection dropped',
  );

  const mails = watch(await connect(), signal, progress);
  expect((await mails.next()).value?.map(mail => [mail.subject, mail.unread])).toEqual([
    ['read meanwhile', false],
    ['new', true],
  ]);
  await mails.return();
});

test('yields an empty batch when nothing changed since, so the caller knows it is connected', async () => {
  deliver('seen');
  const { signal } = new AbortController();
  const progress: Progress = {};
  const before = watch(client, signal, progress);
  await before.next();
  await before.return();
  const mails = watch(await connect(), signal, progress);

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
