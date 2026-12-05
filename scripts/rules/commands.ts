// Fails if a package.json script, moon task or Bun shell call runs anything but bun (not `bun x`), git or a dependency bin.
// Reason: AGENTS.md, Security. Allowed bins come from package.json, no lists.

import { readMoonCommands } from './moon.ts';
import { readPackages } from './package.ts';
import { gitPaths } from './paths.ts';
import { report } from './report.ts';

const { bins, packages } = await readPackages();

// Quoted text (e.g. code in `bun -e "..."`) is not a command; drop it, then split.
// Split also on `&`, newlines, `(` and backticks (\u0060), so commands run in the background,
// on a next line, in subshells or in command substitution are checked too.
const splitCommands = (line: string): readonly string[] =>
  line
    .replaceAll(/"[^"]*"|'[^']*'/gu, '""')
    .split(/&&|\|\||[;|&\n(\u0060]/u)
    .map(cmd => cmd.trim())
    .filter(cmd => cmd !== '');

// `VAR=value` prefixes set env, they are not the command.
const isAllowed = (cmd: string): boolean => {
  const [head = '', ...args] = cmd.split(/\s+/u).filter(word => !/^\w+=/u.test(word));
  if (head === 'bun') {
    // `x` anywhere: flags (with values) may precede it, e.g. `bun --cwd dir x foo`.
    return !args.includes('x');
  }
  return head === 'git' || bins.has(head);
};

const tsFiles = await gitPaths('*.ts');
const tsTexts = await Promise.all(tsFiles.map(file => Bun.file(file).text()));
const scriptCmds = packages.flatMap(pkg => Object.values(pkg.scripts ?? {}));
// Finds Bun shell calls (a dollar sign right before a backtick string, as in hooks.ts) in every
// .ts file and takes the command between the backticks. The backtick is written as \u0060:
// a literal one here would itself look like a shell call, since this file is scanned too.
const SHELL_CALL = /\$\u0060(?<command>[^\u0060]*)\u0060/gu;
const shellCmds: string[] = [];
for (const text of tsTexts) {
  for (const match of text.matchAll(SHELL_CALL)) {
    shellCmds.push(match.groups?.['command'] ?? '');
  }
}
const moonCmds = await readMoonCommands();
const problems = [...scriptCmds, ...moonCmds, ...shellCmds]
  .flatMap(line => splitCommands(line))
  .filter(cmd => !isAllowed(cmd));
report('commands: only bun, git and dependency bins may run', problems);
