import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';
import { provideSp00ky } from '@spooky-sync/client-angular';

import { App } from './app/app.ts';
import { DB_CONFIG } from './app/db.ts';
import { ROUTES } from './app/routes.ts';

await bootstrapApplication(App, {
  providers: [
    // Hash URLs: the built app is served from `views://mainview/index.html`, which knows no other
    // paths, so a path URL would not survive a reload.
    provideRouter(ROUTES, withComponentInputBinding(), withHashLocation()),
    provideSp00ky(DB_CONFIG),
  ],
}).catch(error => {
  console.error(error);
});
