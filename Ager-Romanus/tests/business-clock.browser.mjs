// A campaign that begins in the eastern Mediterranean. Change the seed after
// the title has prepared this town, then play two proceedings on one calendar.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { openOffline } from './helpers/offline.mjs';
import { answerTo, enter, pickCampaign, waitFor } from './helpers/welcome.mjs';
import { advance, command, saveWorld, stateHash } from '../src/sim.js';
import { inquestView } from '../src/polity/inquest.js';
import { rulings } from '../src/grain-case.js';
import { startCampaign } from '../src/new-campaign.js';

const browser = await chromium.launch();
const errors = [];
try {
  const page = await browser.newPage({viewport:{width:390,height:844}});
  page.on('pageerror', e => { errors.push(e.message); console.error(e); });
  await page.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1',
    JSON.stringify({graphicsQuality:'canvas', guide:false, audio:false})));
  if (process.env.GAME_URL) await page.goto(process.env.GAME_URL);
  else await openOffline(page, new URL('../dist/Ager Romanus.html',import.meta.url).href);
  await pickCampaign(page, 'sinope-45');
  await page.waitForTimeout(600);
  await page.locator('#seed').evaluate(input=>{ input.value='417'; });
  const click = selector => page.locator(selector).first().click();
  const clock = () => page.evaluate(() => __AGER__.clock());
  const open = name => page.evaluate(x => __AGER__.open(x),name);
  await click('[data-action=new]');
  await page.waitForSelector('dialog.arrival');
  assert.equal(await page.evaluate(()=>__AGER__.hash()),stateHash(startCampaign('sinope-45',{seed:417})));
  await enter(page);
  const came = await waitFor(page,'two-stories',40);
  assert.equal((await clock()).part,'Dawn');
  await click('#modal [data-clock=toggle]');
  const running = await clock();
  await page.waitForFunction(t=>__AGER__.clock().fraction>t,running.fraction);
  // The answer at the desk leads on to the hearing, on the same clock.
  await answerTo(page,'first').click();
  await page.waitForSelector('dialog.hearing[open]');
  assert.equal((await clock()).part,'Morning');
  assert.equal((await clock()).paused,false);
  await click('.hearing [data-leave]');
  await open('desk');
  assert.equal((await clock()).paused,false);
  await click('#modal [data-clock=toggle]');
  await click('#modal-body [data-action=inquest]');
  await click('[data-inquest=read-1]');
  assert.equal((await clock()).part,'Afternoon');
  await click('[data-inquest=read-2]');
  await click('[data-inquest=read-3]');
  assert.equal((await clock()).part,'Night');
  await click('[data-inquest=close]');
  await open('day');
  await click('#modal-body .hearing-link');
  assert.equal(await page.locator('dialog.hearing [aria-current]').textContent(),'Inquiry');
  assert.equal(await page.locator('[data-hear="0"]').getAttribute('aria-disabled'),'true');
  await click('.hearing [data-clock=next]');
  assert.equal((await clock()).day,came+1);
  assert.equal((await clock()).paused,true);
  await click('[data-hear="0"]');
  await click('[data-hear="0"]');
  const due = await page.evaluate(()=>__AGER__.snapshot().constitution.hearings[0].due);
  await click('.hearing [data-clock=toggle]');
  // A return while already reading updates the open leaf, without forced
  // pause or a second dialog. No user request to fast-forward was made.
  for (let i=came+1;i<due;i++) await click('.hearing [data-clock=next]');
  assert.equal(await page.locator('dialog.hearing[open]').count(),1);
  assert.equal(await page.locator('dialog.hearing [aria-current]').textContent(),'Return');
  assert.equal((await clock()).paused,false);
  await click('[data-hear="2"]');
  assert.equal((await clock()).part,'Morning');
  // The sale that somebody comes about is the one that opens, though the first was the last to be looked at.
  const later = startCampaign('sinope-45',{seed:417}), ask = order => assert.equal(command(later,{type:'polity.inquest',file:0,...order}).ok,true);
  const {cause,size} = inquestView(later).file;
  ask({act:'read',index:1}); ask({act:'judge',index:cause,amount:size*16,ruling:Object.keys(rulings[cause])[0]});
  for (let i=0;i<720 && !later.desk.cases.some(c=>c.kind==='missing-sack' && c.state!=='settled');i++) advance(later,1);
  await page.locator('#import-file').setInputFiles({name:'sale.rsave',mimeType:'application/json',buffer:Buffer.from(saveWorld(later))});
  await page.waitForFunction(day=>__AGER__.snapshot().day===day,later.day);
  await waitFor(page,'missing-sack',1);
  await answerTo(page,'look').evaluate(b=>{ for(let d=b.closest('details');d;d=d.parentElement.closest('details')) d.open=true; });
  await answerTo(page,'look').click();
  await page.waitForSelector('#inquest[open]');
  assert.equal(await page.locator('[data-inquest=file-1]').getAttribute('aria-pressed'),'true');
  assert.deepEqual(errors,[]);
  console.log('PASS Dispute, account, appointments, a live return on a shared day and the sale that somebody came about.');
} finally { await browser.close(); }
