// Runs the rule through the oxlint CLI: oxlint's RuleTester refuses Bun ("not supported on ... other
// runtimes", oxlint/plugins-dev). All cases go in one oxlint run, one file per case.

import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, normalize } from 'node:path';

import { $ } from 'bun';

const CODE = 'local(sort-keys)';
const decorated = (keys: string): string => `@Component({ ${keys} })\nclass A {}\nexport { A };\n`;
const object = (keys: string): string => `const o = { ${keys} };\nexport { o };\n`;

// Case name to [code, expected number of sort-keys problems].
const CASES: Readonly<Record<string, readonly [string, number]>> = {
  'ascending keys': [object('a: 1, b: 2, c: 3'), 0],
  'computed key splits the object': [object('b: 1, [k]: 2, a: 3'), 0],
  'decorator with selector first': [
    decorated("selector: 'x', imports: [], styleUrl: '', template: ''"),
    0,
  ],
  'decorator with styles and templateUrl': [
    decorated("selector: 'x', imports: [], styles: '', templateUrl: ''"),
    0,
  ],
  'decorator without selector': [decorated("imports: [], template: ''"), 0],
  'decorator, imports before selector': [decorated("imports: [], selector: 'x'"), 1],
  'decorator, rest not ascending': [decorated("selector: 'x', template: '', imports: []"), 1],
  'descending keys': [object('b: 1, a: 2'), 1],
  'descending string keys': [object("'b': 1, 'a': 2"), 1],
  'selector first in a plain call': [`f({ selector: 'x', imports: [] });\n`, 1],
  'selector first outside a decorator': [object("selector: 'x', imports: []"), 1],
  'spread splits the object': [object('b: 1, ...r, a: 2'), 0],
  // Code unit order, like the built-in default: upper case before lower case.
  'upper case before lower case': [object('B: 1, a: 2'), 0],
};

interface Diagnostic {
  readonly code: string;
  readonly filename: string;
}

// Oxlint's `--format json` output; only the fields read here.
const isReport = (value: unknown): value is { readonly diagnostics: readonly Diagnostic[] } =>
  typeof value === 'object' &&
  value !== null &&
  'diagnostics' in value &&
  Array.isArray(value.diagnostics);

let dir = '';
let found: readonly Diagnostic[] = [];

// Lints the folder with only this rule on and returns its problems.
const lintWithRule = async (
  folder: string,
  flags: readonly string[] = [],
): Promise<readonly Diagnostic[]> => {
  const config = join(folder, 'oxlint.json');
  const plugin = join(import.meta.dir, 'sort-keys.ts');
  await Bun.write(
    config,
    JSON.stringify({ jsPlugins: [plugin], rules: { 'local/sort-keys': 'error' } }),
  );
  // `nothrow`: oxlint exits with 1 when it finds problems, which the invalid cases expect.
  const output: unknown = await $`bun run oxlint -c ${config} --format json ${flags} ${folder}`
    .nothrow()
    .quiet()
    .json();
  if (!isReport(output)) {
    throw new TypeError('oxlint printed no JSON report');
  }
  return output.diagnostics.filter(item => item.code === CODE);
};

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'sort-keys-'));
  const names = Object.keys(CASES);
  await Promise.all(
    names.map((name, index) => Bun.write(join(dir, `${index}.ts`), CASES[name]?.[0] ?? '')),
  );
  found = await lintWithRule(dir);
});

afterAll(() => rm(dir, { force: true, recursive: true }));

// Case name to [code, code after `oxlint --fix`].
const FIX_CASES: Readonly<Record<string, readonly [string, string]>> = {
  'comment between keys stays': [object('b: 1, /* c */ a: 2'), object('b: 1, /* c */ a: 2')],
  'decorator gets selector first': [
    decorated("imports: [], template: '', selector: 'x'"),
    decorated("selector: 'x', imports: [], template: ''"),
  ],
  'parts around a spread sorted on their own': [
    object('c: 1, b: 2, ...r, z: 3, a: 4'),
    object('b: 2, c: 1, ...r, a: 4, z: 3'),
  ],
};

test.each(Object.entries(FIX_CASES))('fix: %s', async (_name, [code, expected]) => {
  await using folder = await mkdtemp(join(tmpdir(), 'sort-keys-fix-')).then(path => ({
    [Symbol.asyncDispose]: () => rm(path, { force: true, recursive: true }),
    path,
  }));
  const file = join(folder.path, 'a.ts');
  await Bun.write(file, code);
  await lintWithRule(folder.path, ['--fix']);
  expect(await Bun.file(file).text()).toBe(expected);
});

test.each(
  Object.entries(CASES).map(
    ([name, [, expected]]: readonly [string, readonly [string, number]], index) =>
      [name, index, expected] as const,
  ),
)('%s', (_name, index, expected) => {
  const file = join(dir, `${index}.ts`);
  // `normalize`: oxlint reports Windows paths with `/`, `join` with `\`.
  expect(found.filter(item => normalize(item.filename) === file)).toHaveLength(expected);
});
