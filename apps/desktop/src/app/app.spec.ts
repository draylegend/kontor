import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { expect, test } from 'vitest';

import { App } from './app.ts';

test('renders the router outlet', async () => {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(App);
  await fixture.whenStable();
  const root: unknown = fixture.nativeElement;
  if (!(root instanceof HTMLElement)) {
    throw new TypeError('the component did not render an element');
  }
  expect(root.querySelector('router-outlet')).not.toBeNull();
});
