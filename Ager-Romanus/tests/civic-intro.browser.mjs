import { ungoverned } from './helpers/free-page.mjs';
import {openOffline,fixtureNavigation} from './helpers/offline.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {frontierContent} from '../src/frontier-cities.js';
import {bundledContent} from '../src/bundled-content.js';
import {pickCampaign} from './helpers/welcome.mjs';
const out=process.env.CIVIC_OUTPUT||'artifacts/civic-intro';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-gpu']});
try{
 const results=[];
 for(const scenario of Object.keys(frontierContent(bundledContent()).scenarios)){
  const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[],network=[];
  page.on('pageerror',e=>errors.push(e.message));const fixtureURL=pathToFileURL(resolve(process.env.OFFLINE_CANDIDATE||'dist/Ager Romanus.html')).href;
  page.on('request',r=>{if(/^https?:/.test(r.url()) && !fixtureNavigation(r,fixtureURL))network.push(r.url());});
  await openOffline(page,fixtureURL,{waitUntil:'domcontentloaded',timeout:90000});
  await pickCampaign(page,scenario);await ungoverned(page);await page.locator('[data-action="new"]').click();
  const intro=page.locator('dialog.campaign-briefing');await intro.waitFor();assert.ok((await intro.locator('h1').textContent()).length>5);
  assert.equal(await intro.locator('.briefing-cards p').count(),3);if(scenario==='sicily-agyrium')assert.match(await intro.textContent(),/Syracuse/);
  await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.closest('dialog')!==null),true);
  if(scenario==='colony')await page.screenshot({path:out+'/introduction.png'});
  await intro.getByRole('button',{name:/^Enter /}).click();await intro.waitFor({state:'detached'});
  const options=await page.evaluate(()=>__AGER__.snapshot().options);assert.equal(options.scenario,scenario);
  if(['colony','sicily-agyrium'].includes(scenario)){
   assert.equal(options.populationRevision,'legal-populations-v1');
   const population=page.locator('#modal-body');
   if(scenario==='colony'){
    await page.locator('.rail [data-panel="people"]').click();
    await population.getByRole('button',{name:'Household registers'}).click();
   }else await population.locator('#provincial-mandate').waitFor();
   for(const term of ['Peregrine working households','Enslaved people','Freedmen and freedwomen'])assert.ok((await population.textContent()).includes(term),term);
   await page.keyboard.press('Escape');
   const rural=page.locator('[data-view-level="hinterland"]').first();
   await rural.click();await page.locator('canvas#hinterland').waitFor();
   assert.equal(await page.locator('[data-view-level="world"]').first().isDisabled(),false);
   await page.screenshot({path:`${out}/${scenario}-hinterland.png`});
  }
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);results.push({scenario,populationRevision:options.populationRevision??null,passed:true});await page.close();
 }
 await writeFile(out+'/receipt.json',JSON.stringify({passed:true,results},null,2));console.log('Civic introduction PASS: all six offline campaigns, focus containment, correct context, no network/page errors.');
}finally{await browser.close();}
