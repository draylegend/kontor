// PKCE (RFC 7636, S256): Google requires it for desktop apps, whose client secret is not secret.

// 32 random bytes give the 43 base64url characters RFC 7636 asks for at least.
const VERIFIER_BYTES = 32;

export interface Pkce {
  readonly challenge: string;
  readonly verifier: string;
}

/**
 * A fresh verifier and its challenge.
 * @returns The verifier (sent with the code exchange) and its SHA-256 challenge (sent on consent).
 */
export const createPkce = async (): Promise<Pkce> => {
  const verifier = Buffer.from(crypto.getRandomValues(new Uint8Array(VERIFIER_BYTES))).toString(
    'base64url',
  );
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return { challenge: Buffer.from(digest).toString('base64url'), verifier };
};
