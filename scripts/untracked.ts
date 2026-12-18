/**
 * Fails when the tree holds a file that is neither tracked nor in .gitignore; git itself always
 * exits 0 here.
 */
import { $ } from 'bun';

const files = await $`git ls-files --others --exclude-standard`.text();
if (files) throw new Error(`untracked files; add them or list them in .gitignore:\n${files}`);
