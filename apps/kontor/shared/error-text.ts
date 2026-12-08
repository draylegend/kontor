// The text of a caught value, for the UI and state: `catch` receives `unknown`, not only `Error`.

/**
 * The message of an error, or the value as text.
 * @param error - What a `catch` received.
 * @returns Text to show.
 */
export const errorText = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
};
