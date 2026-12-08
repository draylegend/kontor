// Mailbox names in IMAP are modified UTF-7 (RFC 3501, section 5.1.3): ASCII as is, `&` as `&-`,
// anything else as `&` + base64 of UTF-16BE with `,` for `/` + `-`. Gmail sends label names so.

const SHIFTED = /&(?<encoded>[\w+,]*)-/gu;
const NON_ASCII = /[^ -~]+/gu;
const BYTE = 8;
const UNIT_BYTES = 2;
const BYTE_MASK = 255;

// oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- a typed array has no readonly form
const fromUtf16Be = (bytes: Readonly<Uint8Array>): string => {
  const units: number[] = [];
  for (let index = 0; index + 1 < bytes.length; index += UNIT_BYTES) {
    units.push(((bytes[index] ?? 0) << BYTE) | (bytes[index + 1] ?? 0));
  }
  // UTF-16 code units, not code points: surrogate pairs stay two units, as RFC 3501 encodes them.
  // oxlint-disable-next-line unicorn/prefer-code-point -- code units, see above
  return String.fromCharCode(...units);
};

const toUtf16Be = (text: string): Uint8Array =>
  Uint8Array.from(
    text.split('').flatMap(char => {
      // oxlint-disable-next-line unicorn/prefer-code-point -- code units, see fromUtf16Be
      const unit = char.charCodeAt(0);
      return [unit >> BYTE, unit & BYTE_MASK];
    }),
  );

/**
 * Decodes a mailbox name from the server.
 * @param name - Modified UTF-7, e.g. `&BBgEMwRABDA-`.
 * @returns The readable name.
 */
export const decodeMailboxName = (name: string): string =>
  name.replaceAll(SHIFTED, (_match, encoded: string) => {
    if (encoded === '') {
      return '&';
    }
    return fromUtf16Be(Uint8Array.fromBase64(encoded.replaceAll(',', '/')));
  });

/**
 * Encodes a mailbox name for a command, quoted.
 * @param name - The readable name.
 * @returns The quoted modified UTF-7 name, e.g. `"&BBgEMwRABDA-"`.
 */
export const quoteMailboxName = (name: string): string => {
  const encoded = name
    .replaceAll('&', '&-')
    .replaceAll(
      NON_ASCII,
      run => `&${toUtf16Be(run).toBase64({ omitPadding: true }).replaceAll('/', ',')}-`,
    );
  return `"${encoded.replaceAll('\\', String.raw`\\`).replaceAll('"', String.raw`\"`)}"`;
};
