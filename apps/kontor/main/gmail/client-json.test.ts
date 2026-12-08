import { expect, test } from 'bun:test';

import { parseClientJson } from './client-json.ts';

test('extracts client_id and client_secret from a Desktop app OAuth JSON', () => {
  const json = JSON.stringify({
    installed: {
      client_id: '123-abc.apps.googleusercontent.com',
      client_secret: 'GOCSPX-secret',
      project_id: 'kontor-personal',
    },
  });
  expect(parseClientJson(json)).toEqual({
    id: '123-abc.apps.googleusercontent.com',
    secret: 'GOCSPX-secret',
  });
});

test('rejects a Web application client, which Google redirects nowhere for a desktop app', () => {
  const json = JSON.stringify({ web: { client_id: 'id', client_secret: 'secret' } });
  expect(() => parseClientJson(json)).toThrow('Desktop app');
});

test('rejects invalid JSON, missing or padded credentials', () => {
  expect(() => parseClientJson('not-json')).toThrow('Invalid JSON');
  const missing = { installed: { client_id: 'id' } };
  expect(() => parseClientJson(JSON.stringify(missing))).toThrow('Desktop app OAuth client JSON');
  const padded = { installed: { client_id: ' id ', client_secret: 'secret' } };
  expect(() => parseClientJson(JSON.stringify(padded))).toThrow('Desktop app OAuth client JSON');
});
