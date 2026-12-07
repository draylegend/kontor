import { expect, test } from 'bun:test';

import { createRepo } from './test-helpers.ts';

test('accepts hyphens, dots and all-caps names', async () => {
  await using repo = await createRepo();
  await repo.stage({ 'README.md': '', 'src/title-bar.spec.ts': '', 'vite.config.ts': '' });
  const { code } = await repo.run('scripts/rules/names.ts');
  expect(code).toBe(0);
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
