// The inbox: imports the user's Google Cloud OAuth client JSON in one step (or manual fields),
// supports cancelling or disconnecting at any time, and displays threads labeled `Kontor` pushed
// live from the main process.

import { Component, computed, inject, resource, signal } from '@angular/core';
import { Button } from '@ui-sdk/angular/button';
import { Field, FieldLabel } from '@ui-sdk/angular/field';
import { Input } from '@ui-sdk/angular/input';

import type { GmailState } from '../../../main/gmail/types.ts';
import { errorText } from '../../../shared/error-text.ts';
import { clientFromJson } from '../../../shared/oauth-client.ts';
import type { OAuthClient } from '../../../shared/oauth-client.ts';
import { GMAIL } from './gmail.ts';

const EMPTY_STATE: GmailState = {
  connected: false,
  error: '',
  labelMissing: false,
  lastSyncedAt: '',
  mode: 'idle',
  threads: [],
};

@Component({
  selector: 'main[feature=inbox]',
  host: { class: 'flex flex-col gap-4 overflow-y-auto p-6' },
  imports: [Button, Field, FieldLabel, Input],
  template: `
    <div class="flex items-center justify-between gap-4">
      <h1 class="text-xl font-semibold">Inbox</h1>
      @if (state().connected) {
        <div class="flex items-center gap-2">
          <span class="text-sm opacity-75"> Live </span>
          <button
            uiButton
            type="button"
            data-action="refresh"
            class="rounded-md border border-border px-2.5 py-1 text-sm font-medium hover:bg-muted disabled:opacity-50"
            [disabled]="busy()"
            (click)="refresh()"
          >
            Refresh
          </button>
          <button
            uiButton
            type="button"
            data-action="disconnect"
            class="rounded-md border border-border px-2.5 py-1 text-sm font-medium hover:bg-muted disabled:opacity-50"
            [disabled]="busy()"
            (click)="disconnect()"
          >
            Disconnect
          </button>
        </div>
      }
    </div>

    @if (!gmail.available) {
      <p>Gmail works in the desktop app.</p>
    } @else if (initial.isLoading() && gmail.liveState() === undefined) {
      <p>Checking Gmail...</p>
    } @else if (state().connected) {
      @if (state().error !== '') {
        <p role="alert" class="text-destructive">Sync error: {{ state().error }}</p>
      }
      @if (state().labelMissing) {
        <p>
          Create a label named <strong>Kontor</strong> in Gmail and apply it to client threads; they
          will appear here automatically.
        </p>
      } @else if (state().threads.length === 0) {
        <p>No Gmail threads with the label <strong>Kontor</strong> yet.</p>
      } @else {
        <ul class="flex flex-col divide-y divide-border rounded-md border border-border">
          @for (thread of state().threads; track thread.id) {
            <li class="flex flex-col gap-1 p-3">
              <div class="flex items-baseline justify-between gap-4">
                <span class="font-medium">{{ thread.subject }}</span>
                <span class="text-xs opacity-70">{{ thread.messageCount }}</span>
              </div>
              @if (thread.sender !== '') {
                <span class="text-sm opacity-80">{{ thread.sender }}</span>
              }
              @if (thread.snippet !== '') {
                <p class="text-sm opacity-70">{{ thread.snippet }}</p>
              }
            </li>
          }
        </ul>
      }
    } @else {
      @if (initial.error(); as failure) {
        <div role="alert" class="flex flex-col gap-2 rounded-md border border-border p-3">
          <p class="text-destructive">Gmail check failed: {{ text(failure) }}</p>
          <div class="flex gap-2">
            <button
              uiButton
              type="button"
              data-action="retry"
              class="rounded-md border border-border px-2.5 py-1 text-sm font-medium hover:bg-muted"
              (click)="initial.reload()"
            >
              Retry
            </button>
            <button
              uiButton
              type="button"
              data-action="reset"
              class="rounded-md border border-border px-2.5 py-1 text-sm font-medium hover:bg-muted"
              (click)="disconnect()"
            >
              Clear stored client
            </button>
          </div>
        </div>
      }

      <div class="flex max-w-md flex-col gap-4">
        <p>
          Connect Gmail once with your own Desktop app OAuth client from Google Cloud. Credentials
          stay only in this computer's credential store.
        </p>

        <div class="flex items-center gap-2">
          <input
            #jsonFile
            type="file"
            accept=".json,application/json"
            class="hidden"
            (change)="importFile(jsonFile)"
          />
          <button
            uiButton
            type="button"
            data-action="import-json"
            class="rounded-md bg-accent px-3 py-1.5 font-medium text-primary-foreground disabled:opacity-50"
            [disabled]="busy()"
            (click)="jsonFile.click()"
          >
            Import OAuth JSON &amp; Sign in
          </button>
          @if (busy()) {
            <button
              uiButton
              type="button"
              data-action="cancel"
              class="rounded-md border border-border px-3 py-1.5 font-medium hover:bg-muted"
              (click)="cancel()"
            >
              Cancel
            </button>
          }
        </div>

        <form
          class="flex flex-col gap-3 border-t border-border pt-3"
          (submit)="
            $event.preventDefault(); connect({ id: id.value.trim(), secret: secret.value.trim() })
          "
        >
          <div uiField class="flex flex-col gap-1">
            <label uiFieldLabel class="font-medium">Client ID</label>
            <input #id uiInput required autocomplete="off" [class]="input" />
          </div>
          <div uiField class="flex flex-col gap-1">
            <label uiFieldLabel class="font-medium">Client secret</label>
            <input #secret uiInput type="password" required autocomplete="off" [class]="input" />
          </div>
          <div class="flex items-center gap-2">
            <button
              uiButton
              type="submit"
              class="rounded-md border border-border px-3 py-1.5 font-medium hover:bg-muted disabled:opacity-50"
              [disabled]="busy()"
            >
              Sign in with Google
            </button>
          </div>
        </form>

        @if (error() !== '') {
          <p role="alert" class="text-destructive">{{ error() }}</p>
        }
      </div>
    }
  `,
})
export class Inbox {
  protected readonly gmail = inject(GMAIL);
  protected readonly initial = resource({
    loader: () => this.gmail.loadState(),
  });
  // oxlint-disable-next-line unicorn/no-useless-undefined -- signal() needs an initial value
  protected readonly localState = signal<GmailState | undefined>(undefined);
  protected readonly state = computed<GmailState>(() => {
    const latest = this.gmail.liveState() ?? this.localState();
    if (latest !== undefined) {
      return latest;
    }
    // A resource in its error state throws on value(): the form must still show then.
    if (this.initial.hasValue()) {
      return this.initial.value();
    }
    return EMPTY_STATE;
  });
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly input = 'rounded-md border border-border bg-background px-2 py-1.5';
  protected readonly text = errorText;

  // oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- resets the file picker
  protected async importFile(fileInput: HTMLInputElement): Promise<void> {
    const file = fileInput.files?.[0];
    // Reset value so picking the same file again after fixing it still fires `change`.
    fileInput.value = '';
    if (file === undefined) {
      return;
    }
    try {
      await this.connect(clientFromJson(await file.text()));
    } catch (error) {
      this.error.set(errorText(error));
    }
  }

  protected async connect(client: OAuthClient): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      this.localState.set(await this.gmail.connect(client));
    } catch (error) {
      const detail = errorText(error);
      if (!detail.includes('cancelled')) {
        this.error.set(detail);
      }
    } finally {
      this.busy.set(false);
    }
  }

  protected async cancel(): Promise<void> {
    await this.gmail.cancel();
    this.busy.set(false);
  }

  protected async refresh(): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      this.localState.set(await this.gmail.refresh());
    } catch (error) {
      this.error.set(errorText(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async disconnect(): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      this.localState.set(await this.gmail.disconnect());
    } finally {
      this.busy.set(false);
    }
  }
}
