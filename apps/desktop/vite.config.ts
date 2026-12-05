import { ngp } from '@push-based/vite-plugin-ngp';
import type { UserConfig } from 'vite';

export default {
  // Generated folders live in the repo root, never inside an app.
  build: { emptyOutDir: true, outDir: '../../dist/apps/desktop' },
  cacheDir: '../../node_modules/.vite/apps/desktop',
  // One type checker for the whole repo: tsrs (TypeScript 7), as in the root `check` task.
  plugins: [ngp({ typeChecker: 'tsrs' })],
} satisfies UserConfig;
