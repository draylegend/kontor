import type { RPCSchema } from 'electrobun/view';

export interface Account {
  readonly user: string;
  readonly pass: string;
}

export interface Mail {
  readonly uid: number;
  readonly from: string;
  readonly subject: string;
  readonly date: string;
  readonly unread: boolean;
}

/** What apps/web may ask apps/desktop, and what apps/desktop may push to apps/web. */
export interface AppRpc {
  bun: RPCSchema<{
    requests: {
      connect: { params: Account; response: void };
      resume: { params: void; response: void };
    };
    messages: { minimize: void; toggleMaximize: void; close: void };
  }>;
  webview: RPCSchema<{
    messages: {
      mails: readonly Mail[];
      mailError: string;
      keychainError: string;
      signedIn: boolean;
      maximized: boolean;
    };
  }>;
}
