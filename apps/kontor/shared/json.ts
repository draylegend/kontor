// Reads untyped JSON (an API answer, a file the user picked) field by field, without casts: a
// missing or mistyped field reads as empty. Environment-neutral: the main process and the page
// both use it (checked by both tsconfigs).

/**
 * Whether a value is a non-null object, so its fields can be read.
 * @param value - Any parsed JSON value.
 * @returns True for objects and arrays.
 */
export const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null;

/**
 * One field of an object.
 * @param value - Any value.
 * @param key - The field name.
 * @returns The field, or `undefined` when the value is no object.
 */
export const field = (value: unknown, key: string): unknown => {
  if (isRecord(value)) {
    return value[key];
  }
  return undefined;
};

/**
 * A string field.
 * @param value - Any value.
 * @param key - The field name.
 * @returns The string; empty when missing or not a string.
 */
export const str = (value: unknown, key: string): string => {
  const found = field(value, key);
  if (typeof found === 'string') {
    return found;
  }
  return '';
};

/**
 * An array field.
 * @param value - Any value.
 * @param key - The field name.
 * @returns The array; empty when missing or not an array.
 */
export const list = (value: unknown, key: string): readonly unknown[] => {
  const found = field(value, key);
  if (Array.isArray(found)) {
    return found;
  }
  return [];
};
