// The window's own controls, as requests to the main process (main/window-schema.ts). Behind a
// token, so tests get a stand-in. In a plain browser (the web version) there is no window to drive:
// no buttons, requests do nothing.

import { InjectionToken } from '@angular/core';
import type { Signal } from '@angular/core';

import { DESKTOP, MAIN_PROCESS, maximized } from '../main-process.ts';

export interface WindowControls {
  readonly close: () => Promise<unknown>;
  // In the Electrobun window.
  readonly desktop: boolean;
  readonly maximized: Signal<boolean>;
  readonly minimize: () => Promise<unknown>;
  readonly platform: () => Promise<string>;
  readonly toggleMaximize: () => Promise<unknown>;
}

const electrobunControls = (): WindowControls => ({
  close: () => Promise.resolve(MAIN_PROCESS?.request.close()),
  desktop: DESKTOP,
  maximized,
  minimize: () => Promise.resolve(MAIN_PROCESS?.request.minimize()),
  // Empty in the web version.
  platform: async () => (await MAIN_PROCESS?.request.platform()) ?? '',
  toggleMaximize: () => Promise.resolve(MAIN_PROCESS?.request.toggleMaximize()),
});

export const WINDOW_CONTROLS = new InjectionToken<WindowControls>('WINDOW_CONTROLS', {
  factory: electrobunControls,
});
