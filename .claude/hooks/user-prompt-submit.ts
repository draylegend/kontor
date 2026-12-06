// Claude Code adds a UserPromptSubmit hook's plain stdout to the context of every prompt
// (https://code.claude.com/docs/en/hooks, exit code 0): the research rule (AGENTS.md, No guesses)
// stays in view, not only at the session start.

console.log(
  'Research first, answer second, for every question: official docs, web search, the source, the repo, a command or a build; then the answer with its sources. Never from memory; mark what cannot be checked as unverified.',
);
