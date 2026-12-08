// Minimal Gmail REST v1 client over `fetch`: label lookup, thread metadata for threads labeled
// `Kontor`, and the `history.list` cursor check.

import { Type } from 'typebox';
import type { Static, TSchema } from 'typebox';
import { Check } from 'typebox/value';

import type { GmailThreadSummary } from './types.ts';

export type { GmailThreadSummary } from './types.ts';

const GMAIL_BASE = 'https://gmail.googleapis.com/gmail/v1/users/me';
const KONTOR_LABEL = 'kontor';
const MAX_THREADS = 50;
const NOT_FOUND = 404;
const THREAD_QUERY = new URLSearchParams([
  ['format', 'metadata'],
  ['metadataHeaders', 'Subject'],
  ['metadataHeaders', 'From'],
]).toString();

export interface ThreadSnapshot {
  readonly historyId: string;
  readonly threads: readonly GmailThreadSummary[];
}

export type HistoryDelta =
  | { readonly changed: boolean; readonly expired: false; readonly historyId: string }
  | { readonly expired: true };

// The parsed body; `undefined` for 404 (a deleted thread, an expired history cursor).
const getJson = async (
  url: string,
  accessToken: string,
  signal: Readonly<AbortSignal>,
): Promise<unknown> => {
  const res = await fetch(url, { headers: { authorization: `Bearer ${accessToken}` }, signal });
  if (res.status === NOT_FOUND) {
    return undefined;
  }
  if (!res.ok) {
    throw new Error(`Gmail API ${res.status}: ${await res.text()}`);
  }
  return res.json();
};

// Gmail's answers, only the fields Kontor reads (https://developers.google.com/workspace/gmail/api/reference/rest).
const LabelJson = Type.Object({ id: Type.String(), name: Type.String() });
const LabelsJson = Type.Object({ labels: Type.Optional(Type.Array(LabelJson)) });
const ProfileJson = Type.Object({ historyId: Type.String() });
const ThreadIdJson = Type.Object({ id: Type.String() });
const ThreadListJson = Type.Object({ threads: Type.Optional(Type.Array(ThreadIdJson)) });
const HeaderJson = Type.Object({ name: Type.String(), value: Type.String() });
const PayloadJson = Type.Object({ headers: Type.Optional(Type.Array(HeaderJson)) });
const MessageJson = Type.Object({
  internalDate: Type.Optional(Type.String()),
  payload: Type.Optional(PayloadJson),
  snippet: Type.Optional(Type.String()),
});
const ThreadJson = Type.Object({
  historyId: Type.Optional(Type.String()),
  id: Type.String(),
  messages: Type.Optional(Type.Array(MessageJson)),
  snippet: Type.Optional(Type.String()),
});
// Kontor only counts the records: any record means a change.
const RecordsJson = Type.Array(Type.Unknown());
const HistoryJson = Type.Object({
  history: Type.Optional(RecordsJson),
  historyId: Type.Optional(Type.String()),
});

type Message = Static<typeof MessageJson>;
type Thread = Static<typeof ThreadJson>;

const decode = <Schema extends TSchema>(schema: Schema, body: unknown): Static<Schema> => {
  if (!Check(schema, body)) {
    throw new Error('Gmail API answered in an unexpected shape');
  }
  return body;
};

// oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- a schema value
const header = (message: Message | undefined, name: string): string =>
  message?.payload?.headers?.find(entry => entry.name.toLowerCase() === name)?.value ?? '';

// Gmail sends the snippet HTML-escaped.
const ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  apos: "'",
  gt: '>',
  lt: '<',
  quot: '"',
};

