import { Component } from '@angular/core';
import { Alert, Card, ListItem } from '@kontor/ui';

import Login from './auth/login';
import rpc, { keychainError, mailError, mails, signedIn } from './rpc';

@Component({
  selector: 'k-app',
  imports: [Alert, Card, ListItem, Login],
  template: `
    @if (signedIn()) {
      <main class="mx-auto grid w-full max-w-5xl grid-cols-1 content-start gap-3">
        <h1 class="text-base font-medium">Kontor</h1>
        <output rAlert>{{ mailError() }}</output>
        <output rAlert>{{ keychainError() }}</output>
        <ul rCard class="divide-y">
          @for (mail of mails(); track mail.uid) {
            <li rListItem [heading]="mail.from" [text]="mail.subject" [details]="mail.date"></li>
          }
        </ul>
      </main>
    } @else {
      <form feature="login"></form>
    }
  `,
})
export default class App {
  protected readonly mails = mails;
  protected readonly mailError = mailError;
  protected readonly keychainError = keychainError;
  protected readonly signedIn = signedIn;

  constructor() {
    rpc.request.resume().catch((error: unknown) => {
      mailError.set(String(error));
      signedIn.set(false);
    });
  }
}
