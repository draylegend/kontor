// The Gmail labels: pick the one to show, create, rename and delete them in Gmail; Gmail's own
// labels (Inbox, Sent...) can only be shown. Reads the live state and sends changes itself, with
// no inputs or outputs: vite-plugin-ngp's template type check imports a component with bindings by
// a broken `//?/C:/...` path on Windows (remove after push-based/vite-plugin-ngp#185).

import { Component, computed, inject, signal } from '@angular/core';
import { Button } from '@ui-sdk/angular/button';
import { Input } from '@ui-sdk/angular/input';

import { errorText } from '../../../shared/error-text.ts';
import type { LabelAction } from '../../../shared/label-action.ts';
import { GMAIL } from './gmail.ts';

@Component({
  selector: 'k-labels',
  host: { class: 'flex flex-col gap-3' },
  imports: [Button, Input],
  template: `
    <ul class="flex flex-col gap-1">
      @for (item of labels(); track item.name) {
        <li class="flex items-center gap-2">
          @if (editing() === item.name) {
            <form
              class="flex flex-wrap items-center gap-2"
              (submit)="
                $event.preventDefault();
                change({ kind: 'rename', name: item.name, to: to.value.trim() });
                editing.set('')
              "
            >
              <input
                #to
                uiInput
                required
                aria-label="New name"
                [value]="item.name"
                [class]="field"
              />
              <button uiButton type="submit" [class]="button" [disabled]="busy()">Save</button>
              <button uiButton type="button" [class]="button" (click)="editing.set('')">
                Cancel
              </button>
            </form>
          } @else if (deleting() === item.name) {
            <span class="text-sm">Delete {{ item.name }} in Gmail? Its emails stay.</span>
            <button
              uiButton
              type="button"
              [class]="button"
              [disabled]="busy()"
              (click)="change({ kind: 'delete', name: item.name }); deleting.set('')"
            >
              Delete
            </button>
            <button uiButton type="button" [class]="button" (click)="deleting.set('')">
              Cancel
            </button>
          } @else {
            <button
              uiButton
              type="button"
              class="rounded-md px-2 py-1 text-left hover:bg-muted aria-[current=true]:font-semibold"
              [attr.aria-current]="item.name === selected()"
              [disabled]="busy()"
              (click)="change({ kind: 'select', name: item.name })"
            >
              {{ item.name }}
            </button>
            @if (!item.system) {
              <button uiButton type="button" [class]="button" (click)="editing.set(item.name)">
                Rename
              </button>
              <button uiButton type="button" [class]="button" (click)="deleting.set(item.name)">
                Delete
              </button>
            }
          }
        </li>
      }
    </ul>
    <form
      class="flex flex-wrap items-center gap-2"
      (submit)="
        $event.preventDefault();
        change({ kind: 'create', name: name.value.trim() });
        name.value = ''
      "
    >
      <input
        #name
        uiInput
        required
        aria-label="New label"
        placeholder="New label"
        [class]="field"
      />
      <button uiButton type="submit" [class]="button" [disabled]="busy()">Create</button>
    </form>
    @if (error() !== '') {
      <p role="alert" class="text-destructive">{{ error() }}</p>
    }
  `,
})
export class Labels {
  readonly #gmail = inject(GMAIL);
  protected readonly labels = computed(() => this.#gmail.liveState()?.labels ?? []);
  protected readonly selected = computed(() => this.#gmail.liveState()?.label ?? '');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly editing = signal('');
  protected readonly deleting = signal('');
  protected readonly field = 'rounded-md border border-border bg-background px-2 py-1';
  protected readonly button =
    'rounded-md border border-border px-2 py-1 text-sm hover:bg-muted disabled:opacity-50';

  // The new state arrives as a live update too, so the answer itself is not kept.
  protected async change(action: LabelAction): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      await this.#gmail.changeLabel(action);
    } catch (error) {
      this.error.set(errorText(error));
    } finally {
      this.busy.set(false);
    }
  }
}
