// One component draws every icon, so size, stroke and rounding are set once: outline on a 24 grid,
// round caps, joins and corners (no sharp corners anywhere). It sits on the <svg> itself (attribute
// selector: no wrapper element). Its template has no <svg> of its own, so the path needs the `svg:`
// prefix: without it Angular takes `path` for an unknown HTML element (NG8001). Size follows
// the font size (1em) and the stroke `--icon-stroke`: these styles are unlayered and win over
// Tailwind utilities, so a parent sets the two, not the icon's width or stroke.

import { Component, input } from '@angular/core';

@Component({
  selector: 'svg[kIcon]',
  // Decorative: a control with an icon only names itself (aria-label).
  host: { 'aria-hidden': 'true', viewBox: '0 0 24 24' },
  styles: `
    :host {
      fill: none;
      flex: none;
      height: 1em;
      stroke: currentColor;
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-width: var(--icon-stroke, 2);
      width: 1em;
    }
  `,
  template: `<svg:path [attr.d]="kIcon()" />`,
})
export class Icon {
  // The icon: its path data on the 24 grid (one `d` holds all its shapes), one file per icon, so a
  // bundle holds only the icons it imports.
  readonly kIcon = input.required<string>();
}
