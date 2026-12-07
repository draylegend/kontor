// Checks that ui-sdk directives run in this zoneless app: a pending action marks the button busy.

import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { Button } from '@ui-sdk/angular/button';
import { expect, test } from 'vitest';

@Component({
  selector: 'k-host',
  imports: [Button],
  template: `<button uiButton (action)="$event.waitUntil(done.promise)">Save</button>`,
})
class Host {
  readonly done = Promise.withResolvers<void>();
}

const renderButton = async (): Promise<{
  readonly button: HTMLButtonElement | null;
  readonly fixture: ComponentFixture<Host>;
}> => {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const root: unknown = fixture.nativeElement;
  if (!(root instanceof HTMLElement)) {
    throw new TypeError('the component did not render an element');
  }
  return { button: root.querySelector('button'), fixture };
};

test('a button stays busy until its action settles', async () => {
  const { button, fixture } = await renderButton();
  button?.click();
  await fixture.whenStable();
  expect(button?.getAttribute('aria-busy')).toBe('true');
  fixture.componentInstance.done.resolve();
  await fixture.componentInstance.done.promise;
  await fixture.whenStable();
  expect(button?.hasAttribute('aria-busy')).toBe(false);
});