const unescapeHtml = (text: string): string =>
  text
    .replaceAll(/&#(?<code>\d+);/gu, (_entity, code: string) => String.fromCodePoint(Number(code)))
    .replaceAll(/&(?<name>\w+);/gu, (entity, name: string) => ENTITIES[name] ?? entity);

const isoFromInternalDate = (internalDate: string): string => {
  const ms = Number(internalDate);
  if (Number.isFinite(ms) && ms > 0) {
    return new Date(ms).toISOString();
  }
  return '';
};

// oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- a schema value
const summaryOf = (thread: Thread): GmailThreadSummary => {
  const messages = thread.messages ?? [];
  const last = messages.at(-1);
  return {
    historyId: thread.historyId ?? '',
    id: thread.id,
    lastMessageAt: isoFromInternalDate(last?.internalDate ?? ''),
    messageCount: messages.length,
    sender: header(last, 'from'),
    snippet: unescapeHtml((last?.snippet ?? '') || (thread.snippet ?? '')),
    subject: header(messages[0], 'subject') || '(no subject)',
  };
};

/**
 * Finds the Gmail label named `Kontor` (case-insensitive).
 * @param accessToken - OAuth bearer token with `gmail.readonly`.
 * @param signal - Aborts the request.
 * @returns The label id; empty when the user has not created the label yet.
 */
export const findKontorLabelId = async (
  accessToken: string,
  signal: Readonly<AbortSignal>,
): Promise<string> => {
  const { labels = [] } = decode(
    LabelsJson,
    await getJson(`${GMAIL_BASE}/labels`, accessToken, signal),
  );
  return labels.find(label => label.name.toLowerCase() === KONTOR_LABEL)?.id ?? '';
};

/**
 * Loads the current threads labeled `Kontor` together with a mailbox `historyId` cursor.
 * @param accessToken - OAuth bearer token.
 * @param labelId - Gmail id of the `Kontor` label.
 * @param signal - Aborts the requests.
 * @returns Thread summaries sorted newest-first and the cursor to poll from.
 */
export const listKontorThreads = async (
  accessToken: string,
  labelId: string,
  signal: Readonly<AbortSignal>,
): Promise<ThreadSnapshot> => {
  const get = (path: string): Promise<unknown> =>
    getJson(`${GMAIL_BASE}/${path}`, accessToken, signal);
  const { historyId } = decode(ProfileJson, await get('profile'));
  const query = new URLSearchParams({ labelIds: labelId, maxResults: String(MAX_THREADS) });
  const { threads: listed = [] } = decode(ThreadListJson, await get(`threads?${query.toString()}`));
  // Shortcut: every snapshot reads up to 50 threads (about 2,000 of the 6,000 quota units a user
  // gets per minute); fetch only changed threads once labels change several times a minute.
  const summaries = await Promise.all(
    listed.map(async ({ id }) => {
      // None: the thread was deleted since it was listed (404).
      const body = await get(`threads/${encodeURIComponent(id)}?${THREAD_QUERY}`);
      if (body === undefined) {
        return [];
      }
      return [summaryOf(decode(ThreadJson, body))];
    }),
  );
  const threads = summaries
    .flat()
    .toSorted((left, right) => right.lastMessageAt.localeCompare(left.lastMessageAt));
  return { historyId, threads };
};

/**
 * Checks Gmail history since the cursor for changes to the `Kontor` label. One record is
 * enough: any change reloads the snapshot, which takes a fresh cursor.
 * @param accessToken - OAuth bearer token.
 * @param cursor - Last synced `historyId` and the Gmail id of the `Kontor` label.
 * @param signal - Aborts the request.
 * @returns Whether the label changed and the new cursor, or `{ expired: true }` when Google
 * pruned the cursor (404) and a full snapshot is needed.
 */
export const listHistoryChanges = async (
  accessToken: string,
  cursor: Readonly<{ historyId: string; labelId: string }>,
  signal: Readonly<AbortSignal>,
): Promise<HistoryDelta> => {
  const query = new URLSearchParams({
    labelId: cursor.labelId,
    maxResults: '1',
    startHistoryId: cursor.historyId,
  });
  const body = await getJson(`${GMAIL_BASE}/history?${query.toString()}`, accessToken, signal);
  if (body === undefined) {
    return { expired: true };
  }
  const { history = [], historyId = cursor.historyId } = decode(HistoryJson, body);
  return { changed: history.length > 0, expired: false, historyId };
};
