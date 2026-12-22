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
