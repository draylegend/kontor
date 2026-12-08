// A scripted Gmail IMAP server for tests, on plain TCP: labels that CREATE adds to, the same
// messages in each, and a second message pushed while the client idles.

import type { Socket } from 'bun';

export interface FakeImap {
  readonly port: number;
  // Adds a message once the client idles and tells it, as Gmail does.
  readonly push: () => Promise<void>;
  readonly stop: () => void;
}

const listLine = (name: string): string => String.raw`* LIST (\HasNoChildren) "/" "${name}"`;
// The quoted name in `CREATE "Clients"`.
const QUOTED = /"(?<name>[^"]*)"/u;

const fetchLine = (index: number, thread: string, subject: string): string =>
  `* ${String(index)} FETCH (X-GM-THRID ${thread} INTERNALDATE "0${String(index)}-Dec-2026 10:00:00 +0000" ENVELOPE ("date" "${subject}" (("Ann" NIL "ann" "example.com")) NIL NIL NIL NIL NIL NIL NIL))`;

interface Idle {
  readonly socket: Readonly<Socket>;
  readonly tag: string;
}

// The mailbox behind the server: its messages and the untagged replies to each command.
const mailbox = (): {
  readonly messages: string[];
  readonly replies: (command: string, line: string) => readonly string[];
} => {
  const messages = [fetchLine(1, '41', '=?UTF-8?B?SGVsbG8=?=')];
  const labels = ['INBOX', 'Kontor'];
  const replies = (command: string, line: string): readonly string[] => {
    if (command === 'CREATE') {
      labels.push(QUOTED.exec(line)?.groups?.['name'] ?? '');
    }
    const answers: Readonly<Record<string, readonly string[]>> = {
      FETCH: messages,
      LIST: labels.map(name => listLine(name)),
      SELECT: [`* ${String(messages.length)} EXISTS`],
    };
    return answers[command] ?? [];
  };
  return { messages, replies };
};

/**
 * Starts the server on a free local port.
 * @returns Its port and controls.
 */
export const fakeImap = (): FakeImap => {
  const { messages, replies } = mailbox();
  const idle = Promise.withResolvers<Idle>();
  let idleTag = '';
  // oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- Bun's socket and buffer types have no readonly form
  const answer = (socket: Readonly<Socket>, line: string): void => {
    const [tag = '', command = ''] = line.split(' ');
    if (command === 'IDLE') {
      idleTag = tag;
      idle.resolve({ socket, tag });
      socket.write('+ idling\r\n');
    } else if (tag === 'DONE') {
      socket.write(`${idleTag} OK IDLE terminated\r\n`);
    } else {
      socket.write([...replies(command, line), `${tag} OK done`, ''].join('\r\n'));
    }
  };
  const server = Bun.listen({
    hostname: '127.0.0.1',
    port: 0,
    socket: {
      // oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- Bun's socket and buffer types have no readonly form
      data: (socket: Readonly<Socket>, data: Readonly<Buffer>) => {
        for (const line of data.toString().split('\r\n').filter(Boolean)) {
          answer(socket, line);
        }
      },
      // oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- Bun's socket and buffer types have no readonly form
      open: (socket: Readonly<Socket>) => {
        socket.write('* OK ready\r\n');
      },
    },
  });
  return {
    port: server.port,
    push: async () => {
      const started = await idle.promise;
      messages.push(fetchLine(messages.length + 1, '42', 'Second'));
      started.socket.write(`* ${String(messages.length)} EXISTS\r\n`);
    },
    stop: () => {
      server.stop(true);
    },
  };
};
