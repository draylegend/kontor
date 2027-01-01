import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NavItem } from '@kontor/ui';

/** Opens the pages: a panel at the side, a bar at the bottom of a narrow window. */
@Component({
  selector: 'nav[kNav]',
  imports: [NavItem, RouterLink, RouterLinkActive],
  host: {
    class:
      'flex gap-0.5 border-t bg-sidebar p-2 select-none max-md:order-last md:w-44 md:flex-col md:border-t-0 md:border-r',
  },
  template: `
    <a
      rNavItem
      routerLink="/"
      routerLinkActive
      [routerLinkActiveOptions]="{ exact: true }"
      ariaCurrentWhenActive="page"
      class="flex-1 justify-center md:flex-none md:justify-start"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M7.5 5h9a4.5 4.5 0 0 1 4.5 4.5v5a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 14.5v-5A4.5 4.5 0 0 1 7.5 5zM3.8 7.3l6.3 5a3 3 0 0 0 3.8 0l6.3-5"
        />
      </svg>
      Mail
    </a>
    <a
      rNavItem
      routerLink="/projects"
      routerLinkActive
      ariaCurrentWhenActive="page"
      class="flex-1 justify-center md:flex-none md:justify-start"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M7.5 7.5h9A4.5 4.5 0 0 1 21 12v3.5a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 15.5V12a4.5 4.5 0 0 1 4.5-4.5zM8.5 7.5v-1A2.5 2.5 0 0 1 11 4h2a2.5 2.5 0 0 1 2.5 2.5v1M3 13h6.8M14.2 13H21M11.2 11.6h1.6a1.4 1.4 0 0 1 0 2.8h-1.6a1.4 1.4 0 0 1 0-2.8z"
        />
      </svg>
      Projects
    </a>
  `,
})
export class Nav {}
