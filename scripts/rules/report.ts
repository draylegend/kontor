/**
 * Prints the problems under a title and fails the process; does nothing when there are none.
 * @param title - What was checked, e.g. `ascii: English only`.
 * @param problems - One line per problem.
 */
export const report = (title: string, problems: readonly string[]): void => {
  if (problems.length > 0) {
    console.error(`${title}:\n${problems.join('\n')}`);
    process.exit(1);
  }
};
