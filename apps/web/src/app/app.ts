import { Component, signal } from '@angular/core';
import { Alert, Card, ListItem, NavItem } from '@kontor/ui';

import Login from './auth/login';
import rpc, { keychainError, mailError, mails, signedIn } from './rpc';
import { TitleBar } from './window/title-bar';

@Component({
  selector: 'k-app',
  imports: [Alert, Card, ListItem, Login, NavItem, TitleBar],
  template: `
    <header kTitleBar class="col-span-full"></header>
    @if (signedIn()) {
      <nav
        class="flex gap-0.5 border-t bg-sidebar p-2 select-none max-md:order-last md:w-64 md:flex-col md:border-t-0 md:border-r"
      >
        <button
          rNavItem
          class="flex-1 justify-center md:flex-none md:justify-start"
          [attr.aria-current]="page() === 'mail' ? 'page' : null"
          (click)="page.set('mail')"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M7.5 5h9a4.5 4.5 0 0 1 4.5 4.5v5a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 14.5v-5A4.5 4.5 0 0 1 7.5 5zM3.8 7.3l6.3 5a3 3 0 0 0 3.8 0l6.3-5"
            />
          </svg>
          Mail
        </button>
        <button
          rNavItem
          class="flex-1 justify-center md:flex-none md:justify-start"
          [attr.aria-current]="page() === 'projects' ? 'page' : null"
          (click)="page.set('projects')"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M7 4.5h1.9a3 3 0 0 1 2.3 1.1l.7.8a3 3 0 0 0 2.3 1.1h2.3A4.5 4.5 0 0 1 21 12v3a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 15V8.5a4 4 0 0 1 4-4z"
            />
          </svg>
          Projects
        </button>
      </nav>
    }
    <div class="grid grid-cols-1 overflow-y-auto p-4 md:col-start-2">
      @if (!signedIn()) {
        <form feature="login"></form>
      } @else if (page() === 'mail') {
        <main class="mx-auto grid w-full max-w-5xl grid-cols-1 content-start gap-3">
          <h1 class="sr-only">Kontor</h1>
          <output rAlert>{{ mailError() }}</output>
          <output rAlert>{{ keychainError() }}</output>
          <ul rCard class="divide-y">
            @for (mail of mails(); track mail.uid) {
              <li rListItem [heading]="mail.from" [text]="mail.subject" [details]="mail.date"></li>
            }
          </ul>
        </main>
      } @else {
        <main class="m-auto"><h1>Projects</h1></main>
      }
    </div>
  `,
})
export default class App {
  protected readonly page = signal<'mail' | 'projects'>('mail');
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
