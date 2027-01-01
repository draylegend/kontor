import { provideBrowserGlobalErrorListeners } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';

import App from './app/app';
import routes from './app/routes';

// Awaited to fail loud: a failed bootstrap shows in the browser's console
await bootstrapApplication(App, {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // The bundled app is one file, views://app/index.html, so the page goes after the #.
    provideRouter(routes, withHashLocation(), withComponentInputBinding()),
  ],
});
