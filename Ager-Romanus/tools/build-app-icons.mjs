// The pictures by which a phone knows the game: the emblem of the title page (index.html) on a dark ground.
// Android cuts the last to a shape of its own, so there the emblem keeps to the middle.
//   node tools/build-app-icons.mjs
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = new URL('../', import.meta.url), into = new URL('assets/app/', root), [emblem] = (await readFile(new URL('index.html', root), 'utf8')).match(/<svg viewBox="0 0 80 68"[\s\S]*?<\/svg>/);
await mkdir(into, { recursive: true });
const browser = await chromium.launch(), page = await browser.newPage();
for (const [name, side, share, corner] of [['icon-192', 192, 82, 22], ['icon-512', 512, 82, 22], ['icon-maskable-512', 512, 66, 0]]) {
  await page.setViewportSize({ width: side, height: side });
  await page.setContent(`<style>body{margin:0}main{height:100vh;display:grid;place-items:center;border-radius:${corner}%;color:#f0d38c;background:#35201a}svg{width:${share}%}</style><main>${emblem}</main>`);
  await page.screenshot({ path: fileURLToPath(new URL(`${name}.png`, into)), omitBackground: true });
}
await browser.close();
