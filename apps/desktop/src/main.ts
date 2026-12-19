import type { AppRpc } from '@kontor/rpc';
import { BrowserView } from 'electrobun/main/browser-view';
import { BrowserWindow } from 'electrobun/main/browser-window';
import { Updater } from 'electrobun/main/updater';

// The dev build loads the Vite dev server for live reload; every other build loads the bundled view.
const url =
  (await Updater.localInfo.channel()) === 'dev'
    ? 'http://localhost:5173'
    : 'views://app/index.html';

const rpc = BrowserView.defineRPC<AppRpc>({ handlers: { requests: { ping: () => 'ok' } } });

// oxlint-disable-next-line no-new -- the window lives as long as the app; nothing holds the reference
new BrowserWindow({ title: 'Kontor', url, rpc });
