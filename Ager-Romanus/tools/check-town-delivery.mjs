// Run against a staged hosted copy. Keep the actual model pack pending,
// drop the request, then retry it without leaving the campaign.
import {chromium} from 'playwright';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {models} from '../assets/0ad/converted/pack.js';
import {takeModels} from './lean-media.mjs';

let pack;
takeModels(await readFile(new URL('../assets/0ad/converted/pack.js',import.meta.url),'utf8'), models, bytes => {
  pack = createHash('sha256').update(bytes).digest('hex').slice(0,16) + '.bin';
});
const browser = await chromium.launch({args:process.env.SWIFTSHADER ? ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] : []});
try {
  const page = await browser.newPage({viewport:{width:1280,height:800}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(60000);
  await page.addInitScript(()=>localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({guide:false,audio:false})));
  let pending;
  await page.route('**/play/' + pack, route => { pending = route; }, {times:1});
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4271', {waitUntil:'domcontentloaded'});
  const click = selector => page.locator(selector).first().click();
  await click('[data-town=sinope]');
  await click('[data-action=new]');
  await click('.arrival .hearing-link');
  await click('[data-hear="0"]');
  await click('.hearing [data-clock=next]');
  await click('.hearing [data-leave]');
  const state = () => page.evaluate(()=>__AGER__.hash());
  const before = await state();
  assert.equal(await page.evaluate(()=>__AGER__.clock().day), 1);
  assert.equal(await page.evaluate(()=>__AGER__.graphics().frames), 0);
  assert.ok(pending, 'expected a request for the hosted model pack');
  await pending.abort();
  await click('#opening-vista > button');
  await page.waitForFunction(()=>{
    const g=__AGER__.graphics();
    return g.mode==='webgl' && g.frames && g.artReady && !g.gpuFramesInFlight && !document.getElementById('opening-vista');
  });
  assert.equal(await state(), before);
  assert.deepEqual(errors,[]);
  console.log('PASS Hearing and tomorrow during a stalled download, then recovery in the same campaign.');
} finally { await browser.close(); }
