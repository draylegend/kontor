import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { expect, test } from 'vitest';

import { TitleBar } from './title-bar.ts';
import { WINDOW_CONTROLS } from './window-controls.ts';
import type { WindowControls } from './window-controls.ts';

interface Rendered {
  readonly calls: readonly string[];
  readonly root: HTMLElement;
}

// Renders the bar with a stand-in for the main process that records the requests.
const render = async (platform: string, maximized = false, desktop = true): Promise<Rendered> => {
  const calls: string[] = [];
  const record = (name: string): Promise<number> => Promise.resolve(calls.push(name));
  const controls: WindowControls = {
    close: () => record('close'),
    desktop,
    maximized: signal(maximized),
    minimize: () => record('minimize'),
    platform: () => Promise.resolve(platform),
    toggleMaximize: () => record('toggleMaximize'),
  };
  TestBed.configureTestingModule({ providers: [{ provide: WINDOW_CONTROLS, useValue: controls }] });
  const fixture = TestBed.createComponent(TitleBar);
  await fixture.whenStable();
  const root: unknown = fixture.nativeElement;
  if (!(root instanceof HTMLElement)) {
    throw new TypeError('the component did not render an element');
  }
  return { calls, root };
};

test('moves the window by the bar, not by its buttons', async () => {
  const { root } = await render('linux');
  expect(root.classList).toContain('electrobun-webkit-app-region-drag');
  expect(root.querySelector('div')?.classList).toContain('electrobun-webkit-app-region-no-drag');
});

test('leaves window buttons to the native inset traffic lights on macOS', async () => {
  const { root } = await render('darwin');
  expect(root.dataset['platform']).toBe('darwin');
  expect(root.querySelectorAll('button')).toHaveLength(0);
});

test('shows no window buttons in the web version', async () => {
  const { root } = await render('', false, false);
  expect(root.querySelectorAll('button')).toHaveLength(0);
});

test('sends each button as a request', async () => {
  const { calls, root } = await render('win32');
  for (const button of root.querySelectorAll('button')) {
    button.click();
  }
  expect(calls).toStrictEqual(['minimize', 'toggleMaximize', 'close']);
});

test('maximizes or restores on a double click on the bar, not on its buttons', async () => {
  const { calls, root } = await render('linux');
  root.querySelector('button')?.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  root.querySelector('span')?.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  expect(calls).toStrictEqual(['toggleMaximize']);
});

test('turns maximize into restore while the window is maximized', async () => {
  const { root } = await render('linux', true);
  expect(root.querySelector('[data-action="maximize"]')?.getAttribute('aria-label')).toBe(
    'Restore',
  );
});

// Two hover backgrounds on one button: the one Tailwind emits later wins, not the one listed last.
test('gives each button one hover background', async () => {
  const { root } = await render('linux');
  const actions = ['minimize', 'maximize', 'close'];
  const hovers = actions.map(
    action =>
      root
        .querySelector(`[data-action="${action}"]`)
        ?.className.match(/hover:before:bg-\S+/gu)
        ?.join(' ') ?? '',
  );
  expect(hovers).toStrictEqual([
    'hover:before:bg-muted',
    'hover:before:bg-muted',
    'hover:before:bg-destructive',
  ]);
});
