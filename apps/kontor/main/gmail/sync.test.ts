import { afterEach, expect, mock, spyOn, test } from 'bun:test';

import { fakeImap } from './fake-imap.ts';
import { clearCachedAccessToken } from './sign-in.ts';
import { GmailSync } from './sync.ts';
import { stubFetch } from './test-fetch.ts';

const TEN_MINUTES_SECONDS = 600;

const mockStore = (stored: Readonly<Record<string, string>>): void => {
  spyOn(Bun.secrets, 'get').mockImplementation(({ name }: Readonly<{ name: string }>) =>
    // oxlint-disable-next-line unicorn/no-null -- Bun.secrets answers null for a missing secret
    Promise.resolve(stored[name] ?? null),
  );
};

// Google's token endpoint and the Gmail profile (the address for IMAP sign-in).
const stubGoogle = (): void => {
  stubFetch(url => {
    if (url.includes('/token')) {
      return Promise.resolve(
        Response.json({ access_token: 'access', expires_in: TEN_MINUTES_SECONDS }),
      );
    }
    return Promise.resolve(Response.json({ emailAddress: 'me@example.com' }));
  });
};

afterEach(() => {
  clearCachedAccessToken();
  mock.restore();
});

test('stays disconnected when no Gmail credentials are stored', async () => {
  mockStore({});
  const sync = new GmailSync(() => {
    // No window in this test.
  });
  const state = await sync.start();
  expect(state.connected).toBe(false);
  sync.stop();
});

// A sync against the fake server that reports the thread ids once a second thread arrives.
const syncWithPush = (
  port: number,
): { readonly pushed: Promise<readonly string[]>; readonly sync: GmailSync } => {
  const pushed = Promise.withResolvers<readonly string[]>();
  const sync = new GmailSync(
    state => {
      if (state.threads.length > 1) {
        pushed.resolve(state.threads.map(thread => thread.id));
      }
    },
    { server: { hostname: '127.0.0.1', port, tls: false } },
  );
  return { pushed: pushed.promise, sync };
};

test('loads the Kontor threads, then reloads at once when the server pushes a change', async () => {
  mockStore({ client_id: 'id', client_secret: 'secret', refresh_token: 'refresh' });
  stubGoogle();
  const imap = fakeImap();
  const { pushed, sync } = syncWithPush(imap.port);
  const first = await sync.start();
  expect(first.threads.map(thread => [thread.subject, thread.sender])).toEqual([
    ['Hello', 'Ann <ann@example.com>'],
  ]);
  await imap.push();
  expect(await pushed).toEqual(['42', '41']);
  sync.stop();
  imap.stop();
});

test('creates a label in Gmail and shows it', async () => {
  mockStore({ client_id: 'id', client_secret: 'secret', refresh_token: 'refresh' });
  stubGoogle();
  const imap = fakeImap();
  const { sync } = syncWithPush(imap.port);
  const first = await sync.start();
  expect(first.label).toBe('INBOX');
  const after = await sync.changeLabel({ kind: 'create', name: 'Clients' });
  expect([after.label, after.labels.map(label => label.name)]).toEqual([
    'Clients',
    ['INBOX', 'Kontor', 'Clients'],
  ]);
  sync.stop();
  imap.stop();
});
