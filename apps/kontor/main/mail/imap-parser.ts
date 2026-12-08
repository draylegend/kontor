// Parses IMAP server responses (RFC 9051, section 4) from raw bytes: literals are counted in
// bytes, so the parser reads bytes and decodes each token on its own.

// `NIL` is `undefined`.
export type ImapValue = string | undefined | readonly ImapValue[];

export interface ImapResponse {
  // `*` for untagged data, `+` for a continuation, otherwise the command's tag.
  readonly tag: string;
  // The first word after the tag: `OK`, `NO`, `BAD`, `BYE`, `CAPABILITY`, or a number (`5`).
  readonly kind: string;
  readonly values: readonly ImapValue[];
  // Free text of status responses and continuations (`OK [READ-WRITE] SELECT completed`).
  readonly text: string;
}

// ASCII codes of the bytes the grammar looks at.
const CR = 13;
const SPACE = 32;
const QUOTE = 34;
const OPEN = 40;
const CLOSE = 41;
const OPEN_BRACKET = 91;
const BACKSLASH = 92;
const CLOSE_BRACKET = 93;
const OPEN_BRACE = 123;
const LINE_END = 2;
const STATUS = new Set(['BAD', 'BYE', 'NO', 'OK', 'PREAUTH']);
const ATOM_END = new Set([SPACE, OPEN, CLOSE, CR]);
const decoder = new TextDecoder();
// Thrown when the bytes end inside a response: the rest has not arrived yet.
const INCOMPLETE = new Error('Incomplete IMAP response');

class Parser {
  pos = 0;
  readonly #bytes: Readonly<Uint8Array>;

  // oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- a typed array has no readonly form
  constructor(bytes: Readonly<Uint8Array>) {
    this.#bytes = bytes;
  }

  response(): ImapResponse {
    const tag = this.#atom();
    this.pos += Number(this.#peek() === SPACE);
    if (tag === '+') {
      return { kind: '', tag, text: this.#rest(), values: [] };
    }
    const kind = this.#atom().toUpperCase();
    if (STATUS.has(kind)) {
      return { kind, tag, text: this.#rest().trimStart(), values: [] };
    }
    const values = this.#values(CR);
    this.#rest();
    return { kind, tag, text: '', values };
  }

  #peek(): number {
    const byte = this.#bytes[this.pos];
    if (byte === undefined) {
      throw INCOMPLETE;
    }
    return byte;
  }

  #next(): number {
    const byte = this.#peek();
    this.pos += 1;
    return byte;
  }

  #decode(start: number, end: number): string {
    if (end > this.#bytes.length) {
      throw INCOMPLETE;
    }
    return decoder.decode(this.#bytes.subarray(start, end));
  }

  // Everything up to CRLF, which it skips.
  #rest(): string {
    const start = this.pos;
    while (this.#peek() !== CR) {
      this.pos += 1;
    }
    this.pos += LINE_END;
    return this.#decode(start, this.pos).slice(0, -LINE_END);
  }

  #value(): ImapValue {
    const first = this.#peek();
    if (first === OPEN) {
      return this.#list();
    }
    if (first === QUOTE) {
      return this.#quoted();
    }
    if (first === OPEN_BRACE) {
      return this.#literal();
    }
    return this.#atomOrNil();
  }

  #values(end: number): ImapValue[] {
    const values: ImapValue[] = [];
    while (this.#peek() !== end) {
      if (this.#peek() === SPACE) {
        this.#next();
      } else {
        values.push(this.#value());
      }
    }
    return values;
  }

  #list(): ImapValue[] {
    this.#next();
    const values = this.#values(CLOSE);
    this.#next();
    return values;
  }

  #quoted(): string {
    const bytes: number[] = [];
    this.#next();
    for (let byte = this.#next(); byte !== QUOTE; byte = this.#next()) {
      if (byte === BACKSLASH) {
        bytes.push(this.#next());
      } else {
        bytes.push(byte);
      }
    }
    return decoder.decode(new Uint8Array(bytes));
  }

  // `{12}` CRLF, then 12 bytes.
  #literal(): string {
    const length = Number(this.#rest().slice(1, -1));
    this.pos += length;
    return this.#decode(this.pos - length, this.pos);
  }

  // Atoms may hold a bracketed section with spaces: `BODY[HEADER.FIELDS (SUBJECT)]`.
  #atom(): string {
    const start = this.pos;
    let depth = 0;
    while (depth > 0 || !ATOM_END.has(this.#peek())) {
      const byte = this.#next();
      depth += Number(byte === OPEN_BRACKET) - Number(byte === CLOSE_BRACKET);
    }
    return this.#decode(start, this.pos);
  }

  #atomOrNil(): ImapValue {
    const atom = this.#atom();
    if (atom === 'NIL') {
      return undefined;
    }
    return atom;
  }
}

/**
 * Reads one complete response from the start of `bytes`.
 * @param bytes - Received bytes, possibly several responses or a partial one.
 * @returns The response and how many bytes it took; `undefined` until it is complete.
 */
export const parseResponse = (
  // oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- a typed array has no readonly form
  bytes: Readonly<Uint8Array>,
): { readonly length: number; readonly response: ImapResponse } | undefined => {
  const parser = new Parser(bytes);
  try {
    const response = parser.response();
    return { length: parser.pos, response };
  } catch (error) {
    if (error === INCOMPLETE) {
      return undefined;
    }
    throw error;
  }
};
