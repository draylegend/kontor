// Parses the OAuth client JSON downloaded from Google Cloud (`{ "installed": { ... } }`), so the
// user picks or pastes one file instead of copying fields by hand; also trims manual credentials.

import { Type } from 'typebox';
import { Check } from 'typebox/value';

import { OAuthClientSchema } from '../../shared/oauth-client.ts';
import type { OAuthClient } from '../../shared/oauth-client.ts';

const DesktopClientJson = Type.Object({
  installed: Type.Object({ client_id: Type.String(), client_secret: Type.String() }),
});
// A Web application client fails later with redirect_uri_mismatch: only Desktop app clients
// (`installed`) accept the loopback redirect.
const WebClientJson = Type.Object({ web: Type.Object({}) });

/**
 * Trims and validates OAuth client fields.
 * @param client - Client fields as entered.
 * @returns Trimmed client credentials.
 */
export const normalizeClient = (client: OAuthClient): OAuthClient => {
  const trimmed = { id: client.id.trim(), secret: client.secret.trim() };
  if (!Check(OAuthClientSchema, trimmed)) {
    throw new Error('Client ID and client secret are required, without spaces');
  }
  return trimmed;
};

const parseJson = (jsonText: string): unknown => {
  try {
    return JSON.parse(jsonText);
  } catch {
    throw new Error('Invalid JSON: download the Desktop app OAuth client JSON from Google Cloud');
  }
};

/**
 * Extracts `client_id` and `client_secret` from Google Cloud's downloaded OAuth JSON.
 * @param jsonText - Contents of `client_secret_*.json`.
 * @returns Validated OAuth client credentials.
 */
export const parseClientJson = (jsonText: string): OAuthClient => {
  const parsed = parseJson(jsonText);
  if (Check(WebClientJson, parsed)) {
    throw new Error('This is a Web application client: create one of type Desktop app');
  }
  if (!Check(DesktopClientJson, parsed)) {
    throw new Error('Expected the Desktop app OAuth client JSON from Google Cloud');
  }
  return normalizeClient({
    id: parsed.installed.client_id,
    secret: parsed.installed.client_secret,
  });
};
