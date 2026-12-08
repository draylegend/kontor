import { afterEach, expect, spyOn, test } from 'bun:test';

import { findKontorLabelId, listHistoryChanges, listKontorThreads } from './gmail-api.ts';
import { stubFetch } from './test-fetch.ts';

const NOT_FOUND = 404;
const SIGNAL = new AbortController().signal;

const thread = ({
  from,
  id,
  internalDate,
  subject,
}: Readonly<Record<'from' | 'id' | 'internalDate' | 'subject', string>>): Response =>
  Response.json({
    historyId: '490',
    id,
    messages: [
      {
        internalDate,
        payload: {
          headers: [
            { name: 'Subject', value: subject },
            { name: 'From', value: from },
          ],
        },
        snippet: 'Say &quot;hi&quot; &amp; &#39;bye&#39; &lt;3',
      },
    ],
  });

afterEach(() => {
  spyOn(globalThis, 'fetch').mockRestore();
});

test('finds the Kontor label id case-insensitively', async () => {
  spyOn(globalThis, 'fetch').mockResolvedValue(
    Response.json({
      labels: [
        { id: 'INBOX', name: 'INBOX' },
        { id: 'Label_42', name: 'Kontor' },
      ],
    }),
  );
  expect(await findKontorLabelId('token', SIGNAL)).toBe('Label_42');
});

test('loads thread metadata sorted newest-first with the profile historyId', async () => {
  stubFetch(url => {
    if (url.endsWith('/profile')) {
      return Promise.resolve(Response.json({ historyId: '500' }));
    }
    if (url.includes('/threads?')) {
      return Promise.resolve(Response.json({ threads: [{ id: 't1' }, { id: 't2' }] }));
    }
    if (url.includes('/threads/t1')) {
      return Promise.resolve(
        thread({
          from: 'Alice <alice@example.com>',
          id: 't1',
          internalDate: '1700000000000',
          subject: 'Older project',
        }),
      );
    }
    return Promise.resolve(
      thread({
        from: 'Bob <bob@example.com>',
        id: 't2',
        internalDate: '1800000000000',
        subject: 'Newer contract',
      }),
    );
  });
  const snapshot = await listKontorThreads('token', 'Label_42', SIGNAL);
  expect(snapshot.historyId).toBe('500');
  expect(snapshot.threads.map(item => item.id)).toEqual(['t2', 't1']);
  expect(snapshot.threads[0]?.subject).toBe('Newer contract');
  expect(snapshot.threads[0]?.sender).toBe('Bob <bob@example.com>');
  expect(snapshot.threads[0]?.snippet).toBe(`Say "hi" & 'bye' <3`);
});

test('marks an expired history cursor on 404 so the caller reloads a snapshot', async () => {
  spyOn(globalThis, 'fetch').mockResolvedValue(new Response('not found', { status: NOT_FOUND }));
  expect(
    await listHistoryChanges('token', { historyId: '100', labelId: 'Label_42' }, SIGNAL),
  ).toEqual({ expired: true });
});
