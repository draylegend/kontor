import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { expect, test } from 'vitest';

import { App } from './app.ts';
import { ROUTES } from './routes.ts';
import { SECTIONS } from './sections.ts';
import { WINDOW_CONTROLS } from './window/window-controls.ts';

const render = async (url: string): Promise<HTMLElement> => {
  TestBed.configureTestingModule({
    providers: [
      provideRouter(ROUTES, withComponentInputBinding()),
      // Not inside Electrobun: the title bar gets a stand-in (window-controls.ts).
      {
        provide: WINDOW_CONTROLS,
        useValue: {
          close: () => Promise.resolve(),
          desktop: true,
          maximized: signal(false),
          minimize: () => Promise.resolve(),
          platform: () => Promise.resolve('linux'),
          toggleMaximize: () => Promise.resolve(),
        },
      },
    ],
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  const fixture = TestBed.createComponent(App);
  await fixture.whenStable();
  const root: unknown = fixture.nativeElement;
  if (!(root instanceof HTMLElement)) {
    throw new TypeError('the component did not render an element');
  }
  return root;
};

test('lists a link per section', async () => {
  const root = await render('/leads');
  const links: string[] = [];
  for (const link of root.querySelectorAll('nav a')) {
    links.push(link.textContent.trim());
  }
  expect(links).toStrictEqual(SECTIONS.map(section => section.label));
});

test('marks the open section as current', async () => {
  const root = await render('/tasks');
  expect(root.querySelector('a[aria-current="page"]')?.textContent.trim()).toBe('Tasks');
});

test('opens the first section for an unknown path', async () => {
  const root = await render('/nowhere');
  expect(root.querySelector('a[aria-current="page"]')?.textContent.trim()).toBe('Leads');
});

test('renders the page as the main landmark', async () => {
  const root = await render('/leads');
  expect(root.querySelector('main[feature]')?.textContent.trim()).toBe('Leads');
});
