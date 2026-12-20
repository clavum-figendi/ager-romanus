import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createWorld,advance,saveWorld} from '../src/sim.js';
import {expandedContent} from '../src/expansion.js';
import {frontierContent} from '../src/frontier-cities.js';
import {bundledContent} from '../src/bundled-content.js';
const w=createWorld(240,{scenario:'colony',rules:'living',contractRevision:'contracts-v1', evidenceProfile:'mediterranean-v1', populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6',content:expandedContent(frontierContent(bundledContent()))});
// The fifth census and the final review fall on the same day.
advance(w,1799);
const b = await chromium.launch();
try {
  const p = await b.newPage();
  const errors = [];
  p.on('pageerror', err => errors.push(err.message));
  await p.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({
    graphicsQuality:'canvas',audio:false,guide:false,yearCards:true
  })));
  await p.goto(process.env.GAME_URL || 'http://127.0.0.1:4173');
  await p.locator('#import-file').setInputFiles({
    name:'closing.rsave',mimeType:'application/octet-stream',buffer:Buffer.from(saveWorld(w))
  });
  await p.waitForFunction(() => window.__AGER__?.snapshot()?.day === 1799);
  if (await p.locator('#modal').isVisible()) await p.keyboard.press('Escape');
  await p.click('[data-speed="80"]');
  await p.waitForSelector('[data-action="continue-town"]');
  assert.equal(await p.evaluate(() => __AGER__.snapshot().day),1800);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(450);
  assert.equal(await p.evaluate(() => __AGER__.snapshot().day),1800);
  await p.click('.rail [data-panel=goals]');
  await p.click('[data-action="continue-town"]');
  await p.waitForFunction(() => __AGER__.snapshot().day > 1800);
  assert.deepEqual(errors,[]);
} finally {
  await b.close();
}
