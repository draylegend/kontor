import { expect, test } from 'vitest';

import { field, isRecord, list, str } from './json.ts';

test('reads fields of objects and empty values otherwise', () => {
  const body: unknown = JSON.parse('{"id":"a","n":1,"items":["a","b"],"nested":{"x":"y"}}');
  expect(str(body, 'id')).toBe('a');
  expect(str(body, 'n')).toBe('');
  expect(list(body, 'items')).toEqual(['a', 'b']);
  expect(list(body, 'id')).toEqual([]);
  expect(str(field(body, 'nested'), 'x')).toBe('y');
  expect([isRecord('text'), str(undefined, 'id'), list('text', 'length')]).toEqual([false, '', []]);
});
