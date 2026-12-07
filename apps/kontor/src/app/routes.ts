import type { Routes } from '@angular/router';

import { SECTIONS } from './sections.ts';

const [FIRST] = SECTIONS;

export const ROUTES: Routes = [
  ...SECTIONS.map(section => ({
    // Lazy: a page and the icons it names load when it opens; shared code loads once.
    data: { title: section.label },
    loadComponent: async () => {
      const { Placeholder } = await import('./placeholder.ts');
      return Placeholder;
    },
    path: section.path,
    title: section.label,
  })),
  {
    loadComponent: async () => {
      const { Spike } = await import('./spike.ts');
      return Spike;
    },
    path: 'spike',
  },
  { path: '**', redirectTo: FIRST?.path ?? '' },
];
