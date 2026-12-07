// RPC between the window's page and the main process: the page draws its own title bar and asks
// the main process to minimize, maximize or close the window. Types only, from the SDK's environment-neutral RPC entry, so
// the page imports it without the main process SDK.

import type { RPCSchema } from 'electrobun/rpc';

interface WindowSchema {
  readonly bun: RPCSchema<{
    requests: {
      close: { params: undefined; response: undefined };
      minimize: { params: undefined; response: undefined };
      // `process.platform` of the main process: the page places the buttons as the system does.
      platform: { params: undefined; response: string };
      toggleMaximize: { params: undefined; response: undefined };
    };
  }>;
  readonly webview: RPCSchema<{
    // Sent on every resize: the maximize button turns into restore while the window is maximized.
    messages: { maximized: boolean };
  }>;
}

export type { WindowSchema };
