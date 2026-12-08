// Gmail over IMAP: sign-in with the OAuth access token (XOAUTH2), labels (folders in Gmail's
// IMAP) and the threads of one, grouped by Gmail's thread id (`X-GM-THRID`, X-GM-EXT-1).

import type { LabelAction } from '../../shared/label-action.ts';
import { decodeEncodedWords } from '../mail/encoded-words.ts';
import { Imap } from '../mail/imap.ts';
import type { ImapResponse, ImapServer, ImapValue } from '../mail/imap.ts';
import { decodeMailboxName, quoteMailboxName } from '../mail/mailbox-name.ts';
import type { GmailLabel, GmailThreadSummary } from './types.ts';

export const GMAIL_IMAP: ImapServer = { hostname: 'imap.gmail.com', port: 993, tls: true };

// ENVELOPE fields (RFC 9051, section 7.5.2).
const SUBJECT = 1;
const FROM = 2;

/**
 * Connects and signs in with an OAuth access token (https://developers.google.com/workspace/gmail/imap/xoauth2-protocol).
 * @param email - The account's address.
 * @param accessToken - A token with the `https://mail.google.com/` scope.
 * @param server - Gmail's IMAP server; a local one in tests.
 * @returns The signed-in connection.
 */
export const openGmail = async (
  email: string,
  accessToken: string,
  server: ImapServer = GMAIL_IMAP,
): Promise<Imap> => {
  const imap = await Imap.connect(server);
  const auth = new TextEncoder().encode(
    `user=${email}\u0001auth=Bearer ${accessToken}\u0001\u0001`,
  );
  try {
    await imap.command(`AUTHENTICATE XOAUTH2 ${auth.toBase64()}`);
  } catch (error) {
    imap.close();
    throw error;
  }
  return imap;
};

const text = (value: ImapValue): string => {
  if (typeof value === 'string') {
    return value;
  }
  return '';
};

const list = (value: ImapValue): readonly ImapValue[] => {
  if (Array.isArray(value)) {
    return value as readonly ImapValue[];
  }
  return [];
};

// Parents only, such as `[Gmail]`: they hold no messages.
const NO_SELECT = String.raw`\noselect`;
// Special-use attributes (RFC 6154) Gmail puts on its own folders; INBOX has none.
const SPECIAL_USE = new Set(
  ['all', 'archive', 'drafts', 'flagged', 'important', 'junk', 'sent', 'trash'].map(
    use => `\\${use}`,
  ),
);

interface Folder {
  readonly flags: readonly string[];
  readonly name: string;
}

/**
 * Lists the labels that hold messages.
 * @param imap - A signed-in connection.
 * @returns Their names, decoded, and whether Gmail owns them.
 */
export const listLabels = async (imap: Readonly<Imap>): Promise<readonly GmailLabel[]> => {
  const folders = await imap.command('LIST "" "*"');
  return folders
    .filter(folder => folder.kind === 'LIST')
    .map((folder): Folder => ({
      flags: list(folder.values[0]).map(flag => text(flag).toLowerCase()),
      name: decodeMailboxName(text(folder.values.at(-1))),
    }))
    .filter(folder => !folder.flags.includes(NO_SELECT))
    .map(folder => ({
      name: folder.name,
      system: folder.name === 'INBOX' || folder.flags.some(flag => SPECIAL_USE.has(flag)),
    }));
};

/**
 * Selects a label.
 * @param imap - A signed-in connection.
 * @param name - The label.
 * @returns The number of messages in it.
 */
export const selectLabel = async (imap: Readonly<Imap>, name: string): Promise<number> => {
  const selected = await imap.command(`SELECT ${quoteMailboxName(name)}`);
  const exists = selected.find(response => response.values[0] === 'EXISTS');
  return Number(exists?.kind ?? 0);
};

/**
 * Creates, renames or deletes a label in Gmail; selecting is the sync's own business.
 * @param imap - A signed-in connection.
 * @param action - The change.
 */
export const changeLabel = async (imap: Readonly<Imap>, action: LabelAction): Promise<void> => {
  const name = quoteMailboxName(action.name);
  if (action.kind === 'create') {
    await imap.command(`CREATE ${name}`);
  } else if (action.kind === 'rename') {
    await imap.command(`RENAME ${name} ${quoteMailboxName(action.to)}`);
  } else if (action.kind === 'delete') {
    await imap.command(`DELETE ${name}`);
  }
};

interface Message {
  readonly at: string;
  readonly sender: string;
  readonly subject: string;
  readonly thread: string;
}

// The first address of an ENVELOPE address list: `Name <mailbox@host>`.
const address = (value: ImapValue): string => {
  const [personal, , mailbox, host] = list(list(value)[0]);
  const mail = `${text(mailbox)}@${text(host)}`;
  const name = decodeEncodedWords(text(personal));
  if (name === '') {
    return mail;
  }
  return `${name} <${mail}>`;
};

// `* 1 FETCH (X-GM-THRID 42 INTERNALDATE "..." ENVELOPE (...))` as one message.
const messageOf = (response: ImapResponse): Message => {
  const items = list(response.values[1]);
  const field = (name: string): ImapValue => items[items.indexOf(name) + 1];
  const envelope = list(field('ENVELOPE'));
  return {
    at: new Date(text(field('INTERNALDATE'))).toISOString(),
    sender: address(envelope[FROM]),
    subject: decodeEncodedWords(text(envelope[SUBJECT])),
    thread: text(field('X-GM-THRID')),
  };
};

const summaryOf = (messages: readonly Message[]): GmailThreadSummary => {
  const sorted = messages.toSorted((left, right) => left.at.localeCompare(right.at));
  const [first] = sorted;
  const last = sorted.at(-1);
  let subject = first?.subject ?? '';
  if (subject === '') {
    subject = '(no subject)';
  }
  return {
    id: first?.thread ?? '',
    lastMessageAt: last?.at ?? '',
    messageCount: sorted.length,
    sender: last?.sender ?? '',
    subject,
  };
};

/**
 * Lists the threads in the selected label, newest first.
 * @param imap - A connection with the label selected.
 * @param count - Messages in the label (from {@link selectLabel}).
 * @returns One summary per thread.
 */
export const listThreads = async (
  imap: Readonly<Imap>,
  count: number,
): Promise<readonly GmailThreadSummary[]> => {
  if (count === 0) {
    return [];
  }
  const fetched = await imap.command('FETCH 1:* (X-GM-THRID INTERNALDATE ENVELOPE)');
  const messages = fetched
    .filter(response => response.values[0] === 'FETCH')
    .map(response => messageOf(response));
  return Map.groupBy(messages, message => message.thread)
    .values()
    .map((thread: readonly Message[]) => summaryOf(thread))
    .toArray()
    .toSorted((left, right) => right.lastMessageAt.localeCompare(left.lastMessageAt));
};
