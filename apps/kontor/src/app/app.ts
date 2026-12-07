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
  host: { class: 'grid h-dvh grid-cols-[14rem_1fr] grid-rows-[auto_1fr]' },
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
  template: `
    <k-title-bar class="col-span-full" />
    <nav
      uiNavigationMenu
      aria-label="Sections"
      orientation="vertical"
      class="border-e border-border p-3"
    >
      <ul uiNavigationMenuList class="flex flex-col gap-0.5">
        @for (section of sections; track section.path) {
          <li uiNavigationMenuItem>
            <!-- Coral marks the current section (styles.css). -->
            <a
              uiNavigationMenuLink
              class="flex h-8 items-center rounded-md px-3 font-medium hover:bg-muted data-current:bg-muted data-current:text-accent"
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
    <!-- An empty marker; the page (its <main>) comes after it as the second column. -->
    <router-outlet class="hidden" />
  `,
})
export class App {
  protected readonly sections = SECTIONS;
}
