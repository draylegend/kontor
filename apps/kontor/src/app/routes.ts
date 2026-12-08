import type { Type } from '@angular/core';
import type { Routes } from '@angular/router';

import { SECTIONS } from './sections.ts';

const [FIRST] = SECTIONS;

type Load = () => Promise<Type<unknown>>;

const loadPlaceholder: Load = async () => {
  const { Placeholder } = await import('./placeholder.ts');
  return Placeholder;
};

// Sections that have a page of their own; the rest show the placeholder.
const PAGES: Readonly<Partial<Record<string, Load>>> = {
  inbox: async () => {
    const { Inbox } = await import('./inbox/inbox.ts');
    return Inbox;
  },
};

export const ROUTES: Routes = [
  ...SECTIONS.map(section => ({
    // Lazy: a page and the icons it names load when it opens; shared code loads once.
    data: { title: section.label },
    loadComponent: PAGES[section.path] ?? loadPlaceholder,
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
