import type { Route } from '@angular/router';

export const projects: Route = { path: 'projects', loadComponent: () => import('./projects') };
