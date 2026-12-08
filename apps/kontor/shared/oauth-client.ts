// The OAuth client the user enters or imports: one schema (TypeBox, the validator of Elysia 2) for
// the page, which checks it before it sends, and the main process, which checks it again (a trust
// boundary: the page could send anything over RPC). The page reads an imported file itself, so
// only id and secret cross RPC.

import { Type } from 'typebox';
import type { Static } from 'typebox';
import { Check } from 'typebox/value';

// Not empty, no spaces: Google's ids and secrets have none (the form trims what the user typed).
const Credential = Type.Readonly(Type.String({ pattern: /^\S+$/u.source }));

export const OAuthClientSchema = Type.Object({ id: Credential, secret: Credential });
export type OAuthClient = Static<typeof OAuthClientSchema>;

// `client_secret_*.json` as Google Cloud downloads it for a Desktop app client.
const DesktopClientJson = Type.Object({
  installed: Type.Object({ client_id: Credential, client_secret: Credential }),
});
// A Web application client fails later with redirect_uri_mismatch: only Desktop app clients
// (`installed`) accept the loopback redirect.
const WebClientJson = Type.Object({ web: Type.Object({}) });

/**
 * Extracts `client_id` and `client_secret` from Google Cloud's downloaded OAuth JSON.
 * @param jsonText - Contents of `client_secret_*.json`.
 * @returns Validated OAuth client credentials.
 */
export const clientFromJson = (jsonText: string): OAuthClient => {
  // A file that is no JSON at all throws JSON.parse's own SyntaxError.
  const parsed: unknown = JSON.parse(jsonText);
  if (Check(WebClientJson, parsed)) {
    throw new Error('This is a Web application client: create one of type Desktop app');
  }
  if (!Check(DesktopClientJson, parsed)) {
    throw new Error('Expected the Desktop app OAuth client JSON from Google Cloud');
  }
  return { id: parsed.installed.client_id, secret: parsed.installed.client_secret };
};
