import type { Routes } from '@angular/router';

import { mails } from './mails/route';
import { projects } from './projects/route';

export default [mails, projects, { path: '**', redirectTo: mails.path }] satisfies Routes;
