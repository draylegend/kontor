// One component draws every icon, so size, stroke and rounding are set once: outline on a 24 grid,
// round caps, joins and corners (no sharp corners anywhere). It sits on the <svg> itself (attribute
// selector: no wrapper element); its paths need the `svg:` prefix, as Angular creates template
// elements in the HTML namespace otherwise (angular.dev/guide/components/selectors).

import { Component, input } from '@angular/core';

// An icon's paths on the 24 grid; one file per icon, so a bundle holds only the icons it imports.
interface IconShape {
  readonly paths: readonly string[];
}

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
      stroke-width: 2;
      width: 1em;
    }
  `,
  template: `
    @for (path of kIcon().paths; track $index) {
      <svg:path [attr.d]="path" />
    }
  `,
})
class Icon {
  readonly kIcon = input.required<IconShape>();
}

export { Icon, type IconShape };
