// Fails on non-ASCII in tracked file names and contents (English only).
// Generated code (`*.gen.ts`) is checked by name only: its text is the generator's, rewritten on every run.

import { NON_ASCII } from './non-ascii.ts';
import { gitPaths } from './paths.ts';
import { report } from './report.ts';

// Deleted but not yet staged files have no content; binary files (NUL byte) and generated code have no text lines to check.
const readText = async (file: string): Promise<string> => {
  const blob = Bun.file(file);
  if (!(await blob.exists())) {
    return '';
  }
  const text = await blob.text();
  if (text.includes('\0') || file.endsWith('.gen.ts')) {
    return '';
  }
  return text;
};

const problemsOf = async (file: string): Promise<readonly string[]> => {
  const text = await readText(file);
  const problems: string[] = [];
  if (NON_ASCII.test(file)) {
    problems.push(`${file}: file name`);
  }
  for (const [index, line] of text.split('\n').entries()) {
    if (NON_ASCII.test(line)) {
      problems.push(`${file}:${index + 1}: ${line.trim()}`);
    }
  }
  return problems;
};

const files = await gitPaths();
const problems = await Promise.all(files.map(file => problemsOf(file)));
report('ascii: English only', problems.flat());
