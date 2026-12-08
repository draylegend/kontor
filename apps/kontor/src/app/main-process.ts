// The page's one RPC connection to the main process (main/window-schema.ts), shared by the window
// controls and Gmail: the Electrobun view SDK keeps one transport per page. In a plain browser (the
// web version) there is no main process to talk to: no connection.

import { signal } from '@angular/core';
import type { Electroview } from 'electrobun/view';

import type { GmailState } from '../../main/gmail/types.ts';
import type { WindowSchema } from '../../main/window-schema.ts';

type Rpc = ReturnType<typeof Electroview.defineRPC<WindowSchema>>;

// In the Electrobun window, whose preload sets its globals before the page runs.
export const DESKTOP = '__electrobun' in globalThis;

// Live signals pushed by the main process without polling from the page.
// oxlint-disable-next-line unicorn/no-useless-undefined -- signal() needs an initial value
const gmailLiveState = signal<GmailState | undefined>(undefined);
export const gmailPushedState = gmailLiveState.asReadonly();

const maximizedState = signal(false);
export const maximized = maximizedState.asReadonly();

// Imported only in the desktop window: the web version never loads the SDK.
const connect = async (): Promise<Rpc | undefined> => {
  if (!DESKTOP) {
    return undefined;
  }
  const { Electroview: View } = await import('electrobun/view');
  const rpc = View.defineRPC<WindowSchema>({
    handlers: {
      messages: {
        gmailState: value => {
          gmailLiveState.set(value);
        },
        maximized: value => {
          maximizedState.set(value);
        },
      },
    },
  });
  // The view only wires the transport; requests go through `rpc`.
  // oxlint-disable-next-line no-new
  new View({ rpc });
  return rpc;
};

// Undefined in the web version. Opened as the page starts; Electrobun's preload set its globals
// before.
export const MAIN_PROCESS = await connect();
