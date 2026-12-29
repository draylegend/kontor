import { Directive } from '@angular/core';

/** An error, the only thing in colour. Hidden while it is empty. */
@Directive({
  selector: '[rAlert]',
  host: {
    role: 'alert',
    class: 'rounded-2xl border bg-card px-4 py-3 wrap-anywhere text-destructive empty:hidden',
  },
})
export class Alert {}
