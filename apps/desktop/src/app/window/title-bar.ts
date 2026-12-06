// The window's title bar (the system one is hidden, main/index.ts): it moves the window and holds
// its buttons, placed as the system does: macOS on the left (close, minimize, maximize), Windows
// and Linux on the right (minimize, maximize, close). A double click on the bar maximizes or
// restores, as on every system; not on the buttons (a fast second click there stays a click).
// The buttons look the same on every system and fill the bar's height up to the window edge, so
// the mouse thrown into the corner of a maximized window still hits close (Fitts's law); the hover
// is drawn inset with rounded corners. Icons: Tabler (MIT), outline, round caps and joins, as CSS
// masks so they take the text colour. Imported through Vite (`?url`; inlined, being small): it does
// not resolve `url()` in component styles.

import { Component, inject, resource } from '@angular/core';
import copy from '@tabler/icons/outline/copy.svg?url';
import minus from '@tabler/icons/outline/minus.svg?url';
import square from '@tabler/icons/outline/square.svg?url';
import close from '@tabler/icons/outline/x.svg?url';

import { WINDOW_CONTROLS } from './window-controls.ts';

// Tabler draws on a 24 grid at different widths (minus 14, square and copy 18, x 12): each icon is
// scaled to the minus's 14 so the buttons look the same size; the stroke scales with it.
const WIDTH = 14;
const SQUARE_WIDTH = 18;
const X_WIDTH = 12;
const icon = (url: string, width: number): { readonly mask: string; readonly scale: number } => ({
  mask: `url("${url}")`,
  scale: WIDTH / width,
});
const ICONS = {
  close: icon(close, X_WIDTH),
  copy: icon(copy, SQUARE_WIDTH),
  minus: icon(minus, WIDTH),
  square: icon(square, SQUARE_WIDTH),
} as const;

@Component({
  selector: 'k-title-bar',
  // Electrobun's drag regions (its preload): the bar moves the window, its buttons stay clickable.
  host: {
    '(dblclick)': 'controls.toggleMaximize()',
    '[attr.data-platform]': 'platform.value()',
    class: 'electrobun-webkit-app-region-drag',
  },
  styles: `
    :host {
      align-items: stretch;
      border-block-end: 1px solid var(--ui-border);
      display: flex;
      height: 2.25rem;
      user-select: none;
    }
    :host([data-platform='darwin']) {
      flex-direction: row-reverse;
    }
    span {
      align-self: center;
      flex: 1;
      font-weight: 600;
      text-align: center;
    }
    div {
      display: flex;
    }
    :host([data-platform='darwin']) [data-action='close'] {
      order: -1;
    }
    button {
      align-items: center;
      background: none;
      border: 0;
      color: inherit;
      display: flex;
      justify-content: center;
      padding: 0;
      position: relative;
      width: 2.875rem;
    }
    button::before {
      border-radius: var(--ui-radius);
      content: '';
      inset: 0.25rem 0.125rem;
      position: absolute;
    }
    button:hover::before {
      background: var(--ui-muted);
    }
    button[data-action='close']:hover::before {
      background: var(--ui-destructive);
    }
    button[data-action='close']:hover {
      color: var(--ui-primary-foreground);
    }
    i {
      background: currentColor;
      height: 1rem;
      mask: var(--icon) center / contain no-repeat;
      position: relative;
      width: 1rem;
    }
  `,
  template: `
    <span>Kontor</span>
    <div class="electrobun-webkit-app-region-no-drag" (dblclick)="$event.stopPropagation()">
      <button
        type="button"
        data-action="minimize"
        aria-label="Minimize"
        (click)="controls.minimize()"
      >
        <i
          aria-hidden="true"
          [style.--icon]="icons.minus.mask"
          [style.scale]="icons.minus.scale"
        ></i>
      </button>
      <button
        type="button"
        data-action="maximize"
        [attr.aria-label]="controls.maximized() ? 'Restore' : 'Maximize'"
        (click)="controls.toggleMaximize()"
      >
        @if (controls.maximized()) {
          <i
            aria-hidden="true"
            [style.--icon]="icons.copy.mask"
            [style.scale]="icons.copy.scale"
          ></i>
        } @else {
          <i
            aria-hidden="true"
            [style.--icon]="icons.square.mask"
            [style.scale]="icons.square.scale"
          ></i>
        }
      </button>
      <button type="button" data-action="close" aria-label="Close" (click)="controls.close()">
        <i
          aria-hidden="true"
          [style.--icon]="icons.close.mask"
          [style.scale]="icons.close.scale"
        ></i>
      </button>
    </div>
  `,
})
export class TitleBar {
  protected readonly controls = inject(WINDOW_CONTROLS);
  protected readonly icons = ICONS;
  // The main process's `process.platform`; the buttons sit on the right until it answers.
  protected readonly platform = resource({ loader: () => this.controls.platform() });
}
