import { BrowserWindow, Updater } from 'electrobun/main';

import { DEV_SERVER_URL } from './dev-server.ts';

const WIDTH = 1200;
const HEIGHT = 800;
// Vite starts next to the app (moon task desktop:hmr) and may not answer yet: retry for 5 s.
const TRIES = 20;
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

// A dev build loads the Vite dev server when it runs, so changes show without a rebuild; else the
// copied build. Release builds never use the dev server.
const mainViewUrl = async (): Promise<string> => {
  if ((await Updater.localInfo.channel()) === 'dev' && (await waitForDevServer(TRIES))) {
    return DEV_SERVER_URL;
  }
  return BUILT_URL;
};

const window = new BrowserWindow({
  frame: { height: HEIGHT, width: WIDTH },
  title: 'Kontor',
  url: await mainViewUrl(),
});
window.activate();
