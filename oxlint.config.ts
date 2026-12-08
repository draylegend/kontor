import type { OxlintConfig } from 'oxlint';

export default {
  // All stable categories; not `nursery` (unstable) and not `restriction` (its rules contradict each other).
  categories: {
    correctness: 'error',
    pedantic: 'error',
    perf: 'error',
    style: 'error',
    suspicious: 'error',
  },
  // Generated code (`*.gen.ts`) is not ours to fix; it is rewritten on every run.
  ignorePatterns: ['**/*.gen.ts'],
  // Own rules (`local/...`); JS plugins are alpha, not covered by semver.
  jsPlugins: ['./scripts/lint/sort-keys.ts'],
  options: {
    denyWarnings: true,
    reportUnusedDisableDirectives: 'error',
    typeAware: true,
  },
  // Plugins for code that exists (TypeScript, promises, JSDoc); framework plugins come with their code.
  plugins: ['eslint', 'typescript', 'unicorn', 'oxc', 'import', 'promise', 'jsdoc'],
  rules: {
    // A comment line that continues the previous one goes on lowercase, as in normal prose.
    'eslint/capitalized-comments': ['error', 'always', { ignoreConsecutiveComments: true }],
    // Angular decorators are capitalized calls by design; other capitalized calls still need `new`.
    'eslint/new-cap': [
      'error',
      { capIsNewExceptionPattern: '^(Component|Directive|Injectable|Pipe|Service)$' },
    ],
    // Import-type-specifier-style wants types in their own `import type`, which this rule would
    // count as a duplicate of the value import from the same module.
    'eslint/no-duplicate-imports': ['error', { allowSeparateTypeImports: true }],
    // 0/1/-1 are not "magic" (empty checks, exit codes, last item).
    'eslint/no-magic-numbers': ['error', { ignore: [-1, 0, 1] }],
    // Conflicts with sort-vars when declarations depend on each other.
    'eslint/one-var': 'off',
    // Oxfmt sorts imports (by path); this rule sorts by name and would fight it.
    'eslint/sort-imports': 'off',
    // Replaced by local/sort-keys: the built-in allows only one order, but decorator metadata names
    // its `selector` first (reason: scripts/lint/sort-keys.ts).
    'eslint/sort-keys': 'off',
    // `export` at each declaration: a group repeats every name and hides at the declaration whether
    // it is exported; a file's exports stay one `grep '^export'` away.
    'import/exports-last': 'off',
    'import/group-exports': 'off',
    // No-named-export and prefer-default-export contradict each other; named exports keep imports consistent.
    'import/no-named-export': 'off',
    // Bun implements Node built-ins natively; browser code cannot import them anyway (an app's tsconfig has no Node types).
    'import/no-nodejs-modules': 'off',
    'import/prefer-default-export': 'off',
    // TypeScript already has the types; repeating them in JSDoc breaks DRY.
    'jsdoc/require-param-type': 'off',
    'jsdoc/require-returns-type': 'off',
    'local/sort-keys': 'error',
    // Angular classes such as a component with only a template are empty by design.
    'typescript/no-extraneous-class': ['error', { allowWithDecorator: true }],
  },
} satisfies OxlintConfig;
