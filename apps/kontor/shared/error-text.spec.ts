import { expect, test } from 'vitest';

import { errorText } from './error-text.ts';

test('shows the message of an error and other values as text', () => {
  expect([errorText(new Error('boom')), errorText('plain'), errorText(true)]).toEqual([
    'boom',
    'plain',
    'true',
  ]);
});
