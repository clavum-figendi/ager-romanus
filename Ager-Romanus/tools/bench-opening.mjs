// With a local game server running, time the same starts on two branches.
// GAME_URL=http://127.0.0.1:4173 node tools/bench-opening.mjs agyrium sinope tarraco
// For a paired comparison also set BASE_URL to the other checkout's server.
// Set SWIFTSHADER=1 to request Chromium's software renderer.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const towns = process.argv.slice(2);
if (!towns.length) towns.push('agyrium', 'sinope', 'tarraco');
const servers = [process.env.BASE_URL, process.env.GAME_URL || 'http://127.0.0.1:4173'].filter(Boolean);
const args = process.env.SWIFTSHADER === '1' ? ['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader'] : [];

async function timeOpening(url, town) {
  const browser = await chromium.launch({ args });
  try {
    const page = await browser.newPage({ viewport:{width:1366, height:768} });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url);
    await page.waitForFunction(() => !!window.__AGER__);
    await page.locator('[data-town=' + JSON.stringify(town) + ']').click();
    // Allow time for the painting to arrive, consistently on each version.
    await page.waitForTimeout(Number(process.env.LEAD_MS ?? 1500));
    const timings = await page.evaluate(async () => {
      const start = performance.now();
      let responsive, submitted, arrival, last = 0, worstGap = 0, gapsOver100 = 0;
      const observer = new MutationObserver(() => {
        if (!arrival && document.querySelector('dialog.arrival[open]')) arrival = Math.round(performance.now()-start);
      });
      observer.observe(document.body, { childList: true });
      document.querySelector('[data-action=new]').click();
      for (;;) {
        await new Promise(resolve => setTimeout(resolve, 16));
        const elapsed = Math.round(performance.now() - start);
        const gap = elapsed - last;
        worstGap = Math.max(worstGap, gap);
        if (gap > 100) gapsOver100++;
        last = elapsed;
        if (elapsed > 90000) throw new Error('No finished town after 90 seconds');
        if (!document.body.classList.contains('playing')) continue;
        const { frames, gpuFramesInFlight, mode } = __AGER__.graphics();
        if (mode !== 'webgl') throw new Error('The timing check requires WebGL');
        responsive ??= elapsed;
        if (frames) submitted ??= elapsed;
        if (frames && !gpuFramesInFlight) {
          observer.disconnect();
          const { quality, budget, bufferWidth, bufferHeight, triangles, drawCalls } = __AGER__.graphics();
          return { arrival, responsive, submitted, finished: elapsed, worstGap, gapsOver100, quality, budget, bufferWidth, bufferHeight, triangles, drawCalls };
        }
      }
    });
    const opening = await page.evaluate(() => {
      const world = __AGER__.snapshot();
      return { year: world.startYearBCE, government: world.constitution?.id, seed: world.seed };
    });
    assert.deepEqual(errors, []);
    return { ...opening, ...timings };
  } finally { await browser.close(); }
}

console.log('Milliseconds after Begin. Worst gap includes the 16ms polling interval. Arrival = briefing in DOM. Responsive = first timer in play. Submitted = first town frame. Finished = no frame in flight.');
for (const [i,town] of towns.entries()) {
  // Alternate which checkout runs first. Every sample gets a fresh browser.
  for (const url of i % 2 ? [...servers].reverse() : servers) {
    console.log(town, url, await timeOpening(url, town));
  }
}
