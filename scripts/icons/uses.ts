// Every way to name an icon is a quoted literal (`kIcon="minus"`, `cond ? 'copy' : 'square'`,
// `{ icon: 'home' }`): `IconName` is a union of literals, so a name built from parts does not type.
// A literal that only looks like an icon name counts too: that icon is bundled for nothing (a few
// bytes), never left out.

const QUOTED = /(?<quote>['"`])(?<word>[A-Za-z]\w*)\k<quote>/gu;

/**
 * Finds the icons a module's source names.
 * @param code - The module's source.
 * @param names - The icon names to look for.
 * @returns The names found, each once, in order of first use.
 */
export const iconUses = (code: string, names: readonly string[]): string[] => {
  const found = new Set<string>();
  for (const { groups } of code.matchAll(QUOTED)) {
    const word = groups?.['word'];
    if (word !== undefined && names.includes(word)) {
      found.add(word);
    }
  }
  return [...found];
};
