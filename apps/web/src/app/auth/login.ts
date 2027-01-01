import { Component, type ElementRef, viewChild } from '@angular/core';
import { Alert, Button, Card, Input, Label } from '@kontor/ui';

import rpc, { keychainError, mailError, mails } from '../rpc';

type Field = ElementRef<{ readonly value: string }>;

@Component({
  selector: 'main[feature=login]',
  imports: [Alert, Button, Card, Input, Label],
  host: { class: 'grid grid-cols-1 overflow-y-auto p-4' },
  template: `
    <form
      rCard
      class="m-auto grid w-full max-w-sm grid-cols-1 gap-6"
      (submit)="$event.preventDefault(); connect()"
    >
      <header class="grid gap-1.5">
        <h1 class="text-base font-medium">Connect your mailbox</h1>
        <p class="text-muted-foreground">Sign in to Gmail with an app password</p>
      </header>
      <label rLabel>
        Email
        <input
          rInput
          #user
          type="email"
          autocomplete="username"
          placeholder="m@example.com"
          required
        />
      </label>
      <label rLabel>
        App password
        <input rInput #pass type="password" required />
      </label>
      <output rAlert>{{ mailError() }}</output>
      <output rAlert>{{ keychainError() }}</output>
      <button rButton>Connect</button>
    </form>
  `,
})
export default class Login {
  protected readonly mailError = mailError;
  protected readonly keychainError = keychainError;

  private readonly user = viewChild.required<Field>('user');
  private readonly pass = viewChild.required<Field>('pass');

  protected async connect() {
    // The list belongs to the mailbox being replaced.
    mails.set(new Map());
    mailError.set('');
    const user = this.user().nativeElement.value;
    const pass = this.pass().nativeElement.value;
    await rpc.request.connect({ user, pass }).catch((error: unknown) => {
      mailError.set(String(error));
    });
  }
}
