import { Component, input } from '@angular/core';

/** One line; wraps when the list is too narrow. */
@Component({
  selector: 'li[rListItem]',
  host: { class: 'flex flex-wrap gap-x-3 py-1.5 first:pt-0 last:pb-0' },
  template: `
    <strong class="basis-48 truncate font-medium">{{ heading() }}</strong>
    <span class="grow basis-64 truncate">{{ text() }}</span>
    <small class="text-xs/5 text-muted-foreground">{{ details() }}</small>
  `,
})
export class ListItem {
  readonly heading = input.required<string>();
  readonly text = input.required<string>();
  readonly details = input.required<string>();
}
