import { expect, test } from 'bun:test';

import { decodeEncodedWords } from './encoded-words.ts';

// Written as escapes: repo files stay ASCII.
const PRIVET = '\u041F\u0440\u0438\u0432\u0435\u0442';
const U_UMLAUT = '\u00FC';
const SHARP_S = '\u00DF';

test('decodes base64 and Q words, joining adjacent words', () => {
  expect(decodeEncodedWords('=?UTF-8?B?0J/RgNC40LLQtdGC?= =?utf-8?Q?_mir=C3=BC?=!')).toBe(
    `${PRIVET} mir${U_UMLAUT}!`,
  );
  expect(decodeEncodedWords('=?ISO-8859-1?Q?Gr=FC=DFe?= aus Berlin')).toBe(
    `Gr${U_UMLAUT}${SHARP_S}e aus Berlin`,
  );
});

test('keeps plain text and words it cannot decode', () => {
  expect(decodeEncodedWords('Plain subject')).toBe('Plain subject');
  expect(decodeEncodedWords('=?x-unknown?B?AAAA?=')).toBe('=?x-unknown?B?AAAA?=');
});
