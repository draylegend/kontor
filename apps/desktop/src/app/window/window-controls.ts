// The window's own controls, as requests to the main process (main/window-schema.ts). Behind a
// token, so tests get a stand-in. The Electrobun view SDK needs the window Electrobun opened; in a
// plain browser (the web version) there is no window to drive: no buttons, requests do nothing.

import { InjectionToken, signal } from '@angular/core';
import type { Signal } from '@angular/core';

import type { WindowSchema } from '../../../main/window-schema.ts';

type Request = keyof WindowSchema['bun']['requests'];

interface WindowControls {
  readonly close: () => Promise<unknown>;
  // In the Electrobun window, whose preload sets its globals before the page runs.
  readonly desktop: boolean;
  // The window starts not maximized; the main process reports each change.
  readonly maximized: Signal<boolean>;
  readonly minimize: () => Promise<unknown>;
  readonly platform: () => Promise<string>;
  readonly toggleMaximize: () => Promise<unknown>;
}

const DESKTOP = '__electrobun' in globalThis;

// Loaded on the first request: the SDK reads Electrobun's globals when its module runs.
const connect = async (
  maximized: (value: boolean) => void,
): Promise<(request: Request) => Promise<unknown>> => {
  // No window to drive: requests do nothing (platform: '').
  if (!DESKTOP) {
    return () => Promise.resolve('');
  }
  const { Electroview } = await import('electrobun/view');
  const rpc = Electroview.defineRPC<WindowSchema>({ handlers: { messages: { maximized } } });
  const view = new Electroview({ rpc });
  return request => Promise.resolve(view.rpc?.request(request));
};

const electrobunControls = (): WindowControls => {
  const maximized = signal(false);
  const send = connect(value => {
    maximized.set(value);
  });
  const call = async (request: Request): Promise<unknown> => {
    const sendRequest = await send;
    return sendRequest(request);
  };
  return {
    close: () => call('close'),
    desktop: DESKTOP,
    maximized: maximized.asReadonly(),
    minimize: () => call('minimize'),
    platform: async () => String(await call('platform')),
    toggleMaximize: () => call('toggleMaximize'),
  };
};

const WINDOW_CONTROLS = new InjectionToken<WindowControls>('WINDOW_CONTROLS', {
  factory: electrobunControls,
});

export { WINDOW_CONTROLS, type WindowControls };
