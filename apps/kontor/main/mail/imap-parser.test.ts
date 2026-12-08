import { expect, test } from 'bun:test';

import { parseResponse } from './imap-parser.ts';

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);
// Two bytes each in UTF-8, written as escapes: repo files stay ASCII.
const GRUSS = 'Gr\u00FC\u00DF e"';

test('parses a tagged status with its free text', () => {
  const line = 'a1 OK [READ-WRITE] SELECT completed\r\n';
  expect(parseResponse(bytes(line))).toStrictEqual({
    length: line.length,
    response: { kind: 'OK', tag: 'a1', text: '[READ-WRITE] SELECT completed', values: [] },
  });
});

test('parses a fetch with lists, quoted strings, NIL and a byte-counted literal', () => {
  const line = `* 1 FETCH (X-GM-THRID 42 ENVELOPE ("date" {9}\r\n${GRUSS} NIL) BODY[HEADER.FIELDS (A B)] "q\\"x")\r\n`;
  const parsed = parseResponse(bytes(line));
  expect(parsed?.response.kind).toBe('1');
  expect(parsed?.response.values).toStrictEqual([
    'FETCH',
    [
      'X-GM-THRID',
      '42',
      'ENVELOPE',
      ['date', GRUSS, undefined],
      'BODY[HEADER.FIELDS (A B)]',
      'q"x',
    ],
  ]);
  expect(parsed?.length).toBe(bytes(line).length);
});

test('waits for the rest of a partial response', () => {
  expect(parseResponse(bytes('* 1 FETCH (ENVELOPE {20}\r\nshort'))).toBeUndefined();
  expect(parseResponse(bytes('a1 OK done'))).toBeUndefined();
});

test('parses a continuation and leaves the next response in the buffer', () => {
  const parsed = parseResponse(bytes('+ idling\r\n* 3 EXISTS\r\n'));
  expect(parsed?.response).toStrictEqual({ kind: '', tag: '+', text: 'idling', values: [] });
  expect(parsed?.length).toBe('+ idling\r\n'.length);
});
