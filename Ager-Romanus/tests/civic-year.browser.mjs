import { ungoverned } from './helpers/free-page.mjs';
import {openOffline,fixtureNavigation} from './helpers/offline.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {pickCampaign} from './helpers/welcome.mjs';
import {advance,saveWorld,loadWorld,playReplay,exportReplay,stateHash} from '../src/sim.js';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
const errors=[],requests=[];
try{
 const page=await browser.newPage({offline:true,viewport:{width:1366,height:820}});
 page.setDefaultTimeout(45000);
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
 const fixtureURL=pathToFileURL(resolve(process.env.AR_GAME||'dist/Ager Romanus.html')).href;
  page.on('request',r=>{if(/^https?:/.test(r.url()) && !fixtureNavigation(r,fixtureURL))requests.push(r.url());});
 await page.addInitScript(()=>localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({guide:false,audio:false,graphicsQuality:'canvas'})));
 const shot=async label=>{if(process.env.AR_SHOTS)await page.screenshot({path:resolve(process.env.AR_SHOTS,label+'.png')});};
 const enter=async (id,layout)=>{
  await openOffline(page,fixtureURL);
  await pickCampaign(page,id);await ungoverned(page);await page.locator('[data-action="new"]').click();
  if(layout){
   await page.locator('[data-found="lots"]').click();
   await page.locator('#survey-site').selectOption(layout);
   if(await page.locator('[data-found="lots"]').count())await page.locator('[data-found="lots"]').click();
   await page.locator('[data-found="found"]').click();
  }
  await page.getByRole('button',{name:/^Enter /}).click();
  await page.waitForFunction(id=>window.__AGER__?.snapshot()?.options.scenario===id,id);
  if(await page.locator('#modal').isVisible())await page.keyboard.press('Escape');
 };
 const snap=()=>page.evaluate(()=>__AGER__.snapshot());
 const reload=async w=>{
  await page.locator('#import-file').setInputFiles({name:'case.rsave',mimeType:'application/json',buffer:Buffer.from(saveWorld(w))});
  await page.waitForFunction(day=>__AGER__.snapshot()?.day===day,w.day);
 };
 await enter('tarraco-218');
 assert.match(await page.locator('#office-chip').innerText(),/Review/);
 await page.locator('#purse').click();await page.locator('.rl-heir').waitFor();await shot('appointed-house');
 const displayed=await page.locator('#modal').innerText();
 assert.match(displayed,/Appointment at Tarraco/);
 assert.doesNotMatch(displayed,/candidates?|will stand|votes from its followers|name him to stand|stands for office|poll|named to stand/i);
 await page.keyboard.press('Escape');
 await page.locator('#office-chip').click();await page.locator('.command-review').waitFor();await shot('command-review');
 await page.keyboard.press('Escape');await page.evaluate(()=>__AGER__.open('realm:arms'));
 await page.locator('[data-formation="reserve"]').click();assert.equal((await snap()).civic.watch.formation,'reserve');
 await page.keyboard.press('Escape');
 const w=await snap();advance(w,20);await reload(w);await page.locator('#goals-card .story-link[data-panel=council]').click();await shot('first-hearing');
 await page.locator('[data-hearing="1"][data-choice="1"]').click();
 const next=await snap();assert.equal(next.grain,w.grain-320);await page.keyboard.press('Escape');
 advance(next,60);await reload(next);await page.locator('#goals-card .story-link[data-panel=council]').click();
 await page.locator('[data-hearing="2"][data-choice="2"]').click();
 const resolved=await snap();assert.deepEqual(resolved.civic.answers,[1,2]);
 assert.equal(stateHash(playReplay(exportReplay(resolved))),stateHash(resolved));
 console.log('PASS offline Tarraco: review instead of vote, standing order, two hearings, real debit, save/import and replay');
 for(const terrain of ['headland','vale','plain','ridge','classic']){
  await enter('generated-colony',terrain);const result=await snap();
  assert.equal(result.geography.atlasId,terrain==='classic'?'generated':'survey-'+terrain);
  assert.equal(stateHash(loadWorld(saveWorld(result))),stateHash(result));
  await shot('survey-'+terrain);console.log('PASS offline',terrain,result.map.width);
 }
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
}finally{await browser.close();}
