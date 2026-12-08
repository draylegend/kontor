// Google OAuth for desktop apps: loopback redirect and PKCE
// (developers.google.com/identity/protocols/oauth2/native-app).

import type { OAuthClient } from './types.ts';

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const DEFAULT_EXPIRES_IN_SECONDS = 3600;
const MS_PER_SECOND = 1000;

const GMAIL_SCOPE = 'https://www.googleapis.com/auth/gmail.readonly';

export type { OAuthClient } from './types.ts';

/** A short-lived bearer token minted from a refresh token. */
export interface AccessGrant {
  readonly accessToken: string;
  readonly expiresInMs: number;
}

/** One sign-in: where Google redirects to, and the values that tie the redirect to this request. */
export interface SignIn {
  readonly challenge: string;
  readonly redirectUri: string;
  readonly state: string;
  readonly verifier: string;
}

/**
 * The Google sign-in page. `access_type=offline` and `prompt=consent`: Google returns a refresh token
 * only then, also when the account signed in before.
 * @param client - The OAuth client (a Desktop app client).
 * @param signIn - PKCE challenge, loopback redirect and anti-forgery state.
 * @returns The URL to open in a browser.
 */
export const consentUrl = (client: OAuthClient, signIn: SignIn): string => {
  const url = new URL(AUTH_URL);
  url.search = new URLSearchParams({
    access_type: 'offline',
    client_id: client.id,
    code_challenge: signIn.challenge,
    code_challenge_method: 'S256',
    prompt: 'consent',
    redirect_uri: signIn.redirectUri,
    response_type: 'code',
    scope: GMAIL_SCOPE,
    state: signIn.state,
  }).toString();
  return url.href;
};

const refreshTokenOf = (body: unknown): string => {
  if (
    typeof body === 'object' &&
    body !== null &&
    'refresh_token' in body &&
    typeof body.refresh_token === 'string'
  ) {
    return body.refresh_token;
  }
  throw new Error('Google answered without a refresh token');
};

const accessGrantOf = (body: unknown): AccessGrant => {
  if (
    typeof body === 'object' &&
    body !== null &&
    'access_token' in body &&
    typeof body.access_token === 'string' &&
    body.access_token !== ''
  ) {
    let seconds = DEFAULT_EXPIRES_IN_SECONDS;
    if ('expires_in' in body && typeof body.expires_in === 'number' && body.expires_in > 0) {
      seconds = body.expires_in;
    }
    return { accessToken: body.access_token, expiresInMs: seconds * MS_PER_SECOND };
  }
  throw new Error('Google answered without an access token');
};

/**
 * Trades the code from Google's redirect for a refresh token.
 * @param client - The OAuth client the code was issued to.
 * @param signIn - The sign-in the code belongs to (same redirect URI, the verifier of its challenge).
 * @param code - The `code` parameter of the redirect.
 * @returns The refresh token.
 */
export const exchangeCode = async (
  client: OAuthClient,
  signIn: SignIn,
  code: string,
): Promise<string> => {
  const res = await fetch(TOKEN_URL, {
    body: new URLSearchParams({
      client_id: client.id,
      client_secret: client.secret,
      code,
      code_verifier: signIn.verifier,
      grant_type: 'authorization_code',
      redirect_uri: signIn.redirectUri,
    }),
    method: 'POST',
  });
  if (!res.ok) {
    throw new Error(`Google token exchange failed: ${res.status} ${await res.text()}`);
  }
  const body: unknown = await res.json();
  return refreshTokenOf(body);
};

/**
 * Mints a fresh access token from a refresh token. Google answers `invalid_grant` once the refresh
 * token is revoked or expired (developers.google.com/identity/protocols/oauth2).
 * @param client - The OAuth client the token was issued to.
 * @param refreshToken - The stored refresh token.
 * @returns The access token and lifetime, or `undefined` for `invalid_grant`; throws on other errors.
 */
export const refreshAccessToken = async (
  client: OAuthClient,
  refreshToken: string,
): Promise<AccessGrant | undefined> => {
  const res = await fetch(TOKEN_URL, {
    body: new URLSearchParams({
      client_id: client.id,
      client_secret: client.secret,
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    }),
    method: 'POST',
  });
  if (res.ok) {
    const body: unknown = await res.json();
    return accessGrantOf(body);
  }
  const text = await res.text();
  if (text.includes('invalid_grant')) {
    return undefined;
  }
  throw new Error(`Google token check failed: ${res.status} ${text}`);
};

/**
 * Whether Google still accepts a refresh token.
 * @param client - The OAuth client the token was issued to.
 * @param refreshToken - The token to check.
 * @returns False for `invalid_grant`; throws on any other failure (offline, a broken client).
 */
export const isTokenValid = async (client: OAuthClient, refreshToken: string): Promise<boolean> =>
  (await refreshAccessToken(client, refreshToken)) !== undefined;
