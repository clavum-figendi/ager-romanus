import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {openOffline} from './helpers/offline.mjs';
import {VECTORS,runVector} from '../tools/conformance.mjs';
import {saveWorld,stateHash,command,playReplay,exportReplay} from '../src/sim.js';
import {budgetLine} from '../src/civic-costs.js';

const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
try {
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.addInitScript(()=>localStorage.setItem('ager-romanus.settings.v1',
    JSON.stringify({guide:false,audio:false,graphicsQuality:'canvas'})));
  await openOffline(page,pathToFileURL(resolve('dist/Ager Romanus.html')).href);
  const {world}=runVector(VECTORS.find(v=>v.id==='upkeep-ostia'),{months:4});
  const initial=stateHash(world);
  await page.locator('#import-file').setInputFiles({
    name:'town.rsave',mimeType:'application/json',buffer:Buffer.from(saveWorld(world))
  });
  await page.waitForFunction(hash=>window.__AGER__?.hash()===hash,initial);
  await page.click('.rail [data-hub="council"]');
  await page.click('#hub-tabs [data-panel="economy"]');
  const rate=page.locator('#tax-rate'), forecast=page.locator('#tax-forecast');
  assert.equal(await forecast.innerText(),budgetLine(world));
  await rate.fill('');
  await page.click('[data-action="tax"]');
  assert.equal(await page.evaluate(()=>__AGER__.hash()),initial);
  await rate.fill('6');
  assert.equal(await forecast.innerText(),budgetLine(world,6));
  assert.equal(await page.evaluate(()=>__AGER__.hash()),initial);
  await page.click('[data-action="tax"]');
  assert.ok(command(world,{type:'tax',rate:6}).ok);
  await page.waitForFunction(hash=>__AGER__.hash()===hash,stateHash(world));
  await page.setViewportSize({width:390,height:844});
  await page.click('#modal-body [data-panel="council"]');
  assert.match(await page.locator('.petition-expiry').first().innerText(),/100 coins for urgent roof repairs/);
  await page.click('[data-choice="repair"]');
  const w=await page.evaluate(()=>__AGER__.snapshot());
  assert.equal(w.treasury,world.treasury-60);
  assert.equal(w.stats.emergencyPaid,0);
  assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
  assert.deepEqual(errors,[]);
  console.log('PASS tax preview, empty rate rejection, public accounts, mobile petition repair and replay');
} finally { await browser.close(); }
