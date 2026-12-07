// Fails when a tracked path separates words other than by hyphens: underscores, spaces or camelCase.
// Dots stay: they mark a file's role or format for its tool (`.spec.ts`, `vite.config.ts`, `.d.ts`).
// Sp00ky migrations are skipped, folder read from each `sp00ky.yml`: the CLI names them
// `<version>_<name>.surql` and silently ignores any other name (sp00ky apps/cli/src/migrate.rs).

import { posix } from 'node:path';

import { gitPaths } from './paths.ts';
import { report } from './report.ts';

const OTHER_SEPARATOR = /[_\s]|[a-z0-9][A-Z]/u;

const migrationFolder = async (config: string): Promise<string[]> => {
  const parsed: unknown = Bun.YAML.parse(await Bun.file(config).text());
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('schema' in parsed) ||
    typeof parsed.schema !== 'string'
  ) {
    return [];
  }
  return [`${posix.join(posix.dirname(config), parsed.schema, 'migrations')}/`];
};

const configs = await gitPaths('*sp00ky.yml');
const migrationFolders = await Promise.all(configs.map(config => migrationFolder(config)));
const skipped = migrationFolders.flat();

const files = await gitPaths();
report(
  'names: words in paths only with hyphens',
  files.filter(
    file => OTHER_SEPARATOR.test(file) && !skipped.some(folder => file.startsWith(folder)),
  ),
);
