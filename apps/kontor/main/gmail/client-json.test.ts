import { expect, test } from 'bun:test';

import { normalizeClient, parseClientJson } from './client-json.ts';

test('extracts the trimmed client_id and client_secret from a Desktop app OAuth JSON', () => {
  const json = JSON.stringify({
    installed: {
      client_id: '  123-abc.apps.googleusercontent.com ',
      client_secret: ' GOCSPX-secret\n',
      project_id: ' kontor-personal ',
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

test('rejects invalid JSON or missing credentials', () => {
  expect(() => parseClientJson('not-json')).toThrow('Invalid JSON');
  expect(() => parseClientJson(JSON.stringify({ installed: { client_id: 'id' } }))).toThrow(
    'Client ID and client secret are required',
  );
  expect(() => normalizeClient({ id: '   ', secret: 'secret' })).toThrow(
    'Client ID and client secret are required',
  );
});
