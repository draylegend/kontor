import type { Routes } from '@angular/router';

import { Placeholder } from './placeholder.ts';
import { SECTIONS } from './sections.ts';

const [FIRST] = SECTIONS;

export const ROUTES: Routes = [
  ...SECTIONS.map(section => ({
    component: Placeholder,
    data: { title: section.label },
    path: section.path,
    title: section.label,
  })),
  { path: '**', redirectTo: FIRST?.path ?? '' },
];
