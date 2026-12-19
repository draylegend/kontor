import type { RPCSchema } from 'electrobun/view';

export type Account = Readonly<{ host: string; port: number; user: string; pass: string }>;
export type Mail = Readonly<{ uid: number; from: string; subject: string; date: string }>;

/** What apps/web may ask apps/desktop, and what apps/desktop may push to apps/web. */
export type AppRpc = {
  bun: RPCSchema<{ requests: { connect: { params: Account; response: readonly Mail[] } } }>;
  webview: RPCSchema;
};
