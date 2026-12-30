import { BrowserWindow } from 'electrobun/main/browser-window';
import { Updater } from 'electrobun/main/updater';

import { rpc } from './rpc';
import { controlWindow } from './window/control-window';

// The dev build loads the Vite dev server for live reload; every other build loads the bundled view.
const url =
  (await Updater.localInfo.channel()) === 'dev'
    ? 'http://localhost:5173'
    : 'views://app/index.html';

// The title bar is part of apps/web; hiddenInset keeps the edges that resize the window.
const window = new BrowserWindow({
  title: 'Kontor',
  titleBarStyle: 'hiddenInset',
  // Otherwise Windows shows white where the page is not drawn yet: blackboardsh/electrobun#484.
  transparent: process.platform === 'win32',
  url,
  rpc,
});
controlWindow(window, rpc);
