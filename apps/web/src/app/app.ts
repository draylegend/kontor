import { Component, signal } from '@angular/core';
import type { Account, Mail } from '@kontor/rpc';

import rpc from './rpc';

@Component({
  selector: 'k-app',
  template: `
    <h1>Kontor</h1>
    <form
      style="display:grid;gap:.5rem"
      (submit)="
        $event.preventDefault();
        connect({ host: host.value, port: port.valueAsNumber, user: user.value, pass: pass.value })
      "
    >
      <label>
        Server
        <input #host required />
      </label>
      <label>
        Port
        <input #port type="number" value="993" required />
      </label>
      <label>
        User
        <input #user required />
      </label>
      <label>
        App password
        <input #pass type="password" required />
      </label>
      <button>Connect</button>
    </form>
    <ul>
      @for (mail of mails(); track mail.uid) {
        <li>{{ mail.from }} · {{ mail.subject }} · {{ mail.date }}</li>
      }
    </ul>
  `,
})
export default class App {
  protected readonly mails = signal<readonly Mail[]>([]);

  protected async connect(account: Account) {
    this.mails.set(await rpc.request.connect(account));
  }
}
