import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import Login from './auth/login';
import { Nav } from './nav/nav';
import rpc, { mailError, signedIn } from './rpc';
import { TitleBar } from './window/title-bar';

@Component({
  selector: 'k-app',
  imports: [Login, RouterOutlet, Nav, TitleBar],
  template: `
    <header kTitleBar class="col-span-full"></header>
    @if (signedIn()) {
      <nav kNav></nav>
      <router-outlet class="hidden" />
    } @else {
      <main feature="login" class="col-span-full"></main>
    }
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
