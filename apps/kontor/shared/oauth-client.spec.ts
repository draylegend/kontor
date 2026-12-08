import { Check } from 'typebox/value';
import { expect, test } from 'vitest';

import { OAuthClientSchema, clientFromJson } from './oauth-client.ts';

test('accepts credentials without spaces only', () => {
  expect(Check(OAuthClientSchema, { id: 'id', secret: 'secret' })).toBe(true);
  expect(Check(OAuthClientSchema, { id: ' id', secret: 'secret' })).toBe(false);
  expect(Check(OAuthClientSchema, { id: '', secret: 'secret' })).toBe(false);
  expect(Check(OAuthClientSchema, { id: 'id' })).toBe(false);
});

test('extracts client_id and client_secret from a Desktop app OAuth JSON', () => {
  const json = JSON.stringify({
    installed: {
      client_id: '123-abc.apps.googleusercontent.com',
      client_secret: 'GOCSPX-secret',
      project_id: 'kontor-personal',
    },
  });
  expect(clientFromJson(json)).toEqual({
    id: '123-abc.apps.googleusercontent.com',
    secret: 'GOCSPX-secret',
  });
});

test('rejects a Web application client, which Google redirects nowhere for a desktop app', () => {
  const json = JSON.stringify({ web: { client_id: 'id', client_secret: 'secret' } });
  expect(() => clientFromJson(json)).toThrow('Desktop app');
});

test('rejects invalid JSON, missing or padded credentials', () => {
  expect(() => clientFromJson('not-json')).toThrow(SyntaxError);
  const missing = { installed: { client_id: 'id' } };
  expect(() => clientFromJson(JSON.stringify(missing))).toThrow('Desktop app OAuth client JSON');
  const padded = { installed: { client_id: ' id ', client_secret: 'secret' } };
  expect(() => clientFromJson(JSON.stringify(padded))).toThrow('Desktop app OAuth client JSON');
});
