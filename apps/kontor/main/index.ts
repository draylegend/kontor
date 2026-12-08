import { BrowserView, BrowserWindow, Updater, Utils } from 'electrobun/main';

import { DEV_SERVER_URL } from './dev-server.ts';
import {
  cancelGmailConnect,
  connectGmail,
  disconnectGmail,
  isGmailConnected,
} from './gmail/sign-in.ts';
import { GmailSync } from './gmail/sync.ts';
import type { WindowSchema } from './window-schema.ts';

const WIDTH = 1200;
const HEIGHT = 800;
// Vite starts next to the app (moon task kontor:desktop) and may not answer yet: retry for 30 s,
// since a cold start took ~9 s on Windows (`VITE ready in 8928 ms`) and 5 s loaded the old build.
const TRIES = 120;
const RETRY_MS = 250;
// `views://` serves the files copied by electrobun.config.ts.
const BUILT_URL = 'views://mainview/index.html';

const isUp = async (url: string): Promise<boolean> => {
  try {
    await fetch(url, { method: 'HEAD' });
    return true;
  } catch {
    return false;
  }
};

// Polls one try after another (a retry waits for the previous answer).
const waitForDevServer = async (triesLeft: number): Promise<boolean> => {
  if (await isUp(DEV_SERVER_URL)) {
    return true;
  }
  if (triesLeft <= 1) {
    return false;
  }
  await Bun.sleep(RETRY_MS);
  return waitForDevServer(triesLeft - 1);
};

// Moon task kontor:desktop loads the Vite dev server, so changes show without a rebuild;
// kontor:desktop-preview loads the copied build at once. Release builds never use the dev
// server, whatever the env says.
const mainViewUrl = async (): Promise<string> => {
  if (
    Bun.env['DEV_SERVER'] === '1' &&
    (await Updater.localInfo.channel()) === 'dev' &&
    (await waitForDevServer(TRIES))
  ) {
    return DEV_SERVER_URL;
  }
  return BUILT_URL;
};

let windowReady = false;

const sync = new GmailSync(
  state => {
    if (windowReady) {
      rpc.send.gmailState(state);
    }
  },
  { isActive: () => windowReady && !window.isMinimized() },
);

// The page draws its own title bar and drives the window and Gmail sync through these requests.
const rpc = BrowserView.defineRPC<WindowSchema>({
  handlers: {
    requests: {
      cancelGmailConnect: () => {
        cancelGmailConnect();
      },
      close: () => {
        window.close();
      },
      connectGmail: async input => {
        await connectGmail(input, Utils.openExternal);
        return sync.start();
      },
      disconnectGmail: async () => {
        sync.stop();
        await disconnectGmail();
        return sync.state();
      },
      gmailConnected: isGmailConnected,
      gmailState: () => {
        const current = sync.state();
        if (!current.connected && current.mode === 'idle') {
          return sync.start();
        }
        return current;
      },
      minimize: () => {
        window.minimize();
      },
      platform: () => process.platform,
      refreshGmail: () => sync.refresh(),
      toggleMaximize: () => {
        if (window.isMaximized()) {
          window.unmaximize();
        } else {
          window.maximize();
        }
      },
    },
  },
});

const window = new BrowserWindow({
  frame: { height: HEIGHT, width: WIDTH },
  rpc,
  title: 'Kontor',
  // No system title bar; unlike `hidden`, Windows and Linux keep the resize handles (Electrobun
  // BrowserWindow.ts, titleBarStyle).
  titleBarStyle: 'hiddenInset',
  url: await mainViewUrl(),
});
windowReady = true;
// Also covers maximizing by the system (a double click, snapping), not only by the page.
window.on('resize', () => {
  rpc.send.maximized(window.isMaximized());
});
window.activate();
// Starts quiet background sync if Gmail was connected earlier; stays idle when unconfigured.
void sync.start();
