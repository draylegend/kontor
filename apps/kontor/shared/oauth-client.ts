// The OAuth client the user enters: one schema (TypeBox, the validator of Elysia 2) for
// the page, which checks it before it sends, and the main process, which checks it again (a trust
// boundary: the page could send anything over RPC).

import { Type } from 'typebox';
import type { Static } from 'typebox';

// Not empty, no spaces: Google's ids and secrets have none (the form trims what the user copied).
const Credential = Type.Readonly(Type.String({ pattern: /^\S+$/u.source }));

export const OAuthClientSchema = Type.Object({ id: Credential, secret: Credential });
export type OAuthClient = Static<typeof OAuthClientSchema>;
