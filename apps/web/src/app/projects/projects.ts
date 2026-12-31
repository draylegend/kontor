import { Component } from '@angular/core';

@Component({
  selector: 'main[feature=projects]',
  host: { class: 'm-auto' },
  template: `
    <h1>Projects</h1>
  `,
})
export default class Projects {}
