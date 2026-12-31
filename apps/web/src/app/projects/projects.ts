import { Component } from '@angular/core';

@Component({
  selector: 'main[feature=projects]',
  host: { class: 'grid place-content-center' },
  template: `
    <h1>Projects</h1>
  `,
})
export default class Projects {}
