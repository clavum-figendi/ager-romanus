// Run browser suites against an installed Chrome instead of Playwright's download:
//   CHROME_PATH=/usr/bin/google-chrome node --import ./tools/playwright-system-chrome.mjs tests/layout.browser.mjs
import pw from 'playwright';
const executablePath = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const launch = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = (options = {}) => launch({ ...options, executablePath, args: [...(options.args || []), '--no-sandbox'],
  ignoreDefaultArgs: ['--hide-scrollbars'] }); // a desktop shows its scrollbars, and they take room
