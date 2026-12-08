import { afterEach, expect, mock, spyOn, test } from 'bun:test';

import {
  cancelGmailConnect,
  clearCachedAccessToken,
  connectGmail,
  disconnectGmail,
  isGmailConnected,
} from './sign-in.ts';

const TEN_MINUTES_SECONDS = 600;
const TICK_MS = 10;

// A stand-in for the OS credential store: no test touches the real one.
const createStore = (
  initial: Readonly<Record<string, string>>,
): Readonly<Record<string, string>> => {
  const data: Record<string, string> = { ...initial };
  spyOn(Bun.secrets, 'get').mockImplementation(({ name }: Readonly<{ name: string }>) =>
    // Bun.secrets.get answers null for a secret it does not hold.
    // oxlint-disable-next-line unicorn/no-null
    Promise.resolve(data[name] ?? null),
  );
  spyOn(Bun.secrets, 'set').mockImplementation(
    ({ name, value }: Readonly<{ name: string; value: string }>) => {
      data[name] = value;
      return Promise.resolve();
    },
  );
  spyOn(Bun.secrets, 'delete').mockImplementation(({ name }: Readonly<{ name: string }>) => {
    const existed = name in data;
    delete data[name];
    return Promise.resolve(existed);
  });
  return data;
};

afterEach(() => {
  cancelGmailConnect();
  clearCachedAccessToken();
  mock.restore();
});

test('not connected without both client_id and client_secret, and Google is not asked', async () => {
  createStore({ client_id: 'id', refresh_token: 'refresh' });
  const google = spyOn(globalThis, 'fetch');
  expect(await isGmailConnected()).toBe(false);
  expect(google).not.toHaveBeenCalled();
});

test('reuses the cached access token across checks instead of calling Google every time', async () => {
  createStore({ client_id: 'id', client_secret: 'secret', refresh_token: 'refresh' });
  const google = spyOn(globalThis, 'fetch').mockResolvedValue(
    Response.json({ access_token: 'access', expires_in: TEN_MINUTES_SECONDS }),
  );
  expect(await isGmailConnected()).toBe(true);
  expect(await isGmailConnected()).toBe(true);
  expect(google).toHaveBeenCalledTimes(1);
});

test('cancels an in-flight browser sign-in at once so a mistyped client never locks the UI', async () => {
  createStore({});
  const pending = connectGmail({ id: 'id', secret: 'secret' }, () => true);
  // Yield until `createPkce` finishes and `listenForCode` opens the loopback server.
  await Bun.sleep(TICK_MS);
  cancelGmailConnect();
  expect(await pending.catch(String)).toContain('cancelled');
});

test('disconnect clears the stored client and token', async () => {
  const data = createStore({
    client_id: 'id',
    client_secret: 'secret',
    refresh_token: 'refresh',
  });
  await disconnectGmail();
  expect(data).toEqual({});
});
