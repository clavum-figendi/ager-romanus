// The town that stands still is drawn once and kept (scene-lighting.js). Run a source server on :4173, then
// node tests/kept-town.browser.mjs. It must look as it does when drawn whole, stay through every change of level and size,
// and not be drawn again for people who walk.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true, args: ['--enable-webgl', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 600 } }), errors = []; page.setDefaultTimeout(120000);
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' || /GL_INVALID|incomplete/i.test(m.text())) errors.push(m.text()); });
  await page.route('**/kept-harness', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Kept town</title>' })); await page.route('**/favicon.ico', route => route.fulfill({ status: 204, body: '' }));
  await page.goto('http://127.0.0.1:4173/kept-harness');
  await page.setContent('<html><head><script type="importmap">{"imports":{"fflate":"/vendor/fflate.js","three":"/vendor/three.module.js"}}</script></head><body style="margin:0"><canvas id="world" style="position:absolute;inset:0;width:900px;height:600px;display:block"></canvas></body></html>');
  await page.evaluate(async () => {
    const [{ Renderer }, { startCampaign }, { getBuildings }] = await Promise.all([import('/src/scene-renderer.js'), import('/tools/start-campaign.mjs').catch(() => ({})), import('/src/content.js')]);
    const { createWorld } = await import('/src/sim.js'), world = startCampaign ? startCampaign('tarraco-218', { seed: 240, era: 0 }) : createWorld(240);
    const r = window.r = new Renderer(document.querySelector('canvas')); r.setDefinitions(getBuildings(world)); r.setWorld(world); await r.prepare(); r.setWorld(world); await r.artReady;
    // Only what is asked for here is drawn, and the level is changed by hand.
    cancelAnimationFrame(r.raf); r.scheduleFrame = () => {}; r.raf = null; r.pace.done = r.pace.sliced = () => {};
    const sheet = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), idle = window.idle = async () => { while (!r.gpuReady()) await new Promise(f => setTimeout(f, 5)); };
    const read = window.read = () => { sheet.canvas.width = 300; sheet.canvas.height = 200; sheet.drawImage(r.canvas, 0, 0, 300, 200); return sheet.getImageData(0, 0, 300, 200).data; };
    window.settle = () => new Promise(f => setTimeout(f, 180));
    window.drawn = async (whole = false) => { await idle(); if (whole) r.drawPicture(); else { r.dirty = true; r.draw(); } const seen = read(); await idle(); return seen; };
    window.figures = async () => { await idle(); r.touch(); r.draw(); const seen = read(); await idle(); return seen; };
    window.apart = (a, b) => { let sum = 0; for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]); return sum / a.length; };
    window.variety = a => { let mean = 0, off = 0; for (let i = 1; i < a.length; i += 4) mean += a[i] * 4 / a.length; for (let i = 1; i < a.length; i += 4) off += Math.abs(a[i] - mean) * 4 / a.length; return off; };
  });
  for (const level of [1, 2, 3, 4, 2, 1]) {
    const seen = await page.evaluate(async level => {
      r.pace.move(level); await settle(); await drawn(); await settle(); const kept = await drawn(), whole = await drawn(true), before = await drawn(), towns = r.diagnostics().towns;
      const again = await figures(), still = r.diagnostics().towns - towns; r.orbitTo(r.yaw + .02, r.pitch); const gliding = await figures(), owed = r._dirty; r.orbitTo(r.yaw - .02, r.pitch); await figures(); await settle(); const back = await figures();
      return { level: r.diagnostics().level, width: r.canvas.width, variety: variety(kept), toWhole: apart(kept, whole), toItself: apart(before, again), still, gliding: variety(gliding), owed, back: apart(back, again) };
    }, level);
    console.log(JSON.stringify(seen)); assert.equal(seen.level, level);
    assert.ok(seen.variety > 12 && seen.gliding > 12, `the town is in the picture at level ${level}, at rest and on the move`);
    assert.ok(seen.toWhole < 6, `level ${level}: the kept town looks as the whole one does (${seen.toWhole.toFixed(2)})`);
    assert.ok(seen.toItself < .5 && seen.still === 0, `level ${level}: a picture of the figures does not draw the town again`);
    assert.equal(seen.owed, true, 'a coarse picture is followed by a fine one'); assert.ok(seen.back < 1.5, `level ${level}: back where it was, the town is as it was (${seen.back.toFixed(2)})`);
  }
  // A map that is moved a little shows the kept town at its new place; moved far or zoomed it is drawn anew, slice by slice, with a picture between them.
  const moved = await page.evaluate(async () => {
    const at = r.view(); r.pace.move(2); r.setView(at); await settle(); await drawn(); await settle(); const base = await drawn(), towns = r.diagnostics().towns;
    r.setView({ ...at, x: at.x + .4 }); const near = await figures(), kept = r.diagnostics().towns - towns, whole = await drawn(true), shift = apart(base, near), off = apart(near, whole);
    r.setView({ ...at, x: at.x + at.span * .5, span: at.span * .8 }); r.pace.slices = 9; let turns = 0, from = r.diagnostics().towns, least = Infinity;
    while (r.diagnostics().towns === from && turns < 60) { await idle(); r.touch(); r.draw(performance.now(), true); least = Math.min(least, variety(read())); turns++; }
    await settle(); await drawn(); r.setView(at); await settle(); await drawn(); await settle(); return { kept, shift, off, turns, least, back: apart(base, await drawn()) };
  });
  console.log(JSON.stringify(moved)); assert.equal(moved.kept, 0, 'a small move does not draw the town again'); assert.ok(moved.off < 7 && moved.shift > moved.off, `the moved town lies where it belongs (${moved.off.toFixed(2)}, a still one is ${moved.shift.toFixed(2)} off)`);
  assert.ok(moved.turns > 3 && moved.turns < 60, `the town comes in slices (${moved.turns})`); assert.ok(moved.least > 8, 'and the screen is never empty meanwhile'); assert.ok(moved.back < 1.5);
  // Another size, then the street and back: the storage of every target follows.
  const after = await page.evaluate(async () => { r.canvas.style.width = '640px'; r.canvas.style.height = '420px'; r.resize(); await settle(); await drawn(); await settle(); const small = variety(await drawn()); const walked = r.enterWalk(), street = variety(await drawn()); r.leaveWalk(); await settle(); await drawn(); await settle(); return { small, walked, street, map: variety(await drawn()) }; });
  console.log(JSON.stringify(after)); assert.ok(after.small > 12 && after.walked && after.street > 12 && after.map > 12);
  assert.deepEqual(errors, []); console.log('PASS kept town');
} finally { await browser.close(); }
