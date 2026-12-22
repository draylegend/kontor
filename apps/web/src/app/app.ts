import { Component } from '@angular/core';

import Login from './auth/login';
import { mailError, mails } from './rpc';

@Component({
  selector: 'k-app',
  imports: [Login],
  template: `
    <h1>Kontor</h1>
    <k-login />
    <output role="alert">{{ mailError() }}</output>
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
}
