import { Component } from '@angular/core';
import { Alert, ListItem } from '@kontor/ui';

import { keychainError, mailError, mails } from '../rpc';
import { shortDate } from './short-date';

@Component({
  selector: 'main[feature=mail]',
  imports: [Alert, ListItem],
  host: { class: 'grid grid-cols-1 content-start gap-3 overflow-y-scroll py-2 pl-2' },
  template: `
    <h1 class="sr-only">Mail</h1>
    <output rAlert>{{ mailError() }}</output>
    <output rAlert>{{ keychainError() }}</output>
    <ul>
      @for (mail of mails(); track mail.uid) {
        <li
          rListItem
          [heading]="mail.from"
          [text]="mail.subject"
          [details]="shortDate(mail.date)"
          [unread]="mail.unread"
        ></li>
      }
    </ul>
  `,
})
export default class Mail {
  protected readonly mails = mails;
  // shortcut: after midnight yesterday still shows times until the list changes; add a timer when
  // mail comes too rarely for that.
  protected readonly shortDate = shortDate;
  protected readonly mailError = mailError;
  protected readonly keychainError = keychainError;
}
