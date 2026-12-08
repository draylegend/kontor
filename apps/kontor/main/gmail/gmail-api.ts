// The one Gmail REST call left: the account's address, which IMAP's XOAUTH2 sign-in needs and
// the OAuth token does not carry.

import { Type } from 'typebox';
import { Check } from 'typebox/value';

// https://developers.google.com/workspace/gmail/api/reference/rest/v1/users/getProfile
const PROFILE_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/profile';
const ProfileJson = Type.Object({ emailAddress: Type.String() });

/**
 * Reads the signed-in account's address.
 * @param accessToken - OAuth bearer token.
 * @param signal - Aborts the request.
 * @returns The address, e.g. `name@gmail.com`.
 */
export const gmailAddress = async (
  accessToken: string,
  signal: Readonly<AbortSignal>,
): Promise<string> => {
  const res = await fetch(PROFILE_URL, {
    headers: { authorization: `Bearer ${accessToken}` },
    signal,
  });
  if (!res.ok) {
    throw new Error(`Gmail API ${String(res.status)}: ${await res.text()}`);
  }
  const body: unknown = await res.json();
  if (!Check(ProfileJson, body)) {
    throw new Error('Gmail API answered in an unexpected shape');
  }
  return body.emailAddress;
};
