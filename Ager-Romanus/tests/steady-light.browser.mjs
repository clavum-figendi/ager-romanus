// A chip that takes long over a town keeps its picture while the hours go by, and that picture is shown under the light of the
// hour all the same: never one of the night by day, nor one of the day lightened for a night. And a phone's browser that builds
// one program after the other begins with the simple town, which has the same hours.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), url = process.env.GAME_URL || 'http://127.0.0.1:4173', middle = list => list.sort((a, b) => a - b)[list.length >> 1];
/** A phone's chip by name; `parallel` tells whether its browser builds programs side by side. */
const chip = parallel => {
  // Emulate a phone's response to the performance probe too. Software Chromium
  // can reject the fast path even when given the phone's GPU name below.
  const canvas = HTMLCanvasElement.prototype, get = canvas.getContext;
  canvas.getContext = function (type, options, ...rest) {
    if (type === 'webgl2' && options?.failIfMajorPerformanceCaveat) {
      if (this.dataset.unaided) return null;
      return get.call(this, type, { ...options, failIfMajorPerformanceCaveat: false }, ...rest);
    }
    return get.call(this, type, options, ...rest);
  };
  const P = WebGL2RenderingContext.prototype, { getParameter, getExtension, getProgramParameter } = P; P.getParameter = function (p) { return p === 0x9246 ? 'Mali-G78' : p === 0x9245 ? 'ARM' : getParameter.call(this, p); }; P.getExtension = function (name) { return name !== 'KHR_parallel_shader_compile' ? getExtension.call(this, name) : parallel ? { COMPLETION_STATUS_KHR: 0x91B1 } : null; }; P.getProgramParameter = function (program, p) { return p === 0x91B1 || getProgramParameter.call(this, program, p); }; localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: false, audio: false, coram: false, daySeconds: 10 })); };
try {
  for (const [parallel, budget] of [[true, 'high'], [false, 'economy']]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), faults = []; page.on('pageerror', e => faults.push(e.message)); page.setDefaultTimeout(120000); await page.addInitScript(chip, parallel);
    await page.goto(url); await page.waitForFunction(() => window.__PLAY__); await page.evaluate(async () => { const { startCampaign } = await import('/src/new-campaign.js'); __PLAY__.start(startCampaign('cosa-218', { seed: 240 })); }); await page.waitForFunction(() => !document.querySelector('#opening-vista')); await page.waitForTimeout(2500);
    assert.equal(await page.evaluate(() => __RENDERER__.budget), budget);
    // The town is drawn anew only every half minute, and measured as soon as a picture of it is finished.
    await page.evaluate(() => {
      const r = __RENDERER__, small = Object.assign(document.createElement('canvas'), { width: 24, height: 36 }), g = small.getContext('2d', { willReadFrequently: true }), draw = r.draw; Object.defineProperty(Object.getPrototypeOf(r.pace), 'lag', { configurable: true, get: () => 30000 }); let last = 0; globalThis.__seen = [];
      r.draw = function (...a) { const out = draw.apply(this, a), now = performance.now(); if (now - last > 150 && this.sent?.shown) { last = now; const c = this.canvas; g.drawImage(c, c.width * .05, c.height * .32, c.width * .65, c.height * .5, 0, 0, 24, 36); const d = g.getImageData(0, 0, 24, 36).data, l = []; for (let i = 0; i < d.length; i += 4) l.push(.2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]); l.sort((a, b) => a - b); __seen.push([this.lightPhase(), l[l.length >> 1]]); } return out; };
    });
    for (const [view, least] of [['city', 100], ['hinterland', 78]]) {
      await page.locator(`.scales [data-view-level="${view}"]`).click(); await page.waitForFunction(() => !__RENDERER__.rig.flight); await page.waitForTimeout(3500); await page.evaluate(() => { __seen.length = 0; });
      if (await page.evaluate(() => __RENDERER__.paused)) await page.locator('#pause').click();
      // The simulation limits catch-up on a slow chip. Even 24 seconds of
      // wall time may still be afternoon. Observe a whole cycle in each view.
      await page.waitForTimeout(24000);
      await page.waitForFunction(() => {
        let span = 0;
        for (let i = 1; i < __seen.length; i++)
          span += (__seen[i][0] - __seen[i - 1][0] + 1) % 1;
        return span >= 1;
      });
      if (!await page.evaluate(() => __RENDERER__.paused)) await page.locator('#pause').click();
      const seen = await page.evaluate(() => __seen), at = (from, to) => seen.filter(([phase]) => phase >= from && phase <= to).map(([, light]) => light), noon = at(.3, .6), night = at(.86, .98), told = `${budget} ${view}: ${seen.map(([p, l]) => `${p.toFixed(2)}:${Math.round(l)}`).join(' ')}`;
      assert.ok(noon.length > 4 && night.length > 1, told); const [day, dark] = [middle(noon), middle(night)];
      assert.ok(day >= least && day < 190, `${Math.round(day)} by day, ${told}`); assert.ok(noon.at(0) > day * .8 && noon.at(-1) < day * 1.25, `one noon like another, ${told}`); assert.ok(dark < day * .9 && dark > 50, `${Math.round(dark)} by night, ${told}`); assert.ok(Math.min(...seen.map(([, light]) => light)) > 45, told);
    }
    if (parallel) {
      // A previous software fallback cannot reduce a new canvas's budget.
      const budgets = await page.evaluate(async () => {
        const { Renderer } = await import('/src/scene-renderer.js');
        return [true, false].map(slow => {
          const canvas = document.createElement('canvas');
          if (slow) canvas.dataset.unaided = 'true';
          const renderer = new Renderer(canvas);
          try { return [renderer.software, renderer.budget]; }
          finally { renderer.destroy(); }
        });
      });
      assert.deepEqual(budgets, [[true, 'economy'], [false, 'high']]);
    }
    assert.deepEqual(faults, []); await page.close();
  }
  console.log('steady light: a town that is drawn seldom has the light of every hour, in the rich picture and in the simple one');
} finally { await browser.close(); }
