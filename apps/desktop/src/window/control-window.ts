import type { BrowserWindow } from 'electrobun/main/browser-window';

import type { rpc } from '../rpc';

type Controls = 'minimize' | 'isMaximized' | 'maximize' | 'unmaximize' | 'requestClose' | 'on';

interface Rpc {
  readonly addMessageListener: typeof rpc.addMessageListener;
  readonly send: Pick<typeof rpc.send, 'maximized'>;
}

/** Connects the title bar in apps/web to the window: its buttons, and whether it is maximized. */
export const controlWindow = (
  window: Pick<BrowserWindow, Controls>,
  { addMessageListener, send }: Rpc,
) => {
  addMessageListener('minimize', () => {
    window.minimize();
  });
  addMessageListener('toggleMaximize', () => {
    if (window.isMaximized()) window.unmaximize();
    else window.maximize();
  });
  addMessageListener('close', () => {
    window.requestClose();
  });

  let sent = false;
  // Fires many times while an edge is dragged; only a change is sent.
  window.on('resize', () => {
    const maximized = window.isMaximized();
    if (maximized === sent) return;
    sent = maximized;
    send.maximized(maximized);
  });
};
