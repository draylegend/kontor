import { ngp } from '@push-based/vite-plugin-ngp';
import type { ViteUserConfig } from 'vitest/config';

export default {
  // Relative asset URLs: Electrobun serves the build from `views://mainview/`, not from `/`.
  base: './',
  // Generated folders live in the repo root, never inside an app.
  build: { emptyOutDir: true, outDir: '../../dist/apps/desktop' },
  cacheDir: '../../node_modules/.vite/apps/desktop',
  // One type checker for the whole repo: tsrs (TypeScript 7), as in the root `check` task.
  plugins: [ngp({ typeChecker: 'tsrs' })],
  // One config for app and tests: Vitest reads this file when there is no vitest.config.
  test: {
    // Happy-dom: the app runs only in a browser window (no SSR), so a DOM stand-in fits; the
    // plugin docs list it as untested, it was chosen over jsdom after the specs passed here.
    environment: 'happy-dom',
    setupFiles: ['src/test-setup.ts'],
  },
} satisfies ViteUserConfig;
