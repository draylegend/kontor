// RPC between the window's page and the main process: the page draws its own title bar, drives the
// window, and connects/observes real-time Gmail sync through it. Types only, from the SDK's
// environment-neutral RPC entry, so the page imports it without the main process SDK.

import type { RPCSchema } from 'electrobun/rpc';

import type { ClientInput, GmailState } from './gmail/types.ts';

export interface WindowSchema {
  readonly bun: RPCSchema<{
    requests: {
      cancelGmailConnect: { params: undefined; response: undefined };
      close: { params: undefined; response: undefined };
      // Credentials go in, live state comes back: secrets and tokens stay in the main process.
      connectGmail: { params: ClientInput; response: GmailState };
      disconnectGmail: { params: undefined; response: GmailState };
      gmailConnected: { params: undefined; response: boolean };
      gmailState: { params: undefined; response: GmailState };
      minimize: { params: undefined; response: undefined };
      // `process.platform` of the main process: the page adapts its title bar to the OS.
      platform: { params: undefined; response: string };
      refreshGmail: { params: undefined; response: GmailState };
      toggleMaximize: { params: undefined; response: undefined };
    };
  }>;
  readonly webview: RPCSchema<{
    messages: {
      // Pushed whenever real-time Gmail sync receives a thread update or status change.
      gmailState: GmailState;
      // Sent on every resize: the maximize button turns into restore while the window is maximized.
      maximized: boolean;
    };
  }>;
}
