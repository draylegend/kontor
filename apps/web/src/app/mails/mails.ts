import { Component } from '@angular/core';
import { Alert, Card, ListItem } from '@kontor/ui';

import { keychainError, mailError, mails } from '../rpc';

@Component({
  selector: 'main[feature=mail]',
  imports: [Alert, Card, ListItem],
  host: { class: 'grid grid-cols-1 content-start gap-3 overflow-y-auto p-4' },
  template: `
    <h1 class="sr-only">Mail</h1>
    <output rAlert>{{ mailError() }}</output>
    <output rAlert>{{ keychainError() }}</output>
    <ul rCard class="divide-y">
      @for (mail of mails(); track mail.uid) {
        <li rListItem [heading]="mail.from" [text]="mail.subject" [details]="mail.date"></li>
      }
    </ul>
  `,
})
export default class Mail {
  protected readonly mails = mails;
  protected readonly mailError = mailError;
  protected readonly keychainError = keychainError;
}
