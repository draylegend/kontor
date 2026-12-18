import type { OxfmtConfig } from 'oxfmt';

export default {
  singleQuote: true,
  arrowParens: 'avoid',
  htmlWhitespaceSensitivity: 'ignore',
  objectWrap: 'collapse',
  sortImports: true,
  jsdoc: {
    bracketSpacing: true,
    preferCodeFences: true,
    separateReturnsFromParam: true,
    separateTagGroups: true,
  },
} satisfies OxfmtConfig;
