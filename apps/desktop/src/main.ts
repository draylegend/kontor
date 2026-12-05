import { bootstrapApplication } from '@angular/platform-browser';

import { App } from './app/app.ts';

await bootstrapApplication(App).catch(error => {
  console.log(error);
});
