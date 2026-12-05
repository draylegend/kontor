// Wraps Up/Down around a vertical list: Down on the last item focuses the first, Up on the first
// the last. ui-sdk's Navigation Menu stops at either end and has no option to wrap ("Nothing
// wraps", its docs, Keyboard); in between, its own keys still move the focus.

import { Directive, ElementRef, inject } from '@angular/core';

// The focusable top-level items: links and panel triggers.
const ITEMS = ':scope > ul > li > :is(a, button)';

// Index of the item to focus for a key pressed on item `index` of `count`, or -1 if it does not wrap.
const wrapIndex = (key: string, index: number, count: number): number => {
  if (key === 'ArrowDown' && index === count - 1) {
    return 0;
  }
  if (key === 'ArrowUp' && index === 0) {
    return count - 1;
  }
  return -1;
};

@Directive({
  selector: '[kWrapArrows]',
  // Only plain arrows: keys with a modifier stay with the browser, as in ui-sdk.
  host: {
    '(keydown)':
      'wrap($event.key, $event.altKey || $event.ctrlKey || $event.metaKey || $event.shiftKey)',
  },
})
export class WrapArrows {
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);

  // Returns false when it moved the focus: Angular then cancels the key's default (scrolling).
  protected wrap(key: string, modified: boolean): boolean {
    const host = this.#host.nativeElement;
    const items = [...host.querySelectorAll(ITEMS)];
    const active = items.indexOf(host.ownerDocument.activeElement ?? host);
    const target = items[wrapIndex(key, active, items.length)];
    if (modified || active === -1 || !(target instanceof HTMLElement)) {
      return true;
    }
    target.focus();
    return false;
  }
}
