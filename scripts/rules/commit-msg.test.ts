import { describe, expect, test } from 'bun:test';

import { NON_ASCII_CHAR, createRepo } from './test-helpers.ts';

const MAX_LINE = 72;
const SCISSORS = '# ------------------------ >8 ------------------------';

const check = async (message: string, config: readonly string[] = []): Promise<number> => {
  await using repo = await createRepo();
  if (config.length > 0) {
    await repo.git('config', ...config);
  }
  const file = `${repo.dir}/MSG`;
  await Bun.write(file, message);
  const { code } = await repo.run('scripts/rules/commit-msg.ts', [file]);
  return code;
};

describe('commit-msg', () => {
  test.each([
    'feat: add x\n',
    'fix(desktop): handle y\n',
    'feat(api)!: drop z\n\nBREAKING CHANGE: z is gone\n',
    'docs: a\n\nbody line\n',
    'docs: a\n# a comment line\n',
    'Revert "feat: add x"\n',
    'fixup! fix: y\n',
    `docs: a\n${SCISSORS}\nANY diff ${NON_ASCII_CHAR}\n`,
  ])('accepts %j', async message => {
    expect(await check(message)).toBe(0);
  });

  test.each([
    'add x\n',
    'feat: Add x\n',
    'feat: add x.\n',
    'feat(Desktop): add x\n',
    'wip: add x\n',
    'feat: add x\nbody without blank line\n',
    'feat: add x\n\n\n',
    `feat: ${'x'.repeat(MAX_LINE)}\n`,
    `feat: add ${NON_ASCII_CHAR}\n`,
    'feat: add x\n\nBREAKING CHANGE: no bang\n',
    'Revert "add x"\n',
    // A merge title is valid only during a real merge (MERGE_HEAD).
    "Merge branch 'dev'\n",
  ])('rejects %j', async message => {
    expect(await check(message)).toBe(1);
  });

  test('reads the comment prefix from git config', async () => {
    const config = ['core.commentChar', ';'];
    expect(await check('docs: a\n; comment\n', config)).toBe(0);
    expect(await check('docs: a\n# no longer a comment\n', config)).toBe(1);
  });
});
