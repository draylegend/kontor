import { expect, test } from 'bun:test';

import { createRepo } from './test-helpers.ts';

test('accepts hyphens, dots and all-caps names', async () => {
  await using repo = await createRepo();
  await repo.stage({ 'README.md': '', 'src/title-bar.spec.ts': '', 'vite.config.ts': '' });
  const { code } = await repo.run('scripts/rules/names.ts');
  expect(code).toBe(0);
});

test('skips sp00ky migrations, but only in the folder sp00ky.yml names', async () => {
  await using repo = await createRepo();
  await repo.stage({
    'db/schema/migrations/20261207120000_init.surql': '',
    'db/sp00ky.yml': 'schema: ./schema\n',
  });
  const skipped = await repo.run('scripts/rules/names.ts');
  expect(skipped.code).toBe(0);
  await repo.stage({ 'db/other/20261207120000_init.surql': '' });
  const { code, stderr } = await repo.run('scripts/rules/names.ts');
  expect(code).toBe(1);
  expect(stderr).toContain('db/other/');
});

for (const name of ['title_bar.ts', 'title bar.ts', 'titleBar.ts', 'my_dir/a.ts']) {
  test(`rejects ${name}`, async () => {
    await using repo = await createRepo();
    await repo.stage({ [name]: '' });
    const { code, stderr } = await repo.run('scripts/rules/names.ts');
    expect(code).toBe(1);
    expect(stderr).toContain(name);
  });
}
