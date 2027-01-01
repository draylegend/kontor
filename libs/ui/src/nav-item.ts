import { Directive } from '@angular/core';

/** An icon, drawn as lines on a 24 grid, and a name; `aria-current` marks the open page. */
@Directive({
  selector: 'a[rNavItem]',
  host: {
    class:
      'flex h-8 items-center gap-2.5 rounded-xl fill-none stroke-current stroke-[1.8] pr-3 pl-2.5 whitespace-nowrap [stroke-linecap:round] [stroke-linejoin:round] hover:bg-muted active:bg-muted aria-[current=page]:bg-muted aria-[current=page]:font-medium [&>svg]:size-5',
  },
})
export class NavItem {}
