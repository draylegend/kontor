import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from '@ui-sdk/angular/navigation-menu';

import { SECTIONS } from './sections.ts';

@Component({
  selector: 'k-app',
  imports: [
    NavigationMenu,
    NavigationMenuItem,
    NavigationMenuLink,
    NavigationMenuList,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
  ],
  styles: `
    :host {
      display: grid;
      grid-template-columns: 14rem 1fr;
      height: 100dvh;
    }
    nav {
      border-inline-end: 1px solid color-mix(in srgb, currentColor 15%, transparent);
      padding: 0.75rem;
    }
    main {
      overflow: auto;
      padding: 1.5rem;
    }
  `,
  template: `
    <nav uiNavigationMenu aria-label="Sections" orientation="vertical">
      <ul uiNavigationMenuList>
        @for (section of sections; track section.path) {
          <li uiNavigationMenuItem>
            <a
              uiNavigationMenuLink
              [routerLink]="section.path"
              routerLinkActive
              #active="routerLinkActive"
              [current]="active.isActive"
            >
              {{ section.label }}
            </a>
          </li>
        }
      </ul>
    </nav>
    <main><router-outlet /></main>
  `,
})
export class App {
  protected readonly sections = SECTIONS;
}
