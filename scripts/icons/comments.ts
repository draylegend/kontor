// For the unused icon check (unused.ts): a name only mentioned in a comment must not keep its icon.
// The icon plugin does not need it: it bundles only the icons the list keeps active. Not in uses.ts,
// which the plugin imports: the app's type check (DOM, no Bun types) covers the plugin too.

const HTML_COMMENT = /<!--[\s\S]*?-->/gu;
// No dead code elimination: it drops literals it finds unused (checked: a bare `'star';`), and
// those may still name icons.
const transpiler = new Bun.Transpiler({ deadCodeElimination: false, loader: 'ts' });

/**
 * Drops a module's comments: TypeScript ones by the transpiler (a regular expression would cut
 * `'https://...'` at `//`), then inline template ones (`<!-- -->`).
 * @param code - The module's source.
 * @returns The code without comments; types are dropped too, they name no icon.
 */
export const withoutComments = (code: string): string =>
  transpiler.transformSync(code).replaceAll(HTML_COMMENT, '');
