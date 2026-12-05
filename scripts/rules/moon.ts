// Collects the commands of moon tasks, so `commands.ts` checks them like package.json scripts.

import { gitPaths } from './paths.ts';

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null;

const asText = (value: unknown): string => {
  if (typeof value === 'string') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.filter(item => typeof item === 'string').join(' ');
  }
  return '';
};

// A task runs `command` with `args`, or a shell `script`.
const commandsOf = (config: unknown): readonly string[] => {
  if (!isRecord(config) || !isRecord(config['tasks'])) {
    return [];
  }
  return Object.values(config['tasks'])
    .flatMap(task => {
      if (!isRecord(task)) {
        return [];
      }
      return [`${asText(task['command'])} ${asText(task['args'])}`, asText(task['script'])];
    })
    .map(cmd => cmd.trim())
    .filter(cmd => cmd !== '');
};

/**
 * Reads the commands of every task in tracked moon configs (project `moon.*` and `.moon/**`).
 * @returns One command line per task.
 * @throws {Error} When a moon config is not JSONC: only JSONC is parsed, so other formats would go unchecked.
 */
export const readMoonCommands = async (): Promise<readonly string[]> => {
  const found = [...(await gitPaths(':(glob)**/moon.*')), ...(await gitPaths(':(glob).moon/**'))];
  // Code files such as this `moon.ts` are not configs.
  const paths = found.filter(path => !path.endsWith('.ts'));
  const other = paths.find(path => !path.endsWith('.jsonc'));
  if (other !== undefined) {
    throw new Error(`${other}: moon configs must be JSONC`);
  }
  const texts = await Promise.all(paths.map(path => Bun.file(path).text()));
  return texts.flatMap(text => commandsOf(Bun.JSONC.parse(text)));
};
