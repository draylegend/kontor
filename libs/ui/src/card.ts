import { Directive } from '@angular/core';

@Directive({
  selector: '[rCard]',
  host: {
    class: 'rounded-3xl bg-card p-5 shadow-sm ring-1 ring-foreground/5 dark:ring-foreground/10',
  },
})
export class Card {}
