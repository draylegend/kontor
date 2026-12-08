// Connects the user's Google account: the OAuth client JSON or fields the user entered in the app,
// then Google's sign-in in the browser. Runs in the main process: the client secret and tokens never
// reach the page (docs/designs/mvp.md, refresh token holder). The browser opener comes from the
// caller: the Electrobun SDK loads its native library on import, which tests do not have.

import { Check } from 'typebox/value';

import { ClientInputSchema } from '../../shared/oauth-client.ts';
import { normalizeClient, parseClientJson } from './client-json.ts';
import { consentUrl, exchangeCode, refreshAccessToken } from './google-oauth.ts';
import { clearOAuthSecrets, readSecret, writeSecret } from './keychain.ts';
import { listenForCode } from './loopback.ts';
import { createPkce } from './pkce.ts';
import type { ClientInput, OAuthClient } from './types.ts';

export type { ClientInput } from './types.ts';

// Refresh one minute early so an API call never starts with an expiring bearer token.
const EXPIRY_SAFETY_MS = 60_000;

// Electrobun's Utils.openExternal: false when no browser opened.
type OpenBrowser = (url: string) => boolean;

interface CachedToken {
  readonly accessToken: string;
  readonly clientId: string;
  readonly expiresAt: number;
}

// The pending browser sign-in and the last access token, for this process only.
const live: { cancel?: () => void; token?: CachedToken } = {};

// The page's input crosses RPC unchecked: its type is only a promise.
const parseInput = (input: ClientInput): OAuthClient => {
  if (!Check(ClientInputSchema, input)) {
    throw new Error('Expected OAuth client fields or a client JSON file');
  }
  if ('json' in input) {
    return parseClientJson(input.json);
  }
  return normalizeClient(input);
};

const readStoredClient = async (): Promise<OAuthClient | undefined> => {
  const id = await readSecret('client_id');
  const secret = await readSecret('client_secret');
  if (id === '' || secret === '') {
    return undefined;
  }
  return { id, secret };
};

/** Cancels an in-flight browser sign-in, closing its local loopback port at once. */
export const cancelGmailConnect = (): void => {
  const { cancel } = live;
  delete live.cancel;
  cancel?.();
};

/** Clears the in-memory access token cache (used on disconnect and in tests). */
export const clearCachedAccessToken = (): void => {
  delete live.token;
};

// Closes the port on every failure (a no-op after the redirect arrived) and forgets the sign-in.
const endSignIn = (cancel: () => void): void => {
  cancel();
  if (live.cancel === cancel) {
    delete live.cancel;
  }
};

// Google's sign-in page in the browser, then the code from its redirect traded for a refresh token.
const askGoogle = async (client: OAuthClient, openBrowser: OpenBrowser): Promise<string> => {
  // Supersede any earlier unfinished sign-in so an abandoned browser tab never leaks an open port.
  cancelGmailConnect();
  const state = crypto.randomUUID();
  const { cancel, code, redirectUri } = listenForCode(state);
  live.cancel = cancel;
  try {
    const signIn = { ...(await createPkce()), redirectUri, state };
    if (!openBrowser(consentUrl(client, signIn))) {
      throw new Error('could not open the browser for Google sign-in');
    }
    return await exchangeCode(client, signIn, await code);
  } finally {
    endSignIn(cancel);
  }
};

// The cached access token while it is valid, else a fresh one; empty when Google revoked the grant.
const accessTokenFor = async (
  client: OAuthClient,
  refreshToken: string,
  now: number,
): Promise<string> => {
  const { token } = live;
  if (token?.clientId === client.id && token.expiresAt - EXPIRY_SAFETY_MS > now) {
    return token.accessToken;
  }
  delete live.token;
  const grant = await refreshAccessToken(client, refreshToken);
  if (grant === undefined) {
    return '';
  }
  live.token = {
    accessToken: grant.accessToken,
    clientId: client.id,
    expiresAt: now + grant.expiresInMs,
  };
  return grant.accessToken;
};

/**
 * Returns a valid Gmail bearer token, reusing the cached one until a minute before expiry.
 * @param now - Current timestamp in milliseconds.
 * @returns The bearer token and stored client, or `undefined` when disconnected or revoked.
 */
export const getGmailSession = async (
  now = Date.now(),
): Promise<{ readonly accessToken: string; readonly client: OAuthClient } | undefined> => {
  const client = await readStoredClient();
  const refreshToken = await readSecret('refresh_token');
  if (client === undefined || refreshToken === '') {
    delete live.token;
    return undefined;
  }
  const accessToken = await accessTokenFor(client, refreshToken, now);
  if (accessToken === '') {
    return undefined;
  }
  return { accessToken, client };
};

/**
 * Whether Gmail is connected: a stored client (id and secret) and a refresh token Google accepts.
 * @returns False also for a revoked or expired token.
 */
export const isGmailConnected = async (): Promise<boolean> =>
  (await getGmailSession()) !== undefined;

/**
 * Signs in through the browser with the client the user entered, then stores client and token.
 * @param input - Google Cloud OAuth client JSON or manual fields.
 * @param openBrowser - Opens Google's sign-in page.
 */
export const connectGmail = async (input: ClientInput, openBrowser: OpenBrowser): Promise<void> => {
  const client = parseInput(input);
  const token = await askGoogle(client, openBrowser);
  delete live.token;
  // Only a client that signed in is kept, so a mistyped one never counts as connected.
  await writeSecret('client_id', client.id);
  await writeSecret('client_secret', client.secret);
  await writeSecret('refresh_token', token);
};

/** Cancels any pending sign-in and removes stored Gmail OAuth credentials from the OS keychain. */
export const disconnectGmail = async (): Promise<void> => {
  cancelGmailConnect();
  delete live.token;
  await clearOAuthSecrets();
};
