import { expect, test } from 'bun:test';

import { iconUses } from './uses.ts';

const NAMES = ['copy', 'minus', 'square', 'star'];

test('finds names in static attributes, expressions and data', () => {
  const code = [
    '`<svg kIcon="minus"></svg>`',
    `\`<svg [kIcon]="open ? 'copy' : 'square'"></svg>\``,
    "const items = [{ icon: 'star' }];",
  ].join('\n');
  expect(iconUses(code, NAMES)).toStrictEqual(['minus', 'copy', 'square', 'star']);
});

test('skips words that are not quoted on their own', () => {
  const code = "const minus = 'minus sign'; // copy\n`<span>square</span>`";
  expect(iconUses(code, NAMES)).toStrictEqual([]);
});
