// Parses the OAuth client JSON downloaded from Google Cloud (`{ "installed": { ... } }`), so the
// user picks one file instead of copying fields by hand.

import { Type } from 'typebox';
import { Check } from 'typebox/value';

import { Credential } from '../../shared/oauth-client.ts';
import type { OAuthClient } from '../../shared/oauth-client.ts';

const DesktopClientJson = Type.Object({
  installed: Type.Object({ client_id: Credential, client_secret: Credential }),
});
// A Web application client fails later with redirect_uri_mismatch: only Desktop app clients
// (`installed`) accept the loopback redirect.
const WebClientJson = Type.Object({ web: Type.Object({}) });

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
  return { id: parsed.installed.client_id, secret: parsed.installed.client_secret };
};
