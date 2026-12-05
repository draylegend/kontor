import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'k-app',
  imports: [RouterOutlet],
  template: `<router-outlet />`,
})
export class App {}
