import type { OxlintConfig } from 'oxlint';

const spawn = 'Start processes only with Bun Shell ($ from bun).';

export default {
  plugins: ['typescript', 'unicorn', 'oxc', 'promise', 'import'],
  categories: { correctness: 'error', pedantic: 'error', perf: 'error', suspicious: 'error' },
  rules: {
    'import/no-cycle': 'error',
    'no-console': 'error',
    'no-eval': 'error',
    'no-new-func': 'error',
    'no-proto': 'error',
    'no-script-url': 'error',
    'no-sequences': 'error',
    'no-var': 'error',
    'no-restricted-properties': [
      'error',
      { object: 'Bun', property: 'spawn', message: spawn },
      { object: 'Bun', property: 'spawnSync', message: spawn },
    ],
    'no-restricted-imports': [
      'error',
      {
        paths: [
          { name: 'child_process', message: spawn },
          { name: 'node:child_process', message: spawn },
          { name: 'vm', message: 'No dynamic code execution.' },
          { name: 'node:vm', message: 'No dynamic code execution.' },
        ],
      },
    ],
    'typescript/no-empty-object-type': 'error',
    'typescript/no-explicit-any': 'error',
    'typescript/no-namespace': 'error',
    'typescript/no-non-null-assertion': 'error',
    'typescript/no-require-imports': 'error',
    'typescript/no-var-requires': 'error',
  },
} satisfies OxlintConfig;
