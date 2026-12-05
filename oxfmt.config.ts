// House style; trailing commas and sorted imports keep diffs small.

import type { OxfmtConfig } from 'oxfmt';

export default {
  arrowParens: 'avoid',
  endOfLine: 'lf',
  singleQuote: true,
  sortImports: true,
  trailingComma: 'all',
} satisfies OxfmtConfig;
