// The window's title bar (the system one is hidden, main/index.ts): it moves the window and holds
// its buttons, placed as the system does: macOS on the left (close, minimize, maximize), Windows
// and Linux on the right (minimize, maximize, close). A double click on the bar maximizes or
// restores, as on every system; not on the buttons (a fast second click there stays a click).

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
      align-items: center;
      border-block-end: 1px solid var(--ui-border);
      display: flex;
      gap: 0.5rem;
      height: 2.25rem;
      padding-inline: 0.5rem;
      user-select: none;
    }
    :host([data-platform='darwin']) {
      flex-direction: row-reverse;
    }
    span {
      flex: 1;
      font-weight: 600;
      text-align: center;
    }
    div {
      display: flex;
      gap: 0.25rem;
    }
    :host([data-platform='darwin']) [data-action='close'] {
      order: -1;
    }
    button {
      background: none;
      border: 0;
      border-radius: var(--ui-radius);
      color: inherit;
      height: 1.75rem;
      width: 2.25rem;
    }
    button:hover {
      background: var(--ui-muted);
    }
    button[data-action='close']:hover {
      background: var(--ui-destructive);
      color: var(--ui-primary-foreground);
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
        &#8211;
      </button>
      <button
        type="button"
        data-action="maximize"
        aria-label="Maximize"
        (click)="controls.toggleMaximize()"
      >
        &#9633;
      </button>
      <button type="button" data-action="close" aria-label="Close" (click)="controls.close()">
        &#10005;
      </button>
    </div>
  `,
})
export class TitleBar {
  protected readonly controls = inject(WINDOW_CONTROLS);
  // The main process's `process.platform`; the buttons sit on the right until it answers.
  protected readonly platform = resource({ loader: () => this.controls.platform() });
}
