import { expect, test } from 'bun:test';

import { createPkce } from './pkce.ts';

test('makes a 43-character verifier and its S256 challenge', async () => {
  const { challenge, verifier } = await createPkce();
  expect(verifier).toMatch(/^[\w-]{43}$/u);
  const digest = new Bun.CryptoHasher('sha256').update(verifier).digest('base64url');
  expect(challenge).toBe(digest);
});

test('makes a new verifier every time', async () => {
  const [first, second] = await Promise.all([createPkce(), createPkce()]);
  expect(first.verifier).not.toBe(second.verifier);
});
