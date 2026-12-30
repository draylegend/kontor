import { Component } from '@angular/core';
import { IconButton } from '@kontor/ui';

import rpc, { maximized } from '../rpc';

/** Replaces the title bar of the OS: moves the window and holds its buttons. */
@Component({
  selector: 'header[kTitleBar]',
  imports: [IconButton],
  host: { class: 'flex h-10 items-center justify-between pl-4 select-none [app-region:drag]' },
  // after: in the maximized window the buttons reach the edge of the screen, also while the pressed
  // button sits 1px lower: a click in the very corner closes the window.
  template: `
    <strong class="font-medium">Kontor</strong>
    <div
      class="flex h-full items-center gap-1 px-1 [app-region:no-drag] *:relative"
      [class]="maximized() ? '*:after:absolute *:after:bottom-6.5 *:after:size-10' : ''"
    >
      <button rIconButton aria-label="Minimize" (click)="send.minimize()">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12h15" /></svg>
      </button>
      <button
        rIconButton
        [attr.aria-label]="maximized() ? 'Restore' : 'Maximize'"
        (click)="send.toggleMaximize()"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          @if (maximized()) {
            <rect x="4" y="8.5" width="11.5" height="11.5" rx="3.5" />
            <path d="M9 4h6.5A4.5 4.5 0 0 1 20 8.5V15" />
          } @else {
            <rect x="4" y="4" width="16" height="16" rx="4.5" />
          }
        </svg>
      </button>
      <button rIconButton aria-label="Close" (click)="send.close()">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5.5 5.5l13 13M18.5 5.5l-13 13" />
        </svg>
      </button>
    </div>
  `,
})
export class TitleBar {
  protected readonly send = rpc.send;
  protected readonly maximized = maximized;
}
