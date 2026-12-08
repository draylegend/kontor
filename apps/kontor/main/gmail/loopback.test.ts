import { expect, test } from 'bun:test';

import { listenForCode } from './loopback.ts';

const OK = 200;
const BAD_REQUEST = 400;

test('resolves the code of a redirect with the right state and clears the URL in the page', async () => {
  const { code, redirectUri } = listenForCode('state');
  const res = await fetch(`${redirectUri}?code=abc&state=state`);
  expect(res.status).toBe(OK);
  expect(res.headers.get('cache-control')).toBe('no-store');
  expect(await res.text()).toContain('history.replaceState');
  expect(await code).toBe('abc');
});

test('refuses a redirect with another state and keeps waiting', async () => {
  const { code, redirectUri } = listenForCode('state');
  const foreign = await fetch(`${redirectUri}?code=evil&state=other`);
  expect(foreign.status).toBe(BAD_REQUEST);
  await fetch(`${redirectUri}?code=abc&state=state`);
  expect(await code).toBe('abc');
});

test('rejects when Google reports an error', async () => {
  const { code, redirectUri } = listenForCode('state');
  // Settled before the redirect: Bun's `expect(...).rejects` would wait for it at once.
  const failure = Promise.allSettled([code]);
  const res = await fetch(`${redirectUri}?error=access_denied&state=state`);
  expect(res.status).toBe(BAD_REQUEST);
  const [result] = await failure;
  expect(String(result?.status === 'rejected' && result.reason)).toContain('access_denied');
});

test('stops and rejects when no redirect comes in time', async () => {
  const { code, redirectUri } = listenForCode('state', 1);
  const failure = await code.catch(String);
  expect(failure).toContain('timed out');
  expect(await fetch(redirectUri).catch(() => 'closed')).toBe('closed');
});

test('stops the server and rejects at once when cancelled', async () => {
  const { cancel, code, redirectUri } = listenForCode('state');
  const failure = Promise.allSettled([code]);
  cancel();
  const [result] = await failure;
  expect(String(result?.status === 'rejected' && result.reason)).toContain('cancelled');
  expect(await fetch(redirectUri).catch(() => 'closed')).toBe('closed');
});
