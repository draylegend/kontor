// Environment-neutral Gmail types shared between the main process (`main/gmail`) and the browser
// page (`src/app/inbox`) over RPC, so the page's DOM tsconfig never pulls Bun-only modules.

export type { OAuthClient } from '../../shared/oauth-client.ts';

export interface GmailThreadSummary {
  readonly id: string;
  readonly lastMessageAt: string;
  readonly messageCount: number;
  readonly sender: string;
  readonly subject: string;
}

export interface GmailState {
  readonly connected: boolean;
  readonly error: string;
  readonly labelMissing: boolean;
  readonly threads: readonly GmailThreadSummary[];
}
