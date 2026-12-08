import { afterEach, expect, mock, spyOn, test } from 'bun:test';

import { clearCachedAccessToken } from './sign-in.ts';
import { GmailSync } from './sync.ts';
import type { GmailState } from './sync.ts';
import { stubFetch } from './test-fetch.ts';

const TEN_MINUTES_SECONDS = 600;
const FAST_POLL_MS = 15;
const WAIT_MS = 45;
const THREADS_AFTER_CHANGE = 2;

const thread = (id: string, internalDate: string): unknown => ({
  historyId: '2',
  id,
  messages: [
    {
      internalDate,
      payload: { headers: [{ name: 'Subject', value: `Subject ${id}` }] },
      snippet: 'Body',
    },
  ],
});

// Gmail with one thread labeled Kontor until the first history.list, then two.
const fakeGmail = (): ((url: string) => Promise<Response>) => {
  const ids = ['t1'];
  const routes: readonly (readonly [string, () => unknown])[] = [
    [
      'oauth2.googleapis.com/token',
      () => ({ access_token: 'access', expires_in: TEN_MINUTES_SECONDS }),
    ],
    ['/labels', () => ({ labels: [{ id: 'L1', name: 'Kontor' }] })],
    ['/profile', () => ({ historyId: String(ids.length) })],
    [
      '/history?',
      () => {
        ids[1] = 't2';
        return { history: [{ id: '2' }], historyId: '2' };
      },
    ],
    ['/threads?', () => ({ threads: ids.map(id => ({ id })) })],
    ['/threads/t1', () => thread('t1', '1800000000000')],
    ['/threads/t2', () => thread('t2', '1900000000000')],
  ];
  return url => Promise.resolve(Response.json(routes.find(([part]) => url.includes(part))?.[1]()));
};

const mockStore = (initial: Readonly<Record<string, string>>): void => {
  const data: Record<string, string> = { ...initial };
  spyOn(Bun.secrets, 'get').mockImplementation(({ name }: Readonly<{ name: string }>) =>
    // oxlint-disable-next-line unicorn/no-null
    Promise.resolve(data[name] ?? null),
  );
  spyOn(Bun.secrets, 'set').mockImplementation(
    ({ name, value }: Readonly<{ name: string; value: string }>) => {
      data[name] = value;
      return Promise.resolve();
    },
  );
};

afterEach(() => {
  clearCachedAccessToken();
  mock.restore();
});

test('stays idle when no Gmail credentials are stored', async () => {
  mockStore({});
  const states: GmailState[] = [];
  const sync = new GmailSync(state => {
    states.push(state);
  });
  const initial = await sync.start();
  expect(initial.connected).toBe(false);
  expect(initial.mode).toBe('idle');
  sync.stop();
});

test('polls history.list and picks up new changes in near real time', async () => {
  mockStore({ client_id: 'id', client_secret: 'secret', refresh_token: 'refresh' });
  stubFetch(fakeGmail());
  const states: GmailState[] = [];
  const sync = new GmailSync(
    state => {
      states.push(state);
    },
    { activePollMs: FAST_POLL_MS },
  );
  const first = await sync.start();
  expect([first.mode, first.threads.length]).toEqual(['polling', 1]);
  await Bun.sleep(WAIT_MS);
  expect(sync.state().threads).toHaveLength(THREADS_AFTER_CHANGE);
  sync.stop();
  expect(sync.state().connected).toBe(false);
});
