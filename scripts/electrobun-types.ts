/**
 * Electrobun 2 keeps its SDK out of npm: `electrobun prepare` fetches it with a whole toolchain
 * (about 150 MB), too much for every CI run. So its declarations are generated here and committed:
 * run `bun run types` after changing the electrobun version in package.json.
 */
import { $ } from 'bun';

await $`rm -rf types/electrobun`;
await $`electrobun prepare`;
await $`tsrs -p tsconfig.electrobun.json`;
