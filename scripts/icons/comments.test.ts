import { expect, test } from 'bun:test';

import { withoutComments } from './comments.ts';
import { iconUses } from './uses.ts';

test('names only in comments are not uses', () => {
  const code = [
    '// kIcon="minus"',
    "/** 'copy' */",
    "const url = 'https://example.com'; // 'square'",
    '`<svg kIcon="star"></svg><!-- kIcon="square" -->`;',
  ].join('\n');
  expect(iconUses(withoutComments(code), ['copy', 'minus', 'square', 'star'])).toStrictEqual([
    'star',
  ]);
});
