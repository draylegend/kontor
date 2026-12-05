// At the repo root, not in apps/desktop: Hutch writes `.hutch/` and `.cottontail-tmp/` next to this
// file and builds only into folders inside its own (reason: AGENTS.md, Stack).

// The SDK (with this type) comes from Hutch, not node_modules: made by moon task desktop:prepare.
import type { ElectrobunConfig } from './.hutch/devkit/api/config/ElectrobunConfig.ts';
import pkg from './package.json' with { type: 'json' };

export default {
  app: {
    // Reverse domain of the homepage: kontor.draylegend.dev -> dev.draylegend.kontor.
    identifier: new URL(pkg.homepage).hostname.split('.').toReversed().join('.'),
    name: pkg.name,
    version: '0.0.1',
  },
  build: {
    artifactFolder: 'dist/electrobun/artifacts',
    buildFolder: 'dist/electrobun/build',
    bun: { entrypoint: 'apps/desktop/main/index.ts' },
    // The Angular build (desktop:build) becomes the window's page.
    copy: {
      'dist/apps/desktop/assets': 'views/mainview/assets',
      'dist/apps/desktop/index.html': 'views/mainview/index.html',
    },
    // System webview only (WebView2 on Windows): no bundled Chromium, a much smaller app.
    linux: { bundleCEF: false },
    mac: { bundleCEF: false },
    mainProcess: 'bun',
    win: { bundleCEF: false },
  },
} satisfies ElectrobunConfig;
