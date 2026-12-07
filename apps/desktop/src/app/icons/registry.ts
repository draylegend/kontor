// Filled by the icon plugin (scripts/icons/plugin.ts): a module that names an icon imports it, and
// the import registers its path here before that module's own code runs.

import type { IconName } from './icons.ts';

export const PATHS = new Map<IconName, string>();
