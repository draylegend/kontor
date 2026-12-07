// One component draws every icon, so size, stroke and rounding are set once: outline on a 24 grid,
// round caps, joins and corners (no sharp corners anywhere). It sits on the <svg> itself (attribute
// selector: no wrapper element). Its template has no <svg> of its own, so the path needs the `svg:`
// prefix: without it Angular takes `path` for an unknown HTML element (NG8001). The look is set by
// SVG presentation attributes, not styles: they have specificity 0, so any class on the <svg>
// (a Tailwind utility too) overrides them (developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute).

import { Component, input } from '@angular/core';

import type { IconName } from './icons.ts';
import { PATHS } from './registry.ts';

// The path from `PATHS`, where the module that names the icon registered it before this renders
// (how: registry.ts), so drawn at once (no async load). Missing only when the name
// never appears as a quoted literal in the app's code, e.g. read from data: fail loudly.
const pathOf = (name: IconName): string => {
  const path = PATHS.get(name);
  if (path === undefined) {
    throw new Error(`icon "${name}" is not bundled: name it as a quoted literal in the code`);
  }
  return path;
};

@Component({
  selector: 'svg[kIcon]',
  // Decorative: a control with an icon only names itself (aria-label).
  host: {
    'aria-hidden': 'true',
    class: 'shrink-0',
    fill: 'none',
    height: '1em',
    stroke: 'currentColor',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'stroke-width': '2',
    viewBox: '0 0 24 24',
    width: '1em',
  },
  template: `<svg:path [attr.d]="kIcon()" />`,
})
export class Icon {
  // The icon by name (`kIcon="minus"`), read as its path: a misspelled name fails the template
  // type check (the transform's parameter type).
  readonly kIcon = input.required({ transform: pathOf });
}
