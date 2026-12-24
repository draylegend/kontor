import { Component } from '@angular/core';

import Login from './auth/login';
import rpc, { keychainError, mailError, mails, signedIn } from './rpc';

@Component({
  selector: 'k-app',
  imports: [Login],
  template: `
    <h1>Kontor</h1>
    @if (!signedIn()) {
      <k-login />
    }
    <output role="alert">{{ mailError() }}</output>
    <output role="alert">{{ keychainError() }}</output>
    <ul>
      @for (mail of mails(); track mail.uid) {
        <li>{{ mail.from }} · {{ mail.subject }} · {{ mail.date }}</li>
      }
    </ul>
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
