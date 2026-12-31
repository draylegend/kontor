/// <reference types="bun-types/test" />
import { expect, test } from 'bun:test';

import { shortDate } from './short-date';

const now = new Date(2026, 11, 31, 12, 0);

test.each([
  ['today', new Date(2026, 11, 31, 14, 5), '14:05'],
  ['just after midnight', new Date(2026, 11, 31, 0, 5), '00:05'],
  ['yesterday', new Date(2026, 11, 30, 23, 59), '30 Dec'],
  ['the first day of this year', new Date(2026, 0, 1), '1 Jan'],
  ['the same day a year ago', new Date(2025, 11, 31, 12, 0), '31 Dec 2025'],
])('%s', (_, sent, text) => {
  expect(shortDate(sent.toISOString(), now)).toBe(text);
});

test.each(['', 'soon'])('%p is not a date and stays as it is', date => {
  expect(shortDate(date, now)).toBe(date);
});
