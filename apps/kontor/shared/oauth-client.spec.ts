import { Check } from 'typebox/value';
import { expect, test } from 'vitest';

import { OAuthClientSchema } from './oauth-client.ts';

test('accepts credentials without spaces only', () => {
  expect(Check(OAuthClientSchema, { id: 'id', secret: 'secret' })).toBe(true);
  expect(Check(OAuthClientSchema, { id: ' id', secret: 'secret' })).toBe(false);
  expect(Check(OAuthClientSchema, { id: '', secret: 'secret' })).toBe(false);
  expect(Check(OAuthClientSchema, { id: 'id' })).toBe(false);
});
