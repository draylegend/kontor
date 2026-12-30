import { expect, test } from 'bun:test';

import { controlWindow } from './control-window';

test('the maximize button maximizes and restores the window, and each change is sent once', () => {
  let maximized = false;
  let resize: ((event: unknown) => void) | undefined;
  const listeners = new Map<string, (...args: never[]) => void>();
  const sent: boolean[] = [];
  controlWindow(
    {
      minimize: () => {},
      isMaximized: () => maximized,
      maximize: () => {
        maximized = true;
      },
      unmaximize: () => {
        maximized = false;
      },
      requestClose: () => {},
      on: (_, handler) => {
        resize = handler;
      },
    },
    {
      addMessageListener: (message: string, listener: (...args: never[]) => void) => {
        listeners.set(message, listener);
      },
      send: {
        maximized: value => {
          sent.push(value);
        },
      },
    },
  );

  resize?.({});
  expect(sent).toEqual([]);

  listeners.get('toggleMaximize')?.();
  resize?.({});
  resize?.({});
  expect(sent).toEqual([true]);

  listeners.get('toggleMaximize')?.();
  resize?.({});
  expect(sent).toEqual([true, false]);
});
