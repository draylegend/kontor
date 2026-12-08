import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { expect, test } from 'vitest';

import type { GmailState, OAuthClient } from '../../../main/gmail/types.ts';
import type { LabelAction } from '../../../shared/label-action.ts';
import { GMAIL } from './gmail.ts';
import type { Gmail } from './gmail.ts';
import { Inbox } from './inbox.ts';

const DISCONNECTED: GmailState = {
  connected: false,
  error: '',
  label: '',
  labels: [],
  threads: [],
};

const CONNECTED: GmailState = {
  connected: true,
  error: '',
  label: 'INBOX',
  labels: [
    { name: 'INBOX', system: true },
    { name: 'Clients', system: false },
  ],
  threads: [
    {
      id: 't1',
      lastMessageAt: '2026-12-08T12:00:00.000Z',
      messageCount: 2,
      sender: 'Client <client@example.com>',
      subject: 'Project kickoff',
    },
  ],
};

interface Rendered {
  readonly actions: readonly LabelAction[];
  readonly cancelled: () => number;
  readonly clients: readonly OAuthClient[];
  readonly push: (next: GmailState) => void;
  readonly root: HTMLElement;
  readonly settle: () => Promise<void>;
}

// A stand-in for the main process: answers with `initial` (or fails with it) first, records calls, pushes live
// updates; with `hang`, sign-in waits until it is cancelled.
// oxlint-disable-next-line max-lines-per-function -- one stand-in per Gmail method
const fakeGmail = (
  initial: GmailState | Readonly<Error>,
  available: boolean,
  hang: boolean,
): Gmail & Omit<Rendered, 'root' | 'settle'> => {
  const actions: LabelAction[] = [];
  const clients: OAuthClient[] = [];
  const calls = { cancel: 0 };
  // oxlint-disable-next-line unicorn/no-useless-undefined -- signal() needs an initial value
  const live = signal<GmailState | undefined>(undefined);
  const pending = Promise.withResolvers<GmailState>();
  let signedIn = Promise.resolve(CONNECTED);
  if (hang) {
    signedIn = pending.promise;
  }
  return {
    actions,
    available,
    cancel: () => {
      calls.cancel += 1;
      if (hang) {
        pending.reject(new Error('Google sign-in cancelled'));
      }
      return Promise.resolve();
    },
    cancelled: () => calls.cancel,
    changeLabel: action => {
      actions.push(action);
      return Promise.resolve(CONNECTED);
    },
    clients,
    connect: client => {
      clients.push(client);
      return signedIn;
    },
    disconnect: () => {
      live.set(DISCONNECTED);
      return Promise.resolve(DISCONNECTED);
    },
    liveState: live.asReadonly(),
    loadState: () => {
      if ('message' in initial) {
        return Promise.reject(initial);
      }
      return Promise.resolve(initial);
    },
    push: next => {
      live.set(next);
    },
  };
};

// Renders the page with a stand-in for the main process.
const render = async (
  initial: GmailState | Readonly<Error>,
  available = true,
  hang = false,
): Promise<Rendered> => {
  const gmail = fakeGmail(initial, available, hang);
  TestBed.configureTestingModule({ providers: [{ provide: GMAIL, useValue: gmail }] });
  const fixture = TestBed.createComponent(Inbox);
  await fixture.whenStable();
  const root: unknown = fixture.nativeElement;
  if (!(root instanceof HTMLElement)) {
    throw new TypeError('the component did not render an element');
  }
  return { ...gmail, root, settle: () => fixture.whenStable() };
};

// Types an OAuth client into the manual fields and submits the form.
// oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- a DOM element
const submitClient = (root: HTMLElement, id: string, secret: string): void => {
  const [idInput, secretInput] = root.querySelectorAll('input');
  if (idInput === undefined || secretInput === undefined) {
    throw new TypeError('no client inputs');
  }
  idInput.value = id;
  secretInput.value = secret;
  root.querySelector('form')?.requestSubmit();
};

test('says Gmail needs the desktop app in the web version', async () => {
  const { root } = await render(DISCONNECTED, false);
  expect(root.textContent).toContain('desktop app');
  expect(root.querySelector('form')).toBeNull();
});

test('shows live threads and lets the user disconnect once Gmail is connected', async () => {
  const { root, settle } = await render(CONNECTED);
  expect(root.textContent).toContain('Project kickoff');
  expect(root.querySelector('input[type="password"]')).toBeNull();
  root.querySelector<HTMLButtonElement>('[data-action="disconnect"]')?.click();
  await settle();
  expect(root.querySelector('input[type="password"]')).not.toBeNull();
});

test('trims manual inputs, sends them to the main process, then renders the threads', async () => {
  const { clients, root, settle } = await render(DISCONNECTED);
  const [id, secret] = root.querySelectorAll('input');
  if (id === undefined || secret === undefined) {
    throw new TypeError('no client inputs');
  }
  id.value = '  id  ';
  secret.value = ' secret\n';
  root.querySelector('form')?.requestSubmit();
  await settle();
  expect(clients).toStrictEqual([{ id: 'id', secret: 'secret' }]);
  expect(root.textContent).toContain('Project kickoff');
});

test('still renders the sign-in form and recovery buttons when the initial check fails', async () => {
  const { root } = await render(new Error('401 invalid_client'));
  expect(root.textContent).toContain('401 invalid_client');
  expect(root.querySelector('form')).not.toBeNull();
  expect(root.querySelector('[data-action="reset"]')).not.toBeNull();
});

test('lets the user cancel an in-flight browser sign-in instead of locking for 10 minutes', async () => {
  const { cancelled, root, settle } = await render(DISCONNECTED, true, true);
  submitClient(root, 'typo-id', 'secret');
  await settle();
  const cancelButton = root.querySelector<HTMLButtonElement>('[data-action="cancel"]');
  expect(cancelButton).not.toBeNull();
  cancelButton?.click();
  await settle();
  expect(cancelled()).toBe(1);
});

// oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- a DOM element
const clickLabelButton = (root: HTMLElement, text: string): void => {
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('k-labels button')];
  // oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- a DOM element
  buttons.find(({ textContent }) => textContent.trim() === text)?.click();
};

// Types a new name into the open rename form and submits it.
// oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- a DOM element
const submitRename = (root: HTMLElement, name: string): void => {
  const field = root.querySelector<HTMLInputElement>('k-labels form input');
  if (field === null) {
    throw new TypeError('no rename field');
  }
  field.value = name;
  root.querySelector('k-labels form')?.dispatchEvent(new Event('submit'));
};

test('shows a label on click and renames it in Gmail', async () => {
  const { actions, push, root, settle } = await render(CONNECTED);
  push(CONNECTED);
  await settle();
  clickLabelButton(root, 'Clients');
  clickLabelButton(root, 'Rename');
  await settle();
  submitRename(root, ' Customers ');
  await settle();
  expect(actions).toStrictEqual([
    { kind: 'select', name: 'Clients' },
    { kind: 'rename', name: 'Clients', to: 'Customers' },
  ]);
});
