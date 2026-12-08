import { expect, test } from 'bun:test';

import { decodeMailboxName, quoteMailboxName } from './mailbox-name.ts';

// Written as escapes: repo files stay ASCII.
const IGRA = '\u0418\u0433\u0440\u0430';

test('decodes and encodes modified UTF-7 names', () => {
  expect(decodeMailboxName('&BBgEMwRABDA-')).toBe(IGRA);
  expect(decodeMailboxName('[Gmail]/Sent Mail')).toBe('[Gmail]/Sent Mail');
  expect(decodeMailboxName('R&-D')).toBe('R&D');
  expect(quoteMailboxName(IGRA)).toBe('"&BBgEMwRABDA-"');
  expect(quoteMailboxName('R&D "x"')).toBe(String.raw`"R&-D \"x\""`);
});

test('round-trips any name', () => {
  const name = `Kunden/${IGRA} & Co`;
  expect(decodeMailboxName(quoteMailboxName(name).slice(1, -1))).toBe(name);
});
