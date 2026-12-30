// Run browser suites against an installed Chrome instead of Playwright's download:
//   CHROME_PATH=/usr/bin/google-chrome node --import ./tools/playwright-system-chrome.mjs tests/layout.browser.mjs
import pw from 'playwright';
const executablePath = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const { chromium } = pw, launch = chromium.launch.bind(chromium), launchPersistentContext = chromium.launchPersistentContext.bind(chromium);
// A desktop shows its scrollbars, and they take room.
const installed = (options = {}) => ({ ...options, executablePath, args: [...(options.args || []), '--no-sandbox'], ignoreDefaultArgs: ['--hide-scrollbars'] });
chromium.launch = options => launch(installed(options));
chromium.launchPersistentContext = (folder, options) => launchPersistentContext(folder, installed(options));
