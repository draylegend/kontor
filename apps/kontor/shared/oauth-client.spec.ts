import { Check } from 'typebox/value';
import { expect, test } from 'vitest';

import { ClientInputSchema, OAuthClientSchema } from './oauth-client.ts';

test('accepts trimmed credentials or a JSON file, nothing else', () => {
  expect(Check(OAuthClientSchema, { id: 'id', secret: 'secret' })).toBe(true);
  expect(Check(OAuthClientSchema, { id: ' id', secret: 'secret' })).toBe(false);
  expect(Check(OAuthClientSchema, { id: '', secret: 'secret' })).toBe(false);
  expect(Check(ClientInputSchema, { json: '{}' })).toBe(true);
  expect(Check(ClientInputSchema, { id: 'id' })).toBe(false);
});
