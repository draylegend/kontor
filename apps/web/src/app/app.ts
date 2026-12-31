import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NavItem } from '@kontor/ui';

import Login from './auth/login';
import rpc, { mailError, signedIn } from './rpc';
import { TitleBar } from './window/title-bar';

@Component({
  selector: 'k-app',
  imports: [Login, NavItem, RouterLink, RouterLinkActive, RouterOutlet, TitleBar],
  template: `
    <header kTitleBar class="col-span-full"></header>
    @if (signedIn()) {
      <nav
        class="flex gap-0.5 border-t bg-sidebar p-2 select-none max-md:order-last md:w-64 md:flex-col md:border-t-0 md:border-r"
      >
        <a
          rNavItem
          routerLink="/mail"
          routerLinkActive
          ariaCurrentWhenActive="page"
          class="flex-1 justify-center md:flex-none md:justify-start"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M7.5 5h9a4.5 4.5 0 0 1 4.5 4.5v5a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 14.5v-5A4.5 4.5 0 0 1 7.5 5zM3.8 7.3l6.3 5a3 3 0 0 0 3.8 0l6.3-5"
            />
          </svg>
          Mail
        </a>
        <a
          rNavItem
          routerLink="/projects"
          routerLinkActive
          ariaCurrentWhenActive="page"
          class="flex-1 justify-center md:flex-none md:justify-start"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M7 4.5h1.9a3 3 0 0 1 2.3 1.1l.7.8a3 3 0 0 0 2.3 1.1h2.3A4.5 4.5 0 0 1 21 12v3a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 15V8.5a4 4 0 0 1 4-4z"
            />
          </svg>
          Projects
        </a>
      </nav>
    }
    <div class="grid grid-cols-1 overflow-y-auto p-4 md:col-start-2">
      @if (signedIn()) {
        <router-outlet class="hidden" />
      } @else {
        <form feature="login"></form>
      }
    </div>
  `,
})
export default class App {
  protected readonly signedIn = signedIn;

  constructor() {
    rpc.request.resume().catch((error: unknown) => {
      mailError.set(String(error));
      signedIn.set(false);
    });
  }
}
