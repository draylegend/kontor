import { BrowserWindow } from 'electrobun/main/browser-window';
import { Updater } from 'electrobun/main/updater';

import { rpc } from './rpc';

// The dev build loads the Vite dev server for live reload; every other build loads the bundled view.
const url =
  (await Updater.localInfo.channel()) === 'dev'
    ? 'http://localhost:5173'
    : 'views://app/index.html';

// oxlint-disable-next-line no-new -- the window lives as long as the app; nothing holds the reference
new BrowserWindow({ title: 'Kontor', url, rpc });
