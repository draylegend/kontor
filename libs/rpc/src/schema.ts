import type { RPCSchema } from 'electrobun/view';

/** What apps/web may ask apps/desktop, and what apps/desktop may push to apps/web. */
export type AppRpc = {
  bun: RPCSchema<{ requests: { ping: { params: undefined; response: string } } }>;
  webview: RPCSchema;
};
