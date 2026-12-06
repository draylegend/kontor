// The window's title bar (the system one is hidden, main/index.ts): it moves the window and holds
// its buttons, placed as the system does: macOS on the left (close, minimize, maximize), Windows
// and Linux on the right (minimize, maximize, close). A double click on the bar maximizes or
// restores, as on every system; not on the buttons (a fast second click there stays a click).
// The buttons look the same on every system and fill the bar's height up to the window edge, so
// the mouse thrown into the corner of a maximized window still hits close (Fitts's law); the hover
// is drawn inset with rounded corners. Icons at the text's cap height, their stroke as thin as the
// text's.

import { Component, inject, resource } from '@angular/core';
import { copy, cross, Icon, minus, square } from '@kontor/icons';

import { WINDOW_CONTROLS } from './window-controls.ts';

@Component({
  selector: 'k-title-bar',
  // Electrobun's drag regions (its preload): the bar moves the window, its buttons stay clickable.
  host: {
    '(dblclick)': 'controls.toggleMaximize()',
    '[attr.data-platform]': 'platform.value()',
    class:
      'electrobun-webkit-app-region-drag flex h-9 items-stretch border-b border-border select-none data-[platform=darwin]:flex-row-reverse',
  },
  imports: [Icon],
  template: `
    <span class="flex-1 self-center text-center font-semibold">Kontor</span>
    <div class="electrobun-webkit-app-region-no-drag flex" (dblclick)="$event.stopPropagation()">
      <button
        type="button"
        data-action="minimize"
        [class]="button"
        aria-label="Minimize"
        (click)="controls.minimize()"
      >
        <svg [kIcon]="icons.minus"></svg>
      </button>
      <button
        type="button"
        data-action="maximize"
        [class]="button"
        [attr.aria-label]="controls.maximized() ? 'Restore' : 'Maximize'"
        (click)="controls.toggleMaximize()"
      >
        @if (controls.maximized()) {
          <svg [kIcon]="icons.copy"></svg>
        } @else {
          <svg [kIcon]="icons.square"></svg>
        }
      </button>
      <button
        type="button"
        data-action="close"
        [class]="closeButton"
        aria-label="Close"
        (click)="controls.close()"
      >
        <svg [kIcon]="icons.cross"></svg>
      </button>
    </div>
  `,
})
export class TitleBar {
  protected readonly controls = inject(WINDOW_CONTROLS);
  // Named imports, not `import * as icons`: the whole namespace as a value keeps every icon of
  // `@kontor/icons` in the bundle (checked in the build); named, only these four.
  protected readonly icons = { copy, cross, minus, square };
  // The hover is a rounded ::before inset in the button; the icon sits above it (relative).
  // Each button gets one hover colour only: of two `hover:before:bg-*`, the one Tailwind emits later
  // wins, whatever the order in the class list.
  private readonly base =
    'relative flex w-11.5 items-center justify-center *:relative *:size-3 *:stroke-[2.5] before:absolute before:inset-x-0.5 before:inset-y-1 before:rounded-md';
  protected readonly button = `${this.base} hover:before:bg-muted`;
  // On macOS close comes first (left).
  protected readonly closeButton = `${this.base} hover:text-primary-foreground hover:before:bg-destructive in-data-[platform=darwin]:-order-1`;
  // The main process's `process.platform`; the buttons sit on the right until it answers.
  protected readonly platform = resource({ loader: () => this.controls.platform() });
}
