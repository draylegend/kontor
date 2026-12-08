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

export interface GmailLabel {
  readonly name: string;
  // Gmail's own (Inbox, Sent, Trash...): shown, but not renamed or deleted.
  readonly system: boolean;
}

export interface GmailState {
  readonly connected: boolean;
  readonly error: string;
  // The label shown, and all labels that hold messages.
  readonly label: string;
  readonly labels: readonly GmailLabel[];
  readonly threads: readonly GmailThreadSummary[];
}
