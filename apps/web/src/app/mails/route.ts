import type { Route } from '@angular/router';

export const mails = { path: '', loadComponent: () => import('./mails') } satisfies Route;
