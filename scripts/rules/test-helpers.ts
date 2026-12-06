// Test helpers: rules read git state of the working directory, so each test gets its own
// temporary repo and runs the rule there as a separate process (rules call process.exit).

import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { $ } from 'bun';

// Isolated from the repo whose hook runs the tests: Git exports GIT_INDEX_FILE, GIT_DIR etc. to
// hooks, and passing them on made the temp repo's `git add` overwrite the committing repo's index.
const ENV = Object.fromEntries(
  Object.entries(Bun.env).filter(([name]: readonly [string, unknown]) => !name.startsWith('GIT_')),
);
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
  const temp = await mkdtemp(join(tmpdir(), 'rules-'));
  const dir = join(temp, 'repo');
  // Isolated from the developer's git config (AGENTS.md: never require or change it) by an empty
  // global config next to the repo: a plain file, the same on every OS. Not the null device:
  // `devNull` (`\\.\nul` on Windows) is rejected by Git for Windows 2.55 ("Invalid argument"),
  // `NUL` broke in 2.56.0 (git-for-windows/git#6449), and `/dev/null` works on Windows only
  // through Git for Windows' own mapping (compat/mingw.c).
  const globalConfig = join(temp, 'gitconfig');
  await Bun.write(globalConfig, '');
  const gitEnv = { ...ENV, GIT_CONFIG_GLOBAL: globalConfig, GIT_CONFIG_NOSYSTEM: '1' };
  const git = async (...args: readonly string[]): Promise<void> => {
    await $`git ${args}`.cwd(dir).env(gitEnv).quiet();
  };
  // Creates `dir`, so it runs outside it.
  await $`git init -q ${dir}`.cwd(temp).env(gitEnv).quiet();
  return {
    [Symbol.asyncDispose]: () => rm(temp, { force: true, recursive: true }),
    dir,
    git,
    run: async (script, args = [], env = {}) => {
      // Path built first: the commands rule splits a shell call at `(`, also inside `${...}`.
      const path = join(ROOT, script);
      // `nothrow`: a failing rule (exit code 1) is what many tests expect.
      const result = await $`bun ${path} ${args}`
        .cwd(dir)
        .env({ ...gitEnv, ...env })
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
