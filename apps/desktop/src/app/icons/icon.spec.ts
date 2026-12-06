import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { expect, test } from 'vitest';

import { Icon } from './icon.ts';
import type { IconShape } from './icon.ts';

const SHAPE: IconShape = { paths: ['M4 12h16', 'M12 4v16'] };
const SVG = 'http://www.w3.org/2000/svg';

@Component({ imports: [Icon], template: `<svg [kIcon]="shape"></svg>` })
class Host {
  protected readonly shape = SHAPE;
}

const render = async (): Promise<HTMLElement> => {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const root: unknown = fixture.nativeElement;
  if (!(root instanceof HTMLElement)) {
    throw new TypeError('the component did not render an element');
  }
  return root;
};

test('draws the paths as SVG elements, hidden from assistive technology', async () => {
  const root = await render();
  const svg = root.querySelector('svg');
  expect(svg?.getAttribute('aria-hidden')).toBe('true');
  expect(svg?.getAttribute('viewBox')).toBe('0 0 24 24');
  // In the SVG namespace: HTML elements named `path` would not draw.
  expect(root.getElementsByTagNameNS(SVG, 'path')).toHaveLength(SHAPE.paths.length);
  expect(root.querySelector(`path[d="${SHAPE.paths[1] ?? ''}"]`)).not.toBeNull();
});
