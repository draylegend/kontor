import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { expect, test } from 'vitest';

import { Icon } from './icon.ts';
import { ICONS } from './icons.ts';

const SVG = 'http://www.w3.org/2000/svg';

// Names the icon in its template: the icon plugin bundles it here as in the app.
@Component({ imports: [Icon], template: `<svg kIcon="minus"></svg>` })
class Host {}

const render = async (): Promise<HTMLElement> => {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const root: unknown = fixture.nativeElement;
  if (!(root instanceof HTMLElement)) {
    throw new TypeError('the component did not render an element');
  }
  return root;
};

test('draws the named icon as an SVG path at once, hidden from assistive technology', async () => {
  const root = await render();
  const svg = root.querySelector('svg');
  expect(svg?.getAttribute('aria-hidden')).toBe('true');
  expect(svg?.getAttribute('viewBox')).toBe('0 0 24 24');
  // In the SVG namespace: HTML elements named `path` would not draw.
  expect(root.getElementsByTagNameNS(SVG, 'path')).toHaveLength(1);
  expect(root.querySelector('path')?.getAttribute('d')).toBe(ICONS.minus);
});
