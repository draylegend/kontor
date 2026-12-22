import { Component } from '@angular/core';
import type { Account } from '@kontor/rpc';

import rpc, { mailError, mails } from '../rpc';

@Component({
  selector: 'k-login',
  template: `
    <form
      style="display:grid;gap:.5rem"
      (submit)="$event.preventDefault(); connect({ user: user.value, pass: pass.value })"
    >
      <label>
        Email
        <input #user type="email" autocomplete="username" required />
      </label>
      <label>
        App password
        <input #pass type="password" required />
      </label>
      <button>Connect</button>
    </form>
  `,
})
export default class Login {
  protected async connect(account: Account) {
    // The list belongs to the mailbox being replaced.
    mails.set([]);
    mailError.set('');
    await rpc.request.connect(account).catch((error: unknown) => {
      mailError.set(String(error));
    });
  }
}
