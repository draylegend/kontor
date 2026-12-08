// The window's title bar (the system one is hidden, main/index.ts): it moves the window and, on
// Windows and Linux, holds its buttons on the right (minimize, maximize, close). On macOS,
// `titleBarStyle: 'hiddenInset'` already draws the system traffic lights on the left, so no custom
// buttons are drawn on top of them. A double click on the bar maximizes or restores, as on every
// system; not on the buttons (a fast second click there stays a click). The buttons fill the bar's
// height up to the window edge, so the mouse thrown into the corner of a maximized window still hits
// close (Fitts's law); the hover is drawn inset with rounded corners. Icons at the text's cap height,
// their stroke as thin as the text's.

import { Component, computed, inject, resource } from '@angular/core';
import { Icon } from '@kontor/icons';

import { WINDOW_CONTROLS } from './window-controls.ts';

@Component({
  selector: 'k-title-bar',
  // Electrobun's drag regions (its preload): the bar moves the window, its buttons stay clickable.
  // Left padding on macOS clears the native `hiddenInset` traffic lights.
  host: {
    '(dblclick)': 'controls.toggleMaximize()',
    '[attr.data-platform]': 'platform.value()',
    class:
      'electrobun-webkit-app-region-drag flex h-9 items-stretch border-b border-border select-none data-[platform=darwin]:pl-20',
  },
  imports: [Icon],
  template: `
    <span class="flex-1 self-center text-center font-semibold">Kontor</span>
    <!-- Web has no window of its own; macOS already has native inset traffic lights. -->
    @if (showButtons()) {
      <div class="electrobun-webkit-app-region-no-drag flex" (dblclick)="$event.stopPropagation()">
        <button
          type="button"
          data-action="minimize"
          [class]="button"
          aria-label="Minimize"
          (click)="controls.minimize()"
        >
          <svg kIcon="minus"></svg>
        </button>
        <button
          type="button"
          data-action="maximize"
          [class]="button"
          [attr.aria-label]="controls.maximized() ? 'Restore' : 'Maximize'"
          (click)="controls.toggleMaximize()"
        >
          @if (controls.maximized()) {
            <svg kIcon="copy"></svg>
          } @else {
            <svg kIcon="square"></svg>
          }
        </button>
        <button
          type="button"
          data-action="close"
          [class]="closeButton"
          aria-label="Close"
          (click)="controls.close()"
        >
          <svg kIcon="cross"></svg>
        </button>
      </div>
    }
  `,
})
export class TitleBar {
  protected readonly controls = inject(WINDOW_CONTROLS);
  // The hover is a rounded ::before inset in the button; the icon sits above it (relative).
  // Each button gets one hover colour only: of two `hover:before:bg-*`, the one Tailwind emits later
  // wins, whatever the order in the class list.
  private readonly base =
    'relative flex w-11.5 items-center justify-center *:relative *:size-3 *:stroke-[2.5] before:absolute before:inset-x-0.5 before:inset-y-1 before:rounded-md';
  protected readonly button = `${this.base} hover:before:bg-muted`;
  protected readonly closeButton = `${this.base} hover:text-primary-foreground hover:before:bg-destructive`;
  protected readonly platform = resource({ loader: () => this.controls.platform() });
  // Waits for `platform` so macOS never flashes right-hand buttons before its platform arrives.
  protected readonly showButtons = computed(() => {
    const os = this.platform.value();
    return this.controls.desktop && os !== undefined && os !== '' && os !== 'darwin';
  });
}
