import { expect, test } from 'bun:test';

import { createRepo } from './test-helpers.ts';

const BACKTICK = 96;

const exitCode = async (files: Readonly<Record<string, string>>): Promise<number> => {
  await using repo = await createRepo();
  await repo.stage(files);
  const { code } = await repo.run('scripts/rules/commands.ts');
  return code;
};

const withScript = (script: string): Readonly<Record<string, string>> => ({
  'package.json': JSON.stringify({ scripts: { check: script } }),
});

test.each(['bun run fmt', 'git status && bun i', 'CI=1 bun test', 'bun -e "npx is only text"'])(
  'accepts %j',
  async script => {
    expect(await exitCode(withScript(script))).toBe(0);
  },
);

test.each([
  'npx tool',
  'bun x tool',
  'bun --cwd a x tool',
  'bun i; npm i',
  'bun i & curl a',
  'bun i\nyarn',
  'bun i || (pnpm i)',
])('rejects %j', async script => {
  expect(await exitCode(withScript(script))).toBe(1);
});

test('checks moon tasks', async () => {
  await using repo = await createRepo();
  await repo.stage({
    'moon.jsonc': '{ "tasks": { "a": { "command": "npm", "args": ["i"] } } }',
    'package.json': '{}',
  });
  const { code, stderr } = await repo.run('scripts/rules/commands.ts');
  expect(code).toBe(1);
  expect(stderr).toContain('npm i');
});

test('checks Bun shell calls in .ts files', async () => {
  // Built at runtime: a literal shell call here would fail the rule on this file itself.
  const tick = String.fromCodePoint(BACKTICK);
  const files = { 'a.ts': `await $${tick}npx tool${tick};\n`, 'package.json': '{}' };
  expect(await exitCode(files)).toBe(1);
});

test('rejects a moon config that is not JSONC', async () => {
  await using repo = await createRepo();
  await repo.stage({ 'moon.yml': 'tasks: {}\n', 'package.json': '{}' });
  const { code, stderr } = await repo.run('scripts/rules/commands.ts');
  expect(code).toBe(1);
  expect(stderr).toContain('must be JSONC');
});
