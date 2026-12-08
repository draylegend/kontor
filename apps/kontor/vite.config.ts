import { join } from 'node:path';

import { ngp } from '@push-based/vite-plugin-ngp';
import tailwindcss from '@tailwindcss/vite';
import type { ViteUserConfig } from 'vitest/config';

import { electrobunViteAliases } from '../../.hutch/devkit/api/config/electrobun-vite.ts';
import { iconPlugin } from '../../scripts/icons/plugin.ts';
import { DEV_SERVER_PORT } from './main/dev-server.ts';

const ICONS = join(import.meta.dirname, 'src/app/icons');

export default {
  // Relative asset URLs: Electrobun serves the build from `views://mainview/`, not from `/`.
  base: './',
  // Generated folders live in the repo root, never inside an app.
  build: { emptyOutDir: true, outDir: '../../dist/apps/kontor' },
  cacheDir: '../../node_modules/.vite/apps/kontor',
  // Sp00ky and SurrealDB load their workers and .wasm files relative to their own modules;
  // pre-bundled, they look in the wrong folder (Sp00ky Angular guide).
  // Their CommonJS dependency (the pino logger) still needs pre-bundling.
  optimizeDeps: {
    exclude: [
      '@spooky-sync/client-angular',
      '@spooky-sync/core',
      '@spooky-sync/ssp-wasm',
      '@surrealdb/wasm',
      '@surrealdb/wasm-native',
    ],
    include: ['@spooky-sync/core > pino'],
  },
  // One type checker for the whole repo: tsrs (TypeScript 7), as in the root `check` task.
  // Tailwind finds its classes in every source file, inline templates in `.ts` included.
  // Icons are bundled where they are named (scripts/icons/plugin.ts), in tests too.
  plugins: [
    ngp({ typeChecker: 'tsrs' }),
    iconPlugin({
      list: join(ICONS, 'icons.ts'),
      registry: join(ICONS, 'registry.ts'),
      source: join(import.meta.dirname, 'src'),
    }),
    tailwindcss(),
  ],
  // `electrobun/...` from the SDK Hutch projects (moon task kontor:prepare), as Electrobun's docs
  // say for external bundlers (guides/project-ownership). `tsconfigPaths`: the app's own import
  // paths (`@kontor/icons`) come from its tsconfig, one place.
  resolve: {
    alias: electrobunViteAliases(join(import.meta.dirname, '../../.hutch/devkit')),
    tsconfigPaths: true,
  },
  // The port the main process loads in development (reason: main/dev-server.ts).
  server: { port: DEV_SERVER_PORT, strictPort: true },
  // One config for app and tests: Vitest reads this file when there is no vitest.config.
  test: {
    // Happy-dom: the app runs only in a browser window (no SSR), so a DOM stand-in fits; the
    // plugin docs list it as untested, it was chosen over jsdom after the specs passed here.
    environment: 'happy-dom',
    // The page's and the shared code's specs: main/ has Bun tests of its own (moon task test-main).
    include: ['src/**/*.spec.ts', 'shared/**/*.spec.ts'],
    setupFiles: ['src/test-setup.ts'],
  },
  // Sp00ky's workers import modules, so they are bundled as ES modules (Vite's default is IIFE).
  worker: { format: 'es' },
} satisfies ViteUserConfig;
