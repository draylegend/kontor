// Decodes RFC 2047 encoded words in header text (`=?UTF-8?B?0J/RgNC40LLQtdGC?=`): IMAP returns
// headers as sent, and non-ASCII subjects and names arrive encoded.

const WORD = /=\?(?<charset>[^?]+)\?(?<encoding>[BbQq])\?(?<text>[^?]*)\?=/gu;
// Whitespace between two encoded words is not part of the text (RFC 2047, section 6.2).
const BETWEEN_WORDS = /(?<=\?=)\s+(?==\?)/gu;
const HEX = 16;

// Q encoding: `_` is a space, `=XX` a byte in hex, anything else itself.
const decodeQ = (text: string): Uint8Array =>
  Uint8Array.from(
    text
      .replaceAll('_', ' ')
      .replaceAll(/=(?<hex>[\dA-F]{2})/giu, (_match, hex: string) =>
        String.fromCodePoint(Number.parseInt(hex, HEX)),
      ),
    char => char.codePointAt(0) ?? 0,
  );

type Charset = ConstructorParameters<typeof TextDecoder>[0];

// One encoded word, matched again without the global flag to read its groups.
const ONE_WORD = new RegExp(WORD.source, 'u');

const bytesOf = (encoding: string, text: string): Uint8Array => {
  if (encoding.toUpperCase() === 'B') {
    return Uint8Array.fromBase64(text);
  }
  return decodeQ(text);
};

const decodeWord = (raw: string): string => {
  const { charset = '', encoding = '', text = '' } = ONE_WORD.exec(raw)?.groups ?? {};
  try {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Bun's types list only its own labels; the decoder throws on unknown ones
    return new TextDecoder(charset as Charset).decode(bytesOf(encoding, text));
  } catch {
    return raw;
  }
};

/**
 * Decodes the encoded words in one header value.
 * @param header - A header value such as a subject or a display name.
 * @returns The readable text; a word with an unknown charset or a broken encoding stays as it came.
 */
export const decodeEncodedWords = (header: string): string =>
  header.replaceAll(BETWEEN_WORDS, '').replaceAll(WORD, raw => decodeWord(raw));
