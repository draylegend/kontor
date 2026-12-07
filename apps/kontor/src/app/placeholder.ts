// Stands in for a module until it is built.

import { Component, input } from '@angular/core';

@Component({
  selector: 'main[feature=placeholder]',
  template: `<h1 class="text-xl font-semibold">{{ title() }}</h1>`,
})
export class Placeholder {
  // From the route's `data` (withComponentInputBinding).
  readonly title = input.required<string>();
}
