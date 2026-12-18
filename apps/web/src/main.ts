import { provideBrowserGlobalErrorListeners } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';

import App from './app/app';

// Awaited to fail loud: a failed bootstrap shows in the browser's console
await bootstrapApplication(App, { providers: [provideBrowserGlobalErrorListeners()] });
