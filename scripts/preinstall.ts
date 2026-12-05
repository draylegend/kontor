// Blocks installs not run by Bun (npm, pnpm, yarn); reason: AGENTS.md, Security.

const agent = Bun.env['npm_config_user_agent'] ?? '';
if (!agent.startsWith('bun/')) {
  console.error('Use bun i');
  process.exit(1);
}
