import { afterEach, expect, spyOn, test } from 'bun:test';

import { consentUrl, exchangeCode, isTokenValid, refreshAccessToken } from './google-oauth.ts';
import { stubFetch } from './test-fetch.ts';

const CLIENT = { id: 'client-id', secret: 'client-secret' };
const SIGN_IN = {
  challenge: 'challenge',
  redirectUri: 'http://127.0.0.1:1234/',
  state: 'state',
  verifier: 'verifier',
};
const BAD_REQUEST = 400;
const UNAUTHORIZED = 401;
const TEN_SECONDS = 10;
const TEN_SECONDS_MS = 10_000;

afterEach(() => {
  spyOn(globalThis, 'fetch').mockRestore();
});

test('asks for offline read access to Gmail with PKCE and the state', () => {
  const url = new URL(consentUrl(CLIENT, SIGN_IN));
  expect(url.origin + url.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
  expect(Object.fromEntries(url.searchParams)).toEqual({
    access_type: 'offline',
    client_id: 'client-id',
    code_challenge: 'challenge',
    code_challenge_method: 'S256',
    prompt: 'consent',
    redirect_uri: 'http://127.0.0.1:1234/',
    response_type: 'code',
    scope: 'https://www.googleapis.com/auth/gmail.readonly',
    state: 'state',
  });
});

test('returns the refresh token of a code exchange, sent with the verifier', async () => {
  const fetchSpy = spyOn(globalThis, 'fetch').mockResolvedValue(
    Response.json({ refresh_token: 'refresh' }),
  );
  expect(await exchangeCode(CLIENT, SIGN_IN, 'code')).toBe('refresh');
  const [, init] = fetchSpy.mock.calls[0] ?? [];
  const body = init?.body;
  expect(body instanceof URLSearchParams && body.get('code_verifier')).toBe('verifier');
});

test('fails when Google returns no refresh token', async () => {
  spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ access_token: 'access' }));
  const failure = await exchangeCode(CLIENT, SIGN_IN, 'code').catch(String);
  expect(failure).toContain('refresh token');
});

test('fails with the status of a rejected exchange', async () => {
  spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response('invalid_grant', { status: BAD_REQUEST }),
  );
  const failure = await exchangeCode(CLIENT, SIGN_IN, 'code').catch(String);
  expect(failure).toContain(String(BAD_REQUEST));
});

test('returns the fresh access token and lifetime when Google accepts the refresh token', async () => {
  stubFetch(() =>
    Promise.resolve(Response.json({ access_token: 'access', expires_in: TEN_SECONDS })),
  );
  expect(await refreshAccessToken(CLIENT, 'refresh')).toEqual({
    accessToken: 'access',
    expiresInMs: TEN_SECONDS_MS,
  });
  expect(await isTokenValid(CLIENT, 'refresh')).toBe(true);
});

test('a revoked refresh token is invalid', async () => {
  stubFetch(() =>
    Promise.resolve(Response.json({ error: 'invalid_grant' }, { status: BAD_REQUEST })),
  );
  expect(await refreshAccessToken(CLIENT, 'refresh')).toBeUndefined();
  expect(await isTokenValid(CLIENT, 'refresh')).toBe(false);
});

test('any other failure of the check throws, so a broken client is not taken for a revoked token', async () => {
  spyOn(globalThis, 'fetch').mockResolvedValue(
    Response.json({ error: 'invalid_client' }, { status: UNAUTHORIZED }),
  );
  const failure = await isTokenValid(CLIENT, 'refresh').catch(String);
  expect(failure).toContain('invalid_client');
});
