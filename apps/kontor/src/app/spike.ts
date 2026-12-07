// Spike: a live list of projects and a form to add one; open in two windows to see the sync.

import { Component, signal } from '@angular/core';
import { injectDb, injectQuery } from '@spooky-sync/client-angular';

import type { schema } from './schema.gen.ts';

@Component({
  selector: 'main[feature=spike]',
  template: `
    <form (submit)="$event.preventDefault(); add()">
      <input
        aria-label="Project title"
        class="rounded-md border border-border px-2"
        [value]="title()"
        (input)="title.set($any($event.target).value)"
      />
      <button type="submit">Add</button>
    </form>
    <ul>
      @for (project of projects.data(); track project.id) {
        <li>{{ project.title }}</li>
      }
    </ul>
    @if (projects.error(); as error) {
      <p>{{ error }}</p>
    }
  `,
})
export class Spike {
  private readonly db = injectDb<typeof schema>();
  protected readonly projects = injectQuery(this.db.query('project').build());
  protected readonly title = signal('');

  protected async add(): Promise<void> {
    await this.db.create(`project:${crypto.randomUUID()}`, { title: this.title() });
    this.title.set('');
  }
}
