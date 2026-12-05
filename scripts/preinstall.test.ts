import { expect, test } from 'bun:test';

import { createRepo } from './rules/test-helpers.ts';

test.each([
  ['bun/1.4.5 npm/? node/v24 linux x64', 0],
  ['npm/10.0.0 node/v24 linux x64', 1],
  ['', 1],
])('user agent %j exits with %d', async (agent, expected) => {
  await using repo = await createRepo();
  const { code } = await repo.run('scripts/preinstall.ts', [], { npm_config_user_agent: agent });
  expect(code).toBe(expected);
});
