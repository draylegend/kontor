// Vite plugin: bundles each icon with the modules that name it, so a lazy page brings its icons in
// its own chunk (drawn at once, no async load) and unused icons are not bundled. To every module of
// `source` that names an icon of `list` it appends `import 'virtual:icon/<name>'`, a module that
// registers that icon's path in `registry` (which exports `PATHS`, a Map); imports run before the
// module's own code. It runs on the compiled module, where the names are still quoted literals.

import { readFileSync } from 'node:fs';

import { normalizePath } from 'vite';
import type { Plugin } from 'vite';

import { parseIcons } from './list.ts';
import { iconUses } from './uses.ts';

interface IconPluginOptions {
  /** The icon list: one `name: 'path',` per line (list.ts). */
  readonly list: string;
  /** The module that exports `PATHS`, the Map the icons register in. */
  readonly registry: string;
  /** The folder whose `.ts` modules may name icons. */
  readonly source: string;
}

const PREFIX = 'virtual:icon/';
// `\0`: the Rollup convention for virtual modules, so no other plugin tries to load them.
const RESOLVED = `\0${PREFIX}`;

// A path or prefix as a literal part of a regular expression.
const escape = (text: string): string => text.replaceAll(/[$()*+.?[\\\]^{|}]/gu, String.raw`\$&`);
// The end of a TypeScript module's id.
const TS_MODULE = '[.]ts$';

/**
 * Reads the active icons of a list, on every use, not once: the list changes while the dev server runs.
 * @param list - The icon list's path.
 * @returns Each icon's path data by name.
 */
const readIcons = (list: string): Map<string, string> =>
  new Map(
    parseIcons(readFileSync(list, 'utf8'))
      .filter(icon => !icon.unused)
      .map(icon => [icon.name, icon.path]),
  );

/**
 * The Vite plugin that bundles icons where they are named.
 * @param options - Where the icon list, the registry and the code live.
 * @returns The plugin.
 */
const iconPlugin = (options: IconPluginOptions): Plugin => {
  const { list, registry, source } = options;
  return {
    // Hook filters pick the modules, so a hook runs only where it has work (rolldown.rs/apis/plugin-api/hook-filters).
    load: {
      filter: { id: new RegExp(`^${escape(RESOLVED)}`, 'u') },
      handler(id) {
        // The dev server reloads the icon when its path changes.
        this.addWatchFile(list);
        const name = id.slice(RESOLVED.length);
        const path = readIcons(list).get(name);
        if (path === undefined) {
          this.error(`icon "${name}" is not in ${list}`);
        }
        return [
          `import { PATHS } from ${JSON.stringify(normalizePath(registry))};`,
          `PATHS.set(${JSON.stringify(name)}, ${JSON.stringify(path)});`,
          '',
        ].join('\n');
      },
    },
    name: 'icons',
    resolveId: {
      filter: { id: new RegExp(`^${escape(PREFIX)}`, 'u') },
      handler: id => `\0${id}`,
    },
    transform: {
      filter: { id: new RegExp(`^${escape(normalizePath(source))}/.*${TS_MODULE}`, 'u') },
      handler(code) {
        const imports = iconUses(code, [...readIcons(list).keys()]).map(
          name => `import '${PREFIX}${name}';`,
        );
        return {
          // Unchanged when the module names no icon.
          code: [code, ...imports].join('\n'),
          // Appended, so the code above does not move: `null` is Rollup's way to say the source map
          // still holds; `undefined` would drop it.
          // oxlint-disable-next-line unicorn/no-null
          map: null,
        };
      },
    },
  };
};

export { iconPlugin };
export type { IconPluginOptions };
