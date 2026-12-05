// Test helpers: rules read git state of the working directory, so each test gets its own
// temporary repo and runs the rule there as a separate process (rules call process.exit).

import { mkdtemp, rm } from 'node:fs/promises';
import { devNull, tmpdir } from 'node:os';
import { join } from 'node:path';

import { $ } from 'bun';

// Isolated from the developer's git config (AGENTS.md: never require or change it) and from the
// repo whose hook runs the tests: Git exports GIT_INDEX_FILE, GIT_DIR etc. to hooks, and passing them
// on made the temp repo's `git add` overwrite the committing repo's index.
const GIT_ENV = {
  ...Object.fromEntries(
    Object.entries(Bun.env).filter(
      ([name]: readonly [string, unknown]) => !name.startsWith('GIT_'),
    ),
  ),
  GIT_CONFIG_GLOBAL: devNull,
  GIT_CONFIG_NOSYSTEM: '1',
};
// Scripts are given relative to the project root, two levels above this file.
const ROOT = join(import.meta.dir, '..', '..');
// Decimal: oxfmt lowercases hex digits, oxlint (number-literal-case) wants them uppercase.
const E_ACUTE = 233;
// A non-ASCII character built at runtime: oxfmt turns a unicode escape into the character itself.
const NON_ASCII_CHAR = String.fromCodePoint(E_ACUTE);

type Files = Readonly<Record<string, string>>;

interface Run {
  readonly code: number;
  readonly stderr: string;
}

interface Repo extends AsyncDisposable {
  readonly dir: string;
  /** Runs `git` with the given arguments in the repo. */
  readonly git: (...args: readonly string[]) => Promise<void>;
  /** Runs a script (path from the project root) in the repo. */
  readonly run: (script: string, args?: readonly string[], env?: Files) => Promise<Run>;
  /** Writes files (path to content) and stages them. */
  readonly stage: (files: Files) => Promise<void>;
}

/**
 * Creates an empty git repo in the temp folder; `await using` deletes it at the end of the scope.
 * @returns The repo and helpers bound to it.
 */
const createRepo = async (): Promise<Repo> => {
  const dir = await mkdtemp(join(tmpdir(), 'rules-'));
  const git = async (...args: readonly string[]): Promise<void> => {
    await $`git ${args}`.cwd(dir).env(GIT_ENV).quiet();
  };
  await git('init', '-q');
  return {
    [Symbol.asyncDispose]: () => rm(dir, { force: true, recursive: true }),
    dir,
    git,
    run: async (script, args = [], env = {}) => {
      // Path built first: the commands rule splits a shell call at `(`, also inside `${...}`.
      const path = join(ROOT, script);
      // `nothrow`: a failing rule (exit code 1) is what many tests expect.
      const result = await $`bun ${path} ${args}`
        .cwd(dir)
        .env({ ...GIT_ENV, ...env })
        .nothrow()
        .quiet();
      return { code: result.exitCode, stderr: result.stderr.toString() };
    },
    stage: async files => {
      await Promise.all(
        Object.entries(files).map(([path, text]: readonly [string, string]) =>
          Bun.write(join(dir, path), text),
        ),
      );
      await git('add', '-A');
    },
  };
};

export { NON_ASCII_CHAR, createRepo };
