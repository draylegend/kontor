import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from '@ui-sdk/angular/navigation-menu';

import { SECTIONS } from './sections.ts';
import { TitleBar } from './window/title-bar.ts';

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
    TitleBar,
  ],
  styles: `
    :host {
      display: grid;
      grid-template-columns: 14rem 1fr;
      grid-template-rows: auto 1fr;
      height: 100dvh;
    }
    k-title-bar {
      grid-column: 1 / -1;
    }
    nav {
      border-inline-end: 1px solid var(--ui-border);
      padding: 0.75rem;
    }
    /* Coral marks the current section (styles.css). */
    a[data-current] {
      color: var(--coral-ink);
    }
    /* The outlet is an empty marker; the page (its <main>) comes after it as the second column. */
    router-outlet {
      display: none;
    }
  `,
  template: `
    <k-title-bar />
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
    <router-outlet />
  `,
})
export class App {
  protected readonly sections = SECTIONS;
}
