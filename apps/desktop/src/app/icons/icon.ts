// One component draws every icon, so size, stroke and rounding are set once: outline on a 24 grid,
// round caps, joins and corners (no sharp corners anywhere). It sits on the <svg> itself (attribute
// selector: no wrapper element). Its template has no <svg> of its own, so the path needs the `svg:`
// prefix: without it Angular takes `path` for an unknown HTML element (NG8001). The look is set by
// SVG presentation attributes, not styles: they have specificity 0, so any class on the <svg>
// (a Tailwind utility too) overrides them (developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute).

import { Component, input } from '@angular/core';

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
  // The icon: its path data on the 24 grid (one `d` holds all its shapes), one file per icon, so a
  // bundle holds only the icons it imports.
  readonly kIcon = input.required<string>();
}
