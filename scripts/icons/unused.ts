// Fails when the icon list does not match the code: an unused icon (no code uses its name) is still
// active, or a used one is commented out. `--fix` comments them out or back in. Tests do not count:
// they are not bundled. Nor are comments (comments.ts).
// Usage: bun scripts/icons/unused.ts <icon list> <source folder> [--fix]

import { join, resolve } from 'node:path';

import { Glob } from 'bun';

import { report } from '../rules/report.ts';
import { withoutComments } from './comments.ts';
import { markUnused, parseIcons } from './list.ts';
import { iconUses } from './uses.ts';

// Index of the first argument in Bun.argv, which is [bun, this script, ...arguments].
const FIRST_ARG = 2;
const args = Bun.argv.slice(FIRST_ARG);
const [list, source] = args.filter(arg => !arg.startsWith('--')).map(arg => resolve(arg));
if (list === undefined || source === undefined) {
  report('icons: usage', ['bun scripts/icons/unused.ts <icon list> <source folder> [--fix]']);
  process.exit(1);
}

const text = await Bun.file(list).text();
const icons = parseIcons(text);
const names = icons.map(icon => icon.name);
const named = new Set<string>();
for await (const file of new Glob('**/*.ts').scan(source)) {
  const path = join(source, file);
  if (!/\.(?:spec|test)\.ts$/u.test(file) && path !== list) {
    for (const name of iconUses(withoutComments(await Bun.file(path).text()), names)) {
      named.add(name);
    }
  }
}

if (args.includes('--fix')) {
  const fixed = markUnused(text, [...named]);
  if (fixed !== text) {
    await Bun.write(list, fixed);
  }
} else {
  const state = { false: 'unused', true: 'used, but commented out' } as const;
  report(
    `icons: ${list} does not match the code (fix: bun run fmt)`,
    icons
      .filter(icon => named.has(icon.name) === icon.unused)
      .map(icon => `${icon.name}: ${state[`${icon.unused}`]}`),
  );
}
