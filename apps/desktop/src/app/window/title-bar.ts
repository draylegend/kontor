// The window's title bar (the system one is hidden, main/index.ts): it moves the window and holds
// its buttons, placed as the system does: macOS on the left (close, minimize, maximize), Windows
// and Linux on the right (minimize, maximize, close). A double click on the bar maximizes or
// restores, as on every system; not on the buttons (a fast second click there stays a click).
// The buttons look the same on every system and fill the bar's height up to the window edge, so
// the mouse thrown into the corner of a maximized window still hits close (Fitts's law).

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
      width: 2.875rem;
    }
    button:hover {
      background: var(--ui-muted);
    }
    button[data-action='close']:hover {
      background: var(--ui-destructive);
      color: var(--ui-primary-foreground);
    }
    svg {
      fill: none;
      height: 0.625rem;
      stroke: currentColor;
      width: 0.625rem;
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
        <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M0 5.5h10" /></svg>
      </button>
      <button
        type="button"
        data-action="maximize"
        [attr.aria-label]="controls.maximized() ? 'Restore' : 'Maximize'"
        (click)="controls.toggleMaximize()"
      >
        @if (controls.maximized()) {
          <svg viewBox="0 0 10 10" aria-hidden="true">
            <path d="M2.5 2.5V.5h7v7h-2M.5 2.5h7v7h-7z" />
          </svg>
        } @else {
          <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M.5.5h9v9h-9z" /></svg>
        }
      </button>
      <button type="button" data-action="close" aria-label="Close" (click)="controls.close()">
        <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M0 0l10 10M10 0L0 10" /></svg>
      </button>
    </div>
  `,
})
export class TitleBar {
  protected readonly controls = inject(WINDOW_CONTROLS);
  // The main process's `process.platform`; the buttons sit on the right until it answers.
  protected readonly platform = resource({ loader: () => this.controls.platform() });
}
