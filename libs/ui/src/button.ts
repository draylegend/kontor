import { Directive } from '@angular/core';

@Directive({
  selector: 'button[rButton]',
  host: {
    class:
      'h-8 rounded-2xl border border-transparent bg-primary bg-clip-padding px-3 font-medium text-primary-foreground transition-all hover:bg-primary/80 focus-visible:border-ring active:translate-y-px',
  },
})
export class Button {}
