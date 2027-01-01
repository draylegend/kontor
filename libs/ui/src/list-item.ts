import { Component, input } from '@angular/core';

/** One line; in a narrow window the text goes below the heading. Gray once it is read. */
@Component({
  selector: 'li[rListItem]',
  host: {
    // relative: keeps the sr-only text in its row; without it the whole window scrolls.
    class:
      'relative grid grid-cols-[1fr_auto] gap-x-3 rounded-xl px-3 py-1.5 hover:bg-muted md:grid-cols-[12rem_1fr_auto]',
    '[class.text-muted-foreground]': '!unread()',
  },
  template: `
    @if (unread()) {
      <span class="sr-only">Unread</span>
    }
    <strong class="truncate" [class.font-normal]="!unread()">{{ heading() }}</strong>
    <small class="text-xs/5 text-muted-foreground md:order-last">{{ details() }}</small>
    <span class="col-span-full truncate md:col-span-1">{{ text() }}</span>
  `,
})
export class ListItem {
  readonly heading = input.required<string>();
  readonly text = input.required<string>();
  readonly details = input.required<string>();
  readonly unread = input.required<boolean>();
}
