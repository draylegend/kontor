import type { Route } from '@angular/router';

export const mails = {
  path: 'mail',
  loadComponent: () => import('./mails'),
  children: [{ path: ':uid', loadComponent: () => import('./conversation') }],
} satisfies Route;
