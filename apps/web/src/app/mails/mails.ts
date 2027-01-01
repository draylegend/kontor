import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Alert, ListItem } from '@kontor/ui';

import { keychainError, mailError, mails } from '../rpc';
import { shortDate } from './short-date';

@Component({
  selector: 'main[feature=mail]',
  imports: [Alert, ListItem, RouterLink, RouterLinkActive, RouterOutlet],
  // The article is the open conversation.
  host: {
    class:
      'group grid grid-cols-1 grid-rows-1 overflow-hidden md:has-[article]:grid-cols-[2fr_3fr]',
  },
  template: `
    <h1 class="sr-only">Mail</h1>
    <div
      class="grid grid-cols-1 content-start gap-3 overflow-y-scroll py-2 pl-2 max-md:group-has-[article]:hidden"
    >
      <output rAlert>{{ mailError() }}</output>
      <output rAlert>{{ keychainError() }}</output>
      <ul class="@container">
        @for (mail of mails().values(); track mail.uid) {
          <li>
            <a
              rListItem
              [routerLink]="[mail.uid]"
              routerLinkActive
              ariaCurrentWhenActive="page"
              [heading]="mail.from"
              [text]="mail.subject"
              [details]="shortDate(mail.date)"
              [unread]="mail.unread"
            ></a>
          </li>
        }
      </ul>
    </div>
    <router-outlet />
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
