import { ngp } from '@push-based/vite-plugin-ngp';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  root: import.meta.dirname,
  // Relative URLs: Electrobun serves the build from views://app/.
  base: './',
  plugins: [tailwindcss(), ngp()],
  // Electrobun 2 keeps its SDK in .hutch/devkit (fetched by `bun run dev`); the npm package only throws.
  resolve: {
    alias: { 'electrobun/view': `${import.meta.dirname}/../../.hutch/devkit/api/browser/index.ts` },
  },
  // Outside root, so Vite needs emptyOutDir to clear it.
  build: { outDir: '../../dist/apps/web', emptyOutDir: true },
  // apps/desktop/src/main.ts loads Vite's default port in dev; fail rather than move to another.
  server: { host: 'localhost', strictPort: true },
});
