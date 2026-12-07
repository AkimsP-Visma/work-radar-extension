// Renders the README screenshots from the real dashboard and popup, fed with docs/preview/sample-data.ts.
// Run with `npm run screenshots` after changing the UI; set CHROME_PATH to use a browser that is not found below.
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const run = promisify(execFile);

const REPOSITORY_ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUTPUT_DIRECTORY = fileURLToPath(new URL('./screenshots/', import.meta.url));
const PORT = 5199;
const PIXEL_RATIO = 2;
const DARK_COLOR_SCHEME = 0;
// Gives the page time to open storage, seal the sample tokens and draw before the picture is taken.
const SETTLE_MILLISECONDS = 4000;

const SCREENSHOTS = [
  { page: 'dashboard', width: 1480, height: 830 },
  // The popup is 320px wide plus its 16px side padding.
  { page: 'popup', width: 352, height: 235 },
];

const BROWSER_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];

const findBrowser = () => {
  const browser = BROWSER_CANDIDATES.find((candidate) => candidate && existsSync(candidate));
  if (!browser) throw new Error('No Chrome or Edge found. Set CHROME_PATH to its executable.');
  return browser;
};

// A profile of its own, because the default one is locked while the user's own browser is open.
// Asynchronous on purpose: the dev server runs in this process and must answer the browser while it works.
const capture = async (browser, profileDirectory, { page, width, height }) => {
  const file = `${OUTPUT_DIRECTORY}${page}.png`;
  await run(browser, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    `--user-data-dir=${profileDirectory}`,
    `--force-device-scale-factor=${PIXEL_RATIO}`,
    `--blink-settings=preferredColorScheme=${DARK_COLOR_SCHEME}`,
    `--window-size=${width},${height}`,
    `--virtual-time-budget=${SETTLE_MILLISECONDS}`,
    `--screenshot=${file}`,
    `http://localhost:${PORT}/docs/preview/index.html?page=${page}`,
  ]);
  console.log(`Wrote ${file}`);
};

mkdirSync(OUTPUT_DIRECTORY, { recursive: true });
const browser = findBrowser();
const profileDirectory = mkdtempSync(join(tmpdir(), 'work-radar-screenshots-'));
const server = await createServer({ root: REPOSITORY_ROOT, logLevel: 'error', server: { port: PORT, strictPort: true } });
await server.listen();
try {
  for (const screenshot of SCREENSHOTS) await capture(browser, profileDirectory, screenshot);
} finally {
  await server.close();
  rmSync(profileDirectory, { recursive: true, force: true });
}
