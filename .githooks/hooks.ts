// Runs the Git hook named by the shim that imported this file (setup: AGENTS.md, Git hooks).

import { $ } from 'bun';

// One focus per branch (AGENTS.md): everything changed must be staged, nothing left aside.
const rejectUnstaged = async (): Promise<void> => {
  // Path commits (`git commit <path>`, `--only`) use a temporary index (`next-index-*`);
  // re-staging formatted files there would leave the real index behind.
  const index = Bun.env.GIT_INDEX_FILE ?? '';
  if (/next-index-[^\\/]*$/u.test(index)) {
    console.error(
      'pre-commit: commit everything (`git commit`, `git commit -a`), not single paths',
    );
    process.exit(1);
  }
  const status = await $`git status --porcelain --untracked-files=all`.text();
  // Porcelain `XY path`: Y is the work tree; untracked files are `??`.
  const unstaged = status.split('\n').filter(line => line !== '' && line[1] !== ' ');
  if (unstaged.length > 0) {
    console.error(`pre-commit: stage everything first (git add -A):\n${unstaged.join('\n')}`);
    process.exit(1);
  }
};

const preCommit = async (): Promise<void> => {
  await rejectUnstaged();
  // The work tree equals the commit now: format it and re-stage, so formatting lands in this commit.
  await $`bun run fmt`;
  await $`git add -u`;
  // Only projects with staged changes (moon); pre-push still checks everything.
  await $`bun run verify --affected --status staged`;
};

const hooks: Readonly<Record<string, () => Promise<unknown>>> = {
  'commit-msg': () => $`bun scripts/rules/commit-msg.ts ${hookArgs}`,
  'pre-commit': preCommit,
  'pre-push': () => $`bun run verify`,
};

// Bun.argv: bun, the shim Git ran (its name picks the hook, not this file), Git's hook arguments.
const [, shim = '', ...hookArgs] = Bun.argv;
const name = shim.split(/[\\/]/u).at(-1) ?? '';
const hook = hooks[name];
if (hook === undefined) {
  throw new Error(`hooks.ts: unknown hook "${name}"`);
}

try {
  await hook();
} catch (error) {
  // A failed command already printed why: exit with its code, without Bun's stack trace.
  if (!(error instanceof $.ShellError)) {
    throw error;
  }
  process.exit(error.exitCode);
}
