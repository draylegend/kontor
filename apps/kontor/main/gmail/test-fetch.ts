import { spyOn } from 'bun:test';

/**
 * Mocks `globalThis.fetch` while keeping Bun's `fetch.preconnect` property so strict type checking
 * passes without casts.
 * @param handler - Answers each request by URL string and optional init.
 */
export const stubFetch = (handler: (url: string) => Promise<Response>): void => {
  const fn: typeof fetch = Object.assign(
    // oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- fetch's own signature
    (input: string | URL | Request) => {
      if (input instanceof Request) {
        return handler(input.url);
      }
      return handler(input.toString());
    },
    { preconnect: globalThis.fetch.preconnect },
  );
  spyOn(globalThis, 'fetch').mockImplementation(fn);
};
