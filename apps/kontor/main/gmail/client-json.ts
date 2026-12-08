// Parses the OAuth client JSON downloaded from Google Cloud (`{ "installed": { ... } }`), so the
// user picks or pastes one file instead of copying fields by hand; also trims manual credentials.

import { field, isRecord, str } from '../../shared/json.ts';
import type { OAuthClient } from './google-oauth.ts';

/**
 * Normalizes and validates manual OAuth client fields.
 * @param client - Raw client fields from the form.
 * @returns Trimmed client credentials.
 */
export const normalizeClient = (client: OAuthClient): OAuthClient => {
  const id = client.id.trim();
  const secret = client.secret.trim();
  if (id === '' || secret === '') {
    throw new Error('Client ID and client secret are required');
  }
  return { id, secret };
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
  if (!isRecord(parsed)) {
    throw new Error('Expected a Google OAuth client JSON object');
  }
  // A Web application client fails later with redirect_uri_mismatch: only Desktop app clients
  // (`installed`) accept the loopback redirect.
  if (isRecord(field(parsed, 'web'))) {
    throw new Error('This is a Web application client: create one of type Desktop app');
  }
  let block: unknown = parsed;
  if (isRecord(field(parsed, 'installed'))) {
    block = field(parsed, 'installed');
  }
  return normalizeClient({
    id: str(block, 'client_id'),
    secret: str(block, 'client_secret'),
  });
};
