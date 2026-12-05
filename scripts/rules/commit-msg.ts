// Checks the commit message: Conventional Commits, lines up to 72 characters, English only.
// Own check instead of commitlint (three fewer dependencies): its conventional rules, stricter where noted.

import { $ } from 'bun';

import { NON_ASCII } from './non-ascii.ts';
import { report } from './report.ts';

// GitHub cuts titles after 72 characters; git log indents the body, so 72 keeps it in 80 columns.
const MAX_LINE = 72;
const TYPES = 'build|chore|ci|docs|feat|fix|perf|refactor|revert|style|test';
// `type(scope)!: subject`; scope lowercase, subject not capitalized and not ending with a period.
const HEADER = new RegExp(`^(?:${TYPES})(?:\\([a-z0-9-]+\\))?!?: [^A-Z\\s].*`, 'u');
// Merge messages Git writes itself; they name branches, not changes.
const MERGE = /^Merge (?:branch|remote-tracking branch|tag|pull request) /u;
// Messages Git writes around an existing header; that header must still be valid.
const WRAPPED = /^(?:(?:Revert|Reapply) "(?<quoted>.*)"|(?:amend|fixup|squash)! (?<prefixed>.*))$/u;
// Conventional Commits footer for a breaking change; the header must then show it with `!`.
const BREAKING_FOOTER = /^BREAKING[ -]CHANGE: /u;
// Index of the message file path in Bun.argv, which is [bun, this script, ...arguments].
// Git passes that path as the hook's only argument (e.g. `.git/COMMIT_EDITMSG`).
const PATH_ARG = 2;

const isHeader = (text: string): boolean => HEADER.test(text) && !text.endsWith('.');

// Git's comment prefix: core.commentString, else core.commentChar, else `#`.
// `auto` (Git picks a free character per commit) cannot be known here: read as `#`, like `git stripspace`.
const configValue = async (key: string): Promise<string> => {
  const value = await $`git config --get ${key}`.nothrow().text();
  return value.trim();
};
const commentPrefix = async (): Promise<string> => {
  const configured =
    (await configValue('core.commentString')) || (await configValue('core.commentChar'));
  if (configured === '' || configured === 'auto') {
    return '#';
  }
  return configured;
};
const comment = await commentPrefix();

const raw = await Bun.file(Bun.argv[PATH_ARG] ?? '').text();
// `git commit -v` adds the diff below a scissors line: `# ------------------------ >8 ---...`
// (`#` is the comment prefix, which may differ). Keep only the part above that line.
const [message = ''] = raw.split(/^\S+ -+ >8 -+$/mu);
const lines = message
  .split('\n')
  .filter(line => !line.startsWith(comment))
  .map(line => line.trimEnd());
// The file ends with a newline; the empty item after it is not a line.
if (lines.at(-1) === '') {
  lines.pop();
}
const [header = '', ...rest] = lines;
// Only a real merge (MERGE_HEAD exists) may use a Merge header; typed by hand it is rejected.
const mergeHead = await $`git rev-parse -q --verify MERGE_HEAD`.nothrow().quiet();
const merge = MERGE.test(header) && mergeHead.exitCode === 0;
const wrapped = WRAPPED.exec(header)?.groups;
const inner = wrapped?.['quoted'] ?? wrapped?.['prefixed'];

// The header to check: the wrapped one for revert/fixup messages.
const subject = inner ?? header;

const problems: string[] = [];
// Git writes merge messages itself (e.g. a blank line before its `# Conflicts:` comment).
if (!merge) {
  if (!isHeader(subject)) {
    problems.push(
      `header must be "<${TYPES}>(scope)?: subject", lowercase start, no final period: ${header}`,
    );
  }
  if (rest.length > 0 && rest[0] !== '') {
    problems.push('blank line required after the header');
  }
  if (rest.length > 0 && rest.every(line => line === '')) {
    problems.push('blank line after the header without a body');
  }
}
if (rest.some(line => BREAKING_FOOTER.test(line)) && !/^[^:]*!: /u.test(subject)) {
  problems.push('BREAKING CHANGE footer requires `!` in the header, e.g. "feat(api)!: ..."');
}
for (const [index, line] of lines.entries()) {
  // A Git-made header wraps another header or names branches, so only it may be longer.
  const gitMadeHeader = index === 0 && (merge || inner !== undefined);
  if (!gitMadeHeader && line.length > MAX_LINE) {
    problems.push(`line ${index + 1}: longer than ${MAX_LINE} characters`);
  }
  if (NON_ASCII.test(line)) {
    problems.push(`line ${index + 1}: English only: ${line}`);
  }
}

report('commit-msg', problems);
