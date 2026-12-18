import { ngp } from '@push-based/vite-plugin-ngp';
import { defineConfig } from 'vite';

export default defineConfig({
  root: import.meta.dirname,
  // Relative URLs: Electrobun serves the build from views://app/.
  base: './',
  plugins: [ngp()],
  // Outside root, so Vite needs emptyOutDir to clear it.
  build: { outDir: '../../dist/apps/web', emptyOutDir: true },
  // apps/desktop/src/main.ts loads Vite's default port in dev; fail rather than move to another.
  server: { host: 'localhost', strictPort: true },
});
