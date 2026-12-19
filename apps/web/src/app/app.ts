import { Component, signal } from '@angular/core';

import rpc from './rpc';

@Component({
  selector: 'k-app',
  template: `
    <h1>Kontor</h1>
    <button type="button" (click)="ping()">Ping</button>
    <output>{{ answer() }}</output>
  `,
})
export default class App {
  protected readonly answer = signal('');

  protected async ping() {
    this.answer.set(await rpc.request.ping());
  }
}
