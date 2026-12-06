// Re-exports only (`@kontor/icons`): Rolldown then builds just the icons a module imports (lazy
// barrel optimization, rolldown.rs/in-depth/lazy-barrel-optimization); own code here would load
// them all.

export { copy } from './copy.ts';
export { cross } from './cross.ts';
export { Icon, type IconShape } from './icon.ts';
export { minus } from './minus.ts';
export { square } from './square.ts';
