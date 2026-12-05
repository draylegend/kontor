import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from '@ui-sdk/angular/navigation-menu';

import { SECTIONS } from './sections.ts';
import { WrapArrows } from './wrap-arrows.ts';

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
    WrapArrows,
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
    /* The outlet is an empty marker; the page (its <main>) comes after it as the second column. */
    router-outlet {
      display: none;
    }
  `,
  template: `
    <nav uiNavigationMenu aria-label="Sections" orientation="vertical" kWrapArrows>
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
    <router-outlet />
  `,
})
export class App {
  protected readonly sections = SECTIONS;
}
