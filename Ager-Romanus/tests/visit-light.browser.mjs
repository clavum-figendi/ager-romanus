// A town that is visited is drawn by a second renderer. The light of the hour and the rock of the place are numbers that all
// renderers share (hour-tint.js, forge.js): the visitor sees the other town at the hour that it is at home, and whoever
// comes back finds his own town under its own light and on its own rock, though the clock stands.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 980, height: 650 } }), faults = [];
  page.setDefaultTimeout(240000);
  page.on('pageerror', e => faults.push(e.message));
  page.on('console', m => { if (/Shader Error|GL_INVALID|Street visit failed|Visit unavailable/.test(m.text())) faults.push(m.text().slice(0, 300)); });
  const stop = id => page.locator('[data-stop="' + id + '"]');
  // The rich town, whose painted surfaces are told the hour one by one, and the living day.
  await page.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: false, audio: false, coram: false, graphicsQuality: 'ultra', brightness: 1.35 })));
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173/');
  await page.waitForFunction(() => window.__PLAY__);
  await page.evaluate(async () => { const { startCampaign } = await import('/src/new-campaign.js'); __PLAY__.start(startCampaign('muranum-132', { seed: 240 })); });
  await page.waitForFunction(() => !document.querySelector('#opening-vista') && window.__RENDERER__?.villages?.seats?.length);
  assert.equal(await page.evaluate(() => __RENDERER__.budget), 'high');
  const shared = () => page.evaluate(async () => {
    const [{ hourTint, sunDirection }, { forgeGround }] = await Promise.all([import('/src/hour-tint.js'), import('/src/forge.js')]);
    return { tint: hourTint.value.toArray(), sun: sunDirection.value.toArray(), rock: forgeGround.uniforms.groundLayer.value[3] };
  });
  const near = (a, b, by = 1e-3) => a.every((v, i) => Math.abs(v - b[i]) < by);
  await page.evaluate(() => __AGER__.open('journeys'));
  const trip = page.locator('#modal details.pl-other').filter({ hasText: 'Leave for Copia' }).first();
  await trip.locator('summary').click();
  await trip.getByRole('button', { name: /Leave for Copia/ }).first().click();
  await stop('guide').waitFor(); await stop('leave').click();
  await page.evaluate(async () => { const w = __PLAY__.world, { advance } = await import('/src/sim.js'); advance(w, w.peers.visit.arrive - w.day); __AGER__.open('journeys'); });
  // Late in the third watch at home, on the day of arrival.
  await page.evaluate(() => __RENDERER__.setHour(.92));
  const night = await shared();
  assert.ok(night.tint[0] < .3 && night.tint[2] > night.tint[0], `a night at home: ${night.tint}`);
  await page.locator('#modal [data-action=abroad]').click();
  await stop('talk').waitFor();
  assert.match(await page.locator('.way-title').innerText(), /Copia/);
  // The other town is seen at the same hour, with the player's own brightness.
  const there = await page.evaluate(() => { const r = window.__AGER_VISIT__; return r && { phase: r.lightPhase(), brightness: r.brightness, night: r.hourLight.night }; });
  assert.ok(there, 'the renderer of the town visited can be asked');
  assert.ok(Math.abs(there.phase - .92) < 1e-6 && there.night > .5, `Copia by night: ${JSON.stringify(there)}`);
  assert.equal(there.brightness, 1.35);
  const abroad = await shared();
  // Copia lies a little to the south of Muranum, and has its own sky.
  assert.ok(near(abroad.tint, night.tint, .05), `the same hour abroad: ${abroad.tint} beside ${night.tint}`);
  await stop('leave').click();
  await page.waitForFunction(() => !document.body.classList.contains('staged') && __RENDERER__.visible && !window.__AGER_VISIT__);
  await page.waitForFunction(() => __RENDERER__.frames > 0 && !__RENDERER__.dirty);
  const home = await shared();
  assert.ok(near(home.tint, night.tint), `the night is the town's own again: ${home.tint} beside ${night.tint}`);
  assert.ok(near(home.sun, night.sun), `and so is its sun: ${home.sun} beside ${night.sun}`);
  assert.equal(home.rock, night.rock, 'and its rock');
  assert.deepEqual(faults, []);
  console.log('visit light: a town visited has the hour of home, and home has its own light and rock again');
} finally { await browser.close(); }
