// Every icon: its SVG path data on the 24 grid (one `d` holds all its shapes). Never bundled as a
// whole: the icon plugin (scripts/icons/plugin.ts) reads this file and bundles each icon with the
// modules that use its name. One entry per line: the plugin and `bun run fmt` read it line by line;
// `fmt` comments out unused icons, whose name no code uses (`// Unused: `), which also drops them
// from `IconName`.

export const ICONS = {
  // Two squares, the back one showing at the top right.
  copy: 'M6.5 8h7a2.5 2.5 0 0 1 2.5 2.5v7a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 4 17.5v-7A2.5 2.5 0 0 1 6.5 8zM8 8V7a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-1',
  cross: 'M5 5l14 14M19 5L5 19',
  minus: 'M4 12h16',
  square: 'M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z',
} as const;

export type IconName = keyof typeof ICONS;
