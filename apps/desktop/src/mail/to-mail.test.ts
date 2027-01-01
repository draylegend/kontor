import { expect, test } from 'bun:test';

import { toMail } from './to-mail';

test('a complete envelope gives sender name, subject and date', () => {
  const date = new Date('2026-12-19T10:00:00Z');
  expect(toMail(7, { from: [{ name: 'Ann', address: 'ann@x.dev' }], subject: 'Hi', date })).toEqual(
    { uid: 7, from: 'Ann', subject: 'Hi', date: '2026-12-19T10:00:00.000Z', unread: true },
  );
});

test('a sender without a name shows the address', () => {
  expect(toMail(7, { from: [{ name: '', address: 'ann@x.dev' }] }).from).toBe('ann@x.dev');
});

test('a date imapflow could not parse stays as written', () => {
  expect(toMail(7, { date: 'soon' }).date).toBe('soon');
});

test('missing fields become empty strings', () => {
  expect(toMail(7, {})).toEqual({ uid: 7, from: '', subject: '', date: '', unread: true });
});

test('a mail with the Seen flag is read', () => {
  expect(toMail(7, {}, new Set(['\\Seen'])).unread).toBe(false);
});
