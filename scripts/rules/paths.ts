import { $ } from 'bun';

/**
 * Lists paths of files committed or staged in git (ignored and untracked files are skipped).
 * @param pattern - Which files: '.' for all, '*.ts' for TypeScript in any folder.
 * @returns Paths relative to the repo root.
 * @example await gitPaths('*.ts'); // ['.githooks/hooks.ts', 'oxfmt.config.ts', ...]
 */
export const gitPaths = async (pattern = '.'): Promise<string[]> => {
  const listed = await $`git ls-files -z -- ${pattern}`.text();
  return listed.split('\0').filter(Boolean);
};
