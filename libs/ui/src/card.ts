import { Directive } from '@angular/core';

/** Hidden while it is empty. */
@Directive({
  selector: '[rCard]',
  host: {
    class:
      'rounded-3xl bg-card p-5 shadow-sm ring-1 ring-foreground/5 empty:hidden dark:ring-foreground/10',
  },
})
export class Card {}
