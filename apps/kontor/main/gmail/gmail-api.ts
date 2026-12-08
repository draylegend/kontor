// Minimal Gmail REST v1 client over `fetch`: label lookup, thread metadata for threads labeled
// `Kontor`, and the `history.list` cursor check.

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

// Google's JSON read field by field: a missing or mistyped field reads as empty.
const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null;

const field = (value: unknown, key: string): unknown => {
  if (isRecord(value)) {
    return value[key];
  }
  return undefined;
};

const str = (value: unknown, key: string): string => {
  const found = field(value, key);
  if (typeof found === 'string') {
    return found;
  }
  return '';
};

const list = (value: unknown, key: string): readonly unknown[] => {
  const found = field(value, key);
  if (Array.isArray(found)) {
    return found;
  }
  return [];
};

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

const header = (message: unknown, name: string): string =>
  str(
    list(field(message, 'payload'), 'headers').find(
      entry => str(entry, 'name').toLowerCase() === name,
    ),
    'value',
  );

const isoFromInternalDate = (internalDate: string): string => {
  const ms = Number(internalDate);
  if (Number.isFinite(ms) && ms > 0) {
    return new Date(ms).toISOString();
  }
  return '';
};

const parseThread = (raw: unknown): GmailThreadSummary | undefined => {
  const id = str(raw, 'id');
  if (id === '') {
    return undefined;
  }
  const messages = list(raw, 'messages');
  const last = messages.at(-1);
  return {
    historyId: str(raw, 'historyId'),
    id,
    lastMessageAt: isoFromInternalDate(str(last, 'internalDate')),
    messageCount: messages.length,
    sender: header(last, 'from'),
    snippet: str(last, 'snippet') || str(raw, 'snippet'),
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
  const labels = list(await getJson(`${GMAIL_BASE}/labels`, accessToken, signal), 'labels');
  return str(
    labels.find(label => str(label, 'name').toLowerCase() === KONTOR_LABEL),
    'id',
  );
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
  const historyId = str(await get('profile'), 'historyId');
  const query = new URLSearchParams({ labelIds: labelId, maxResults: String(MAX_THREADS) });
  const ids = list(await get(`threads?${query.toString()}`), 'threads').map(entry =>
    str(entry, 'id'),
  );
  // Shortcut: every snapshot reads up to 50 threads (about 2,000 of the 6,000 quota units a user
  // gets per minute); fetch only changed threads once labels change several times a minute.
  const summaries = await Promise.all(
    ids.map(async id =>
      parseThread(await get(`threads/${encodeURIComponent(id)}?${THREAD_QUERY}`)),
    ),
  );
  const threads = summaries
    .filter(item => item !== undefined)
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
  return {
    changed: list(body, 'history').length > 0,
    expired: false,
    historyId: str(body, 'historyId') || cursor.historyId,
  };
};
