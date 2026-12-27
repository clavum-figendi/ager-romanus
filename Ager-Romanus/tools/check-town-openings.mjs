// Sweep the full year catalogue in one WebGL session, including every
// foundation. This deliberately exercises reuse, cancellation and retirement.
// GAME_URL=http://127.0.0.1:4173 node tools/check-town-openings.mjs
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {openingsFor} from '../src/campaign-years.js';
import {scenarios} from './start-campaign.mjs';

const list = openingsFor(scenarios);
const wanted = process.argv.slice(2);
const browser = await chromium.launch({args: process.env.SWIFTSHADER ? ['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader'] : []});
try {
  const page = await browser.newPage({viewport:{width:1024,height:720}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', m => { if (/GL_INVALID_|Shader Error/.test(m.text())) errors.push(m.text()); });
  page.on('dialog', d=>d.accept());
  page.setDefaultTimeout(90000);
  await page.addInitScript(()=>localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({guide:false,audio:false})));
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173');
  await page.waitForFunction(()=>!!window.__AGER__);
  const click = selector => page.locator(selector).first().evaluate(b=>b.click());
  let checked=0;
  for (const [index,entry] of list.entries()) {
    if (wanted.length && !wanted.includes(entry.id)) continue;
    const {id,year,charter} = entry;
    console.log('Opening', index+1, id, year);
    await click('#show-years');
    assert.equal(await page.locator('.year-results button').count(),list.length);
    await click('.year-results button[data-index="'+index+'"]');
    const before = await page.evaluate(()=>__AGER__.graphics().frames);
    await click('[data-action=new]');
    if (charter) {
      await page.waitForSelector('dialog.founding');
      if (await page.locator('[data-found=lots]').count()) await click('[data-found=lots]');
      await click('[data-found=found]');
    }
    await page.waitForSelector('dialog.arrival[open] .hearing-link');
    const current = await page.evaluate(()=>{
      const w=__AGER__.snapshot();
      return [w.constitution.id,w.startYearBCE,__AGER__.graphics().mode];
    });
    assert.deepEqual(current,[id,year,'webgl']);
    await page.waitForFunction(prev=>{
      const g = __AGER__.graphics();
      return g.frames > prev && g.artReady && !g.gpuFramesInFlight && !document.getElementById('opening-vista');
    },before);
    const g = await page.evaluate(()=>__AGER__.graphics());
    assert.ok(g.triangles>0 && g.drawCalls>0 && !g.contextLost);
    assert.deepEqual(g.art.errors,[]);
    assert.deepEqual(errors,[]);
    console.log('ok',id,year,g.triangles,'triangles',g.textures,'textures');
    checked++;
    await click('dialog.arrival .cta');
    await click('[data-action=game-menu]');
    await click('#modal-body [data-action=menu]');
  }
  assert.ok(checked);
  console.log('PASS',checked,'campaigns in one WebGL session');
} finally { await browser.close(); }
