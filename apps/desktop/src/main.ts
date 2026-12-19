import type { AppRpc } from '@kontor/rpc';
import { BrowserView } from 'electrobun/main/browser-view';
import { BrowserWindow } from 'electrobun/main/browser-window';
import { Updater } from 'electrobun/main/updater';

// The dev build loads the Vite dev server for live reload; every other build loads the bundled view.
const url =
  (await Updater.localInfo.channel()) === 'dev'
    ? 'http://localhost:5173'
    : 'views://app/index.html';

const rpc = BrowserView.defineRPC<AppRpc>({
  handlers: {
    requests: {
      // shortcut: a fixed list, the mailbox is not read yet; replace with watch() in the next step.
      connect: ({ user }) => [
        { uid: 1, from: user, subject: 'Hello from the stub', date: new Date().toISOString() },
      ],
    },
  },
});

// oxlint-disable-next-line no-new -- the window lives as long as the app; nothing holds the reference
new BrowserWindow({ title: 'Kontor', url, rpc });
