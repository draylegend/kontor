import type { Account } from '@kontor/rpc';
import { ImapFlow } from 'imapflow';

// imapflow says only "Command failed"; the command and the server's reply say why.
// executedCommand has secrets masked by imapflow.
const keys = ['executedCommand', 'command', 'responseStatus', 'responseText'] as const;

/** Signs in to the mailbox; rejects with the server's reason when it refuses the account. */
export const login = async (account: Account) => {
  const client = new ImapFlow({
    // shortcut: Gmail only; look the server up from the address when other providers are added.
    host: 'imap.gmail.com',
    port: 993,
    secure: true,
    auth: account,
    logger: false,
    // imapflow tells the server the OS and its version by default; without `os` it sends neither.
    clientInfo: { os: false },
    // IDLE right after each command, so new mail shows at once; imapflow waits 15 s by default.
    autoIdleDelay: 0,
  });
  await client.connect().catch((error: unknown) => {
    const details = keys
      .map((key): unknown => (error instanceof Error ? Reflect.get(error, key) : undefined))
      .filter(part => typeof part === 'string' && part !== '');
    throw new Error(details.length > 0 ? details.join(' · ') : String(error), { cause: error });
  });
  return client;
};

/** Whether `login` failed because the server refused the account, not because of the connection. */
export const isRefused = (error: unknown) =>
  error instanceof Error &&
  error.cause instanceof Error &&
  Reflect.get(error.cause, 'authenticationFailed') === true &&
  // The server's own temporary failure (RFC 5530), sent as a refusal too.
  Reflect.get(error.cause, 'serverResponseCode') !== 'UNAVAILABLE';
