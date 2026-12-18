import type { ElectrobunConfig } from 'electrobun';

import { version } from './package.json';

export default {
  app: { name: 'Kontor', identifier: 'dev.draylegend.kontor', version },
  build: {
    mainProcess: 'bun',
    buildFolder: 'dist/electrobun/build',
    artifactFolder: 'dist/electrobun/artifacts',
    bun: { entrypoint: 'apps/desktop/src/main.ts' },
    // The Angular view; the dev build loads it from the Vite dev server, but the copy must exist.
    copy: { 'dist/apps/web': 'views/app' },
  },
} satisfies ElectrobunConfig;
