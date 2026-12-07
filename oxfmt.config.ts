// House style; trailing commas and sorted imports keep diffs small.

import type { OxfmtConfig } from 'oxfmt';

export default {
  arrowParens: 'avoid',
  endOfLine: 'lf',
  // Generated code (`*.gen.ts`) keeps its generator's style; it is rewritten on every run.
  ignorePatterns: ['**/*.gen.ts'],
  singleQuote: true,
  sortImports: true,
  trailingComma: 'all',
} satisfies OxfmtConfig;
