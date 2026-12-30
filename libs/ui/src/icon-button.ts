import { Directive } from '@angular/core';

/** Shows only an icon, drawn as lines on a 24 grid, so it needs an `aria-label`. */
@Directive({
  selector: 'button[rIconButton]',
  host: {
    class:
      'grid size-8 place-items-center rounded-2xl border border-transparent bg-clip-padding fill-none stroke-current stroke-2 transition-all [stroke-linecap:round] [stroke-linejoin:round] hover:bg-muted focus-visible:border-ring active:translate-y-px dark:hover:bg-muted/50 [&>svg]:size-4',
  },
})
export class IconButton {}
