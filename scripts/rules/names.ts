// Fails when a tracked path separates words other than by hyphens: underscores, spaces or camelCase.
// Dots stay: they mark a file's role or format for its tool (`.spec.ts`, `vite.config.ts`, `.d.ts`).

import { gitPaths } from './paths.ts';
import { report } from './report.ts';

const OTHER_SEPARATOR = /[_\s]|[a-z0-9][A-Z]/u;

const files = await gitPaths();
report(
  'names: words in paths only with hyphens',
  files.filter(file => OTHER_SEPARATOR.test(file)),
);
