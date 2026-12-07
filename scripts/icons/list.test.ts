import { expect, test } from 'bun:test';

import { markUnused, parseIcons } from './list.ts';

const LIST = `export const ICONS = {
  // Two squares.
  copy: 'M1 1h2',
  // Unused: star: 'M3 3z',
  minus: 'M4 12h16',
} as const;`;

test('lists active and commented-out icons, not other lines', () => {
  expect(parseIcons(LIST)).toStrictEqual([
    { name: 'copy', path: 'M1 1h2', unused: false },
    { name: 'star', path: 'M3 3z', unused: true },
    { name: 'minus', path: 'M4 12h16', unused: false },
  ]);
});

test('comments out unused icons and back in the used ones', () => {
  const marked = markUnused(LIST, ['copy', 'star']);
  expect(marked).toContain("  copy: 'M1 1h2',");
  expect(marked).toContain("  star: 'M3 3z',");
  expect(marked).toContain("  // Unused: minus: 'M4 12h16',");
  expect(marked).toContain('  // Two squares.');
});

test('keeps the text when it matches the code', () => {
  expect(markUnused(LIST, ['copy', 'minus'])).toBe(LIST);
});
