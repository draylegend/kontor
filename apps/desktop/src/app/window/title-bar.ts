// The window's title bar (the system one is hidden, main/index.ts): it moves the window and holds
// its buttons, placed as the system does: macOS on the left (close, minimize, maximize), Windows
// and Linux on the right (minimize, maximize, close). A double click on the bar maximizes or
// restores, as on every system; not on the buttons (a fast second click there stays a click).
// The buttons look the same on every system and fill the bar's height up to the window edge, so
// the mouse thrown into the corner of a maximized window still hits close (Fitts's law); the hover
// is drawn inset with rounded corners. Own icons on one 12 grid: same width, same stroke, round caps,
// joins and corners; an icon set draws them at different widths, and scaling evens the size but not
// the stroke.

import { Component, inject, resource } from '@angular/core';

import { WINDOW_CONTROLS } from './window-controls.ts';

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
    svg {
      fill: none;
      height: 0.75rem;
      position: relative;
      stroke: currentColor;
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-width: 1.25;
      width: 0.75rem;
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
        <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6h8" /></svg>
      </button>
      <button
        type="button"
        data-action="maximize"
        [attr.aria-label]="controls.maximized() ? 'Restore' : 'Maximize'"
        (click)="controls.toggleMaximize()"
      >
        @if (controls.maximized()) {
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <rect x="2" y="4" width="6" height="6" rx="1.25" />
            <path d="M4 4v-.5A1.5 1.5 0 0 1 5.5 2h3A1.5 1.5 0 0 1 10 3.5v3A1.5 1.5 0 0 1 8.5 8H8" />
          </svg>
        } @else {
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <rect x="2" y="2" width="8" height="8" rx="1.5" />
          </svg>
        }
      </button>
      <button type="button" data-action="close" aria-label="Close" (click)="controls.close()">
        <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 2.5l7 7m0-7l-7 7" /></svg>
      </button>
    </div>
  `,
})
export class TitleBar {
  protected readonly controls = inject(WINDOW_CONTROLS);
  // The main process's `process.platform`; the buttons sit on the right until it answers.
  protected readonly platform = resource({ loader: () => this.controls.platform() });
}
