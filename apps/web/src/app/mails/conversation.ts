import { Component, computed, input, numberAttribute } from '@angular/core';

import { mails } from '../rpc';
import { shortDate } from './short-date';

/** Opens to the right of the list; in a narrow window it takes the place of the list. */
@Component({
  selector: 'article[feature=conversation]',
  host: { class: 'grid grid-cols-1 content-start gap-3 overflow-y-auto p-4 md:border-l' },
  template: `
    @if (mail(); as mail) {
      <h2 class="text-base font-medium wrap-break-word">{{ mail.subject }}</h2>
      <p class="flex justify-between gap-3">
        <strong class="truncate">{{ mail.from }}</strong>
        <small class="text-xs/5 text-muted-foreground">{{ shortDate(mail.date) }}</small>
      </p>
    }
  `,
})
export default class Conversation {
  /** From the address of the page. */
  readonly uid = input.required({ transform: numberAttribute });

  protected readonly mail = computed(() => mails().get(this.uid()));
  protected readonly shortDate = shortDate;
}
