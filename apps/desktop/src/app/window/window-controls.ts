// The window's own controls, as requests to the main process (main/window-schema.ts). Behind a
// token, so tests and a plain browser get a stand-in: the Electrobun view SDK needs the window
// Electrobun opened.

import { InjectionToken } from '@angular/core';

import type { WindowSchema } from '../../../main/window-schema.ts';

type Request = keyof WindowSchema['bun']['requests'];

interface WindowControls {
  readonly close: () => Promise<unknown>;
  readonly minimize: () => Promise<unknown>;
  readonly platform: () => Promise<string>;
  readonly toggleMaximize: () => Promise<unknown>;
}

// Loaded on the first request: the SDK reads Electrobun's globals when its module runs.
const connect = async (): Promise<(request: Request) => Promise<unknown>> => {
  const { Electroview } = await import('electrobun/view');
  const rpc = Electroview.defineRPC<WindowSchema>({ handlers: {} });
  const view = new Electroview({ rpc });
  return request => Promise.resolve(view.rpc?.request(request));
};

const electrobunControls = (): WindowControls => {
  const send = connect();
  const call = async (request: Request): Promise<unknown> => {
    const sendRequest = await send;
    return sendRequest(request);
  };
  return {
    close: () => call('close'),
    minimize: () => call('minimize'),
    platform: async () => String(await call('platform')),
    toggleMaximize: () => call('toggleMaximize'),
  };
};

const WINDOW_CONTROLS = new InjectionToken<WindowControls>('WINDOW_CONTROLS', {
  factory: electrobunControls,
});

export { WINDOW_CONTROLS, type WindowControls };
