// Reads and edits an icon list line by line: one `name: 'path',` per line (the path data),
// commented out as `// Unused: name: 'path',`.

// The line's prefix by whether the code names the icon.
const MARKS = { false: '// Unused: ', true: '' } as const;
const ENTRY = /^(?<indent>\s*)(?<mark>\/\/ Unused: )?(?<name>[A-Za-z]\w*): '(?<path>[^']*)',$/u;

interface IconEntry {
  readonly name: string;
  readonly path: string;
  readonly unused: boolean;
}

/**
 * Lists the icons of the icon list, the commented-out ones too.
 * @param text - The icon list's source.
 * @returns One entry per icon, in file order.
 */
const parseIcons = (text: string): IconEntry[] => {
  const icons: IconEntry[] = [];
  for (const line of text.split('\n')) {
    const groups = ENTRY.exec(line)?.groups;
    if (groups?.['name'] !== undefined && groups['path'] !== undefined) {
      icons.push({
        name: groups['name'],
        path: groups['path'],
        unused: groups['mark'] !== undefined,
      });
    }
  }
  return icons;
};

/**
 * Comments one line of the list out or back in.
 * @param line - A line of the icon list.
 * @param named - The names found in the app's code.
 * @returns The line, changed when it is an icon whose mark does not match the code.
 */
const markLine = (line: string, named: readonly string[]): string => {
  const groups = ENTRY.exec(line)?.groups;
  if (groups?.['name'] === undefined) {
    return line;
  }
  const indent = groups['indent'] ?? '';
  const entry = line.slice(indent.length + (groups['mark']?.length ?? 0));
  return indent + MARKS[`${named.includes(groups['name'])}`] + entry;
};

/**
 * Comments out the unused icons (no code uses their name) and back in the used ones.
 * @param text - The icon list's source.
 * @param named - The names found in the app's code.
 * @returns The new source; the same text when nothing changes.
 */
const markUnused = (text: string, named: readonly string[]): string =>
  text
    .split('\n')
    .map(line => markLine(line, named))
    .join('\n');

export { markUnused, parseIcons };
export type { IconEntry };
