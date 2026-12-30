import { ungoverned } from './helpers/free-page.mjs';
import {openOffline} from './helpers/offline.mjs';
// Exact built artifact, all shipped campaigns, no network or server.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {bundledContent} from '../src/bundled-content.js';
import {frontierContent} from '../src/frontier-cities.js';
import {expandedContent} from '../src/expansion.js';
import {pickCampaign,campaignIds,openCompat} from './helpers/welcome.mjs';
const candidate=resolve(process.env.OFFLINE_CANDIDATE||'dist/Ager Romanus.html');
const out=resolve(process.env.CAMPAIGN_OUTPUT||'artifacts/campaigns');await mkdir(out,{recursive:true});
// Match ContentController.campaignCatalog, not the frozen four-campaign base.
const expected=Object.keys(expandedContent(frontierContent(bundledContent())).scenarios).sort(),results=[],network=[],errors=[];
assert.equal(expected.length,27,"every shipped campaign remains independently selectable");
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
try{
 for(const id of expected){
  const context=await browser.newContext({viewport:{width:1280,height:900},offline:true});
  await context.route(/^https?:/,r=>{network.push(r.request().url());return r.abort();});
  await context.addInitScript(()=>{if(!localStorage.getItem('ager-romanus.settings.v1'))localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({audio:false,graphicsQuality:'canvas'}));});
  const page=await context.newPage();page.on('pageerror',e=>errors.push({id,message:e.message}));
  await openOffline(page,pathToFileURL(candidate).href,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__AGER__);
  assert.deepEqual((await campaignIds(page)).filter(id=>id!=='generated-colony').sort(),expected);
  assert.equal(await page.locator('#rules-mode').inputValue(),'living');assert.equal(await (await openCompat(page)).locator('#contract-revision').inputValue(),'contracts-v1');
  await pickCampaign(page,id);await ungoverned(page);await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();await page.locator('#welcome').waitFor({state:'hidden'});
  const initial=await page.evaluate(()=>({options:__AGER__.snapshot().options,hash:__AGER__.hash(),width:__AGER__.snapshot().map.width,contentHash:__AGER__.snapshot().contentHash,coverage:__AGER__.snapshot().content.scenarioContracts}));
  assert.equal(initial.options.scenario,id);assert.equal(initial.options.rules,'living');assert.equal(initial.options.contractRevision,'contracts-v1');
  assert.equal(initial.options.fiscalRevision,'upkeep-v2',id+' starts with the current public accounts');
  if(id==='sicily-agyrium'){assert.equal(initial.coverage[id].revision,'coverage-v1');assert.equal(await page.locator('[data-view-level="world"]').isDisabled(),false);}
  if(await page.locator('#modal').isVisible())await page.keyboard.press('Escape');
  await page.locator('[data-panel="settings"]').first().click();await page.locator('[data-action="save"]').click();const hash=await page.evaluate(()=>__AGER__.hash());
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-action="continue"]').click();await page.locator('#welcome').waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);
  await page.screenshot({path:resolve(out,id+'.png')});
  results.push({id,options:initial.options,mapWidth:initial.width,contentHash:initial.contentHash,saveReloadHash:hash,status:'PASS'});
  await context.close();await writeFile(resolve(out,'receipt.json'),JSON.stringify({candidate,sha256:createHash('sha256').update(await readFile(candidate)).digest('hex'),browser:browser.version(),expected,results,network,errors,complete:results.length===expected.length},null,2));
 }
 assert.equal(results.length,expected.length);assert.deepEqual(network,[]);assert.deepEqual(errors,[]);console.log('PASS all '+results.length+' campaigns in identical offline HTML, contracts-v1 defaults, real UI selection, save/reload identity, no HTTP/page errors');
}finally{await browser.close();}
