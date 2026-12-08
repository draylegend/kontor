// Google redirects the browser to a local port after sign-in (loopback redirect); this waits for it.

const OK = 200;
const BAD_REQUEST = 400;
const PAGE_HEADERS = {
  'cache-control': 'no-store',
  'content-type': 'text/html; charset=utf-8',
};
// Long enough to sign in, short enough that a closed tab does not keep the port open until the app quits.
const TIMEOUT_MS = 600_000;

// Clears `?code=...&state=...` from the browser URL bar and history as soon as the tab loads.
const answer = (body: string, status = OK): Response =>
  new Response(
    `<!doctype html><meta charset="utf-8"><title>Kontor</title><script>history.replaceState(undefined,'','/')</script><p>${body}</p>`,
    { headers: PAGE_HEADERS, status },
  );

export interface Loopback {
  /** Stops the local server and rejects `code` when sign-in is aborted or superseded. */
  readonly cancel: () => void;
  /** The code from Google's redirect; rejects when Google reports an error, on timeout or on `cancel`. */
  readonly code: Promise<string>;
  readonly redirectUri: string;
}

/**
 * Listens on a free port of 127.0.0.1 for the redirect, then stops.
 * @param state - The anti-forgery state of the consent URL; a redirect with another one is refused.
 * @param timeoutMs - How long to wait; then it stops and rejects.
 * @returns Cancel handle, redirect URI for the consent URL, and the code once the redirect arrives.
 */
export const listenForCode = (state: string, timeoutMs = TIMEOUT_MS): Loopback => {
  const { promise, reject, resolve } = Promise.withResolvers<string>();
  // A cancel before anyone awaits `code` (the browser did not open) is no unhandled rejection.
  // oxlint-disable-next-line promise/prefer-await-to-then, promise/prefer-await-to-callbacks
  promise.catch((error: unknown) => error);
  let settled = false;
  // One redirect, a timeout or a cancel: stop waiting and listening (after a pending answer is sent).
  const end = (reason?: string): void => {
    if (settled) {
      return;
    }
    settled = true;
    clearTimeout(timer);
    queueMicrotask(() => {
      void server.stop();
    });
    if (reason !== undefined) {
      reject(new Error(reason));
    }
  };
  const timer = setTimeout(() => {
    end('Google sign-in timed out');
  }, timeoutMs);
  const server = Bun.serve({
    fetch: ({ url }: Readonly<Pick<Request, 'url'>>) => {
      const params = new URL(url).searchParams;
      if (params.get('state') !== state) {
        return answer('Unknown sign-in request.', BAD_REQUEST);
      }
      const code = params.get('code');
      if (code === null) {
        end(`Google sign-in failed: ${params.get('error') ?? 'no code'}`);
        return answer('Sign-in failed; see the Kontor window.', BAD_REQUEST);
      }
      end();
      resolve(code);
      return answer('Signed in. You can close this tab.');
    },
    hostname: '127.0.0.1',
    port: 0,
  });
  const cancel = (): void => {
    end('Google sign-in cancelled');
  };
  return { cancel, code: promise, redirectUri: `http://127.0.0.1:${server.port}/` };
};
