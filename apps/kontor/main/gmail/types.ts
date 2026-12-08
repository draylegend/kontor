// Environment-neutral Gmail types shared between the main process (`main/gmail`) and the browser
// page (`src/app/inbox`) over RPC, so the page's DOM tsconfig never pulls Bun-only modules.

export interface OAuthClient {
  readonly id: string;
  readonly secret: string;
}

/** Either the raw `client_secret_*.json` downloaded from Google Cloud, or manual fields. */
export type ClientInput =
  | OAuthClient
  | {
      readonly json: string;
    };

export interface GmailThreadSummary {
  readonly historyId: string;
  readonly id: string;
  readonly lastMessageAt: string;
  readonly messageCount: number;
  readonly sender: string;
  readonly snippet: string;
  readonly subject: string;
}

export type SyncMode = 'idle' | 'polling';

export interface GmailState {
  readonly connected: boolean;
  readonly error: string;
  readonly labelMissing: boolean;
  readonly lastSyncedAt: string;
  readonly mode: SyncMode;
  readonly threads: readonly GmailThreadSummary[];
}
