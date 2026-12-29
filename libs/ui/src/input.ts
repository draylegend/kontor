import { Directive } from '@angular/core';

@Directive({
  selector: 'input[rInput]',
  host: {
    // pb-px: the browser sets the text of a field 1px lower than that of a button.
    // inset-ring, border-muted: it paints an autofilled field blue; a shadow and a border cover it.
    class:
      'h-8 w-full min-w-0 rounded-2xl border border-muted bg-muted px-2.5 pb-px font-normal inset-ring-32 inset-ring-muted transition-[color,box-shadow] duration-200 placeholder:text-muted-foreground focus-visible:border-ring',
  },
})
export class Input {}
