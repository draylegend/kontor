import { BrowserWindow } from 'electrobun/main';

const WIDTH = 1200;
const HEIGHT = 800;

// `views://` serves the files copied by electrobun.config.ts.
const window = new BrowserWindow({
  frame: { height: HEIGHT, width: WIDTH },
  title: 'Kontor',
  url: 'views://mainview/index.html',
});
window.focus();
