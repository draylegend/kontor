import { expect, test } from 'bun:test';

import { NON_ASCII_CHAR, createRepo } from './test-helpers.ts';

test('accepts ASCII text and binary files', async () => {
  await using repo = await createRepo();
  await repo.stage({ 'a.txt': 'plain\ttext\n', 'b.bin': `\0${NON_ASCII_CHAR}` });
  const { code } = await repo.run('scripts/rules/ascii.ts');
  expect(code).toBe(0);
});

test('skips the content of generated code', async () => {
  await using repo = await createRepo();
  await repo.stage({ 'a.gen.ts': `// caf${NON_ASCII_CHAR}\n` });
  const { code } = await repo.run('scripts/rules/ascii.ts');
  expect(code).toBe(0);
});

test('rejects non-ASCII content with file and line', async () => {
  await using repo = await createRepo();
  await repo.stage({ 'a.txt': `ok\ncaf${NON_ASCII_CHAR}\n` });
  const { code, stderr } = await repo.run('scripts/rules/ascii.ts');
  expect(code).toBe(1);
  expect(stderr).toContain('a.txt:2:');
});

test('rejects a non-ASCII file name', async () => {
  await using repo = await createRepo();
  // Git quotes such names by default; the rule must see the real one.
  await repo.git('config', 'core.quotePath', 'false');
  await repo.stage({ [`caf${NON_ASCII_CHAR}.txt`]: 'ok\n' });
  const { code, stderr } = await repo.run('scripts/rules/ascii.ts');
  expect(code).toBe(1);
  expect(stderr).toContain('file name');
});

test('skips a deleted file not yet staged', async () => {
  await using repo = await createRepo();
  await repo.stage({ 'a.txt': 'ok\n' });
  await Bun.file(`${repo.dir}/a.txt`).delete();
  const { code } = await repo.run('scripts/rules/ascii.ts');
  expect(code).toBe(0);
});
