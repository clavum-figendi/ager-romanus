import { ungoverned } from './helpers/free-page.mjs';
import {openOffline} from './helpers/offline.mjs';
// Source-built offline acceptance: real forms, no state mutation or force-clicks.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {buildGame} from '../tools/build.mjs';
import {frontierContent} from '../src/frontier-cities.js';
import {expandedContent} from '../src/expansion.js';
import {bundledContent} from '../src/bundled-content.js';
import {loadWorld,playReplay,stateHash} from '../src/sim.js';
import {quotesFor} from '../src/ancient-excerpts.js';
import {advancedControl} from './browser-fixture-navigation.mjs';
import {pickCampaign,campaignIds} from './helpers/welcome.mjs';
const out=resolve(process.env.FRONTIERS_OUTPUT||'artifacts/frontiers-integrated');await mkdir(out,{recursive:true});
const sha=b=>createHash('sha256').update(b).digest('hex');
async function tree(dir){const files=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=dir+'/'+e.name;if(e.isDirectory())files.push(...await tree(p));else files.push(p);}return files.sort();}
const sourceFiles=['index.html','styles.css','tools/build.mjs',...await tree('src'),'tests/frontiers-integrated.browser.mjs','tests/browser-fixture-navigation.mjs'];
const hashes=async files=>Object.fromEntries(await Promise.all(files.map(async p=>[p,sha(await readFile(p))])));
const sourceBefore=await hashes(sourceFiles),distFiles=(await tree('dist')).filter(p=>/html$|mjs$|SHA256SUMS/.test(p)),protectedBefore=await hashes(distFiles);
const html=await buildGame({candidateOnly:true});
const candidate=resolve(out,'Frontiers-source.html');await writeFile(candidate,html);
const expected=Object.keys(expandedContent(frontierContent(bundledContent())).scenarios).sort(),results=[],errors=[],network=[];
assert.equal(expected.length,29);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
let page;
const closeModal=async()=>{if(await page.locator('#modal').isVisible())await page.keyboard.press('Escape');};
const panel=async name=>{await closeModal();if(name==='resources')await page.locator('.stat[data-flow="timber"]').click();if(name==='resources')await page.locator('#flow-pop [data-panel="resources"]').first().click();else await page.evaluate(p=>__AGER__.open(p),name);};
const snapshot=()=>page.evaluate(()=>__AGER__.snapshot());
async function submit(action,fields={}){
 // Each recipe, herd or boat has its own form; pick the one whose fixed (hidden) fields match.
 let forms=page.locator(`form[data-economy-command="${action}"]`);const fixed=new Set();
 for(const [name,value]of Object.entries(fields)){const pinned=forms.filter({has:page.locator(`input[type="hidden"][name="${name}"][value="${value}"]`)});if(await pinned.count()){forms=pinned;fixed.add(name);}}
 const f=forms.first();
 for(const [name,value]of Object.entries(fields)){if(fixed.has(name))continue;const input=f.locator(`[name="${name}"]`);if(await input.evaluate(e=>e.tagName)==='SELECT')await input.selectOption(String(value));else await input.fill(String(value));}
 await f.locator('button[type="submit"],button:not([type])').click();
}
try{
 // Exercise both provisioning paths first, before the general save/replay sweep.
 const detailed=['cosa-218','fregellae-209'];
 for(const id of [...detailed,...expected.filter(id=>!detailed.includes(id))]){
  console.log('CAMPAIGN '+id);
  const context=await browser.newContext({viewport:{width:1440,height:1000},offline:true});
  await context.route(/^https?:/,r=>{network.push({id,url:r.request().url()});return r.abort();});
  await context.addInitScript(()=>{if(!localStorage.getItem('ager-romanus.settings.v1'))localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({audio:false,graphicsQuality:'canvas'}));});
  page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push({id,message:e.message}));
  await openOffline(page,pathToFileURL(candidate).href,{waitUntil:'domcontentloaded',timeout:90000});await page.waitForFunction(()=>!!window.__AGER__);
  assert.deepEqual((await campaignIds(page)).filter(id=>id!=='generated-colony').sort(),expected);
  await pickCampaign(page,id);await ungoverned(page);await page.locator('[data-action="new"]').click();
  const intro=page.locator('dialog.campaign-briefing');await intro.waitFor();
  const briefing=await intro.innerText();assert.ok(briefing.length>100);
  if(id==='cosa-218')assert.match(briefing,/Cosa/);if(id==='fregellae-209')assert.match(briefing,/Fregellae/);
  await page.keyboard.press('Shift+Tab');const reverseFocusContained=await page.evaluate(()=>!!document.activeElement.closest('dialog.campaign-briefing'));
  assert.equal(reverseFocusContained,true,'reverse focus stays in introduction immediately after opening');
  const disclosure=intro.locator('details.briefing-provenance');
  for(const open of await disclosure.count()?[false,true,false]:[false]){
   if(await disclosure.count()&&await disclosure.evaluate(e=>e.open)!==open)await disclosure.locator('summary').click();
   for(const key of ['Tab','Shift+Tab'])for(let step=0;step<6;step++){
    await page.keyboard.press(key);
    assert.equal(await page.evaluate(()=>!!document.activeElement.closest('dialog.campaign-briefing')),true,'briefing focus cycle '+key+' open='+open);
    assert.equal(await page.evaluate(()=>document.activeElement.matches('a')&&!!document.activeElement.closest('details:not([open])')),false,'closed evidence links stay out of tab order');
   }
  }
  if(['cosa-218','fregellae-209'].includes(id))await page.screenshot({path:resolve(out,id+'-introduction.png')});
  await intro.getByRole('button',{name:/^Enter /,exact:true}).click();await intro.waitFor({state:'detached'});await closeModal();
  const initial=await snapshot();assert.equal(initial.options.scenario,id);assert.equal(initial.options.contractRevision,'contracts-v1');
  const detail={id,briefing,reverseFocusContained,options:initial.options,routes:initial.routes.map(r=>({id:r.id,type:r.type})),initialHash:await page.evaluate(()=>__AGER__.hash())};
  if(['cosa-218','fregellae-209'].includes(id)){
   assert.ok(initial.economy);assert.ok(initial.governance);assert.equal(initial.routes.some(r=>r.type==='sea'),id==='cosa-218');assert.equal(initial.routes.every(r=>r.type==='road'),id==='fregellae-209');
   assert.equal(await page.locator('[data-view-level="world"]').isDisabled(),false);
   await panel('people');await page.getByRole('button',{name:'Household registers',exact:true}).click();
   await page.locator('.ledger-nav button',{hasText:'Service & Rome'}).click();
   const gov=page.locator('[data-republican-governance]');assert.match(await gov.innerText(),/Latin colonial community/);
   const before=await snapshot();await gov.locator('form[data-society-command="readiness"] button').click();
   const ready=await snapshot();assert.equal(ready.treasury,before.treasury-40);assert.equal(ready.grain,before.grain-24);assert.ok(ready.governance.readinessUntil>ready.day);
   detail.readiness={treasuryDebit:40,grainDebit:24,until:ready.governance.readinessUntil};
   await panel('provisions');assert.equal(await page.locator('form[data-economy-command="sail"]').count(),id==='cosa-218'?1:0);
   assert.match(await page.locator('.frontier-economy').innerText(),id==='cosa-218'?/Coasting trade/:/Road freight/);
   const foodBefore=await snapshot();await submit('eat',{commodity:'beans',quantity:4});const fed=await snapshot();
   assert.equal(fed.economy.stores.home.beans,foodBefore.economy.stores.home.beans-4);assert.equal(fed.economy.eaten.beans,foodBefore.economy.eaten.beans+4);assert.equal(fed.grain,foodBefore.grain);assert.equal(fed.economy.meals,foodBefore.economy.meals+4);
   await submit('ration',{commodity:'beans',quantity:1});await submit('husbandry');await submit('process',{recipe:'thresh',batches:1});
   const pending=await snapshot();assert.ok(pending.economy.jobs.length>=2);assert.equal(pending.economy.stores.home.hay,fed.economy.stores.home.hay-7);
   // A seasonally forbidden Cosa dispatch must not reserve cash or goods.
   if(id==='cosa-218'){
    const h=await page.evaluate(()=>__AGER__.hash());await submit('sail',{direction:'buy',commodity:'salt',quantity:4});assert.equal(await page.evaluate(()=>__AGER__.hash()),h);
   }
   await page.screenshot({path:resolve(out,id+'-food-ledger.png'),fullPage:true});
   await closeModal();await page.locator('[data-speed="5"]').click();await page.waitForFunction(()=>__AGER__.snapshot().day>=3);await page.locator('#pause').click();
   const advanced=await snapshot();assert.ok(advanced.economy.stores.home.cleanedEmmer>=3);assert.ok(advanced.economy.eaten.beans>fed.economy.eaten.beans);
   detail.provisioning={day:advanced.day,meals:advanced.economy.meals,beans:advanced.economy.stores.home.beans,processing:advanced.economy.stores.home.cleanedEmmer};
   await panel('history');assert.match(await page.locator('#modal-body').innerText(),/ancient writers/);await page.locator('[data-history="agriculture"]').click();
   const passages=page.locator('.ancient-passage'),quotes=quotesFor('agriculture');assert.equal(await passages.count(),quotes.length);
   for(let i=0;i<quotes.length;i++){
    assert.equal(await passages.nth(i).locator('blockquote').innerText(),'“'+quotes[i].quote+'”');
    const cite=passages.nth(i).locator('cite');assert.match(await cite.innerText(),new RegExp(quotes[i].author));
    const link=cite.locator('a');assert.equal(await link.getAttribute('href'),quotes[i].sourceUrl);assert.equal(await link.isVisible(),true);
    assert.equal(await passages.nth(i).locator('details').count(),0,'author and period are not hidden in obsolete metadata details');
   }
   await page.screenshot({path:resolve(out,id+'-compendium.png')});detail.quotes=quotes.map(q=>({author:q.author,quote:q.quote,url:q.sourceUrl}));
  }
  await panel('settings');await page.locator('[data-action="save"]').click();const hash=await page.evaluate(()=>__AGER__.hash());
  const saveDownload=page.waitForEvent('download');await page.locator('[data-action="download-save"]').click();const savePath=resolve(out,id+'.rsave');await(await saveDownload).saveAs(savePath);assert.equal(stateHash(loadWorld(await readFile(savePath,'utf8'))),hash);
  const replayControl=await advancedControl(page,'[data-action="download-replay"]');const replayDownload=page.waitForEvent('download');await replayControl.click();const replayPath=resolve(out,id+'.rreplay');await(await replayDownload).saveAs(replayPath);assert.equal(stateHash(playReplay(await readFile(replayPath,'utf8'))),hash);
  await page.reload({waitUntil:'domcontentloaded',timeout:90000});await page.waitForFunction(()=>!!window.__AGER__);await page.locator('[data-action="continue"]').click();assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);assert.equal(await page.locator('dialog.campaign-briefing').count(),0);
  await page.locator('[data-speed="5"]').click();await page.waitForFunction(h=>__AGER__.hash()!==h,hash);await page.locator('#pause').click();
  assert.notEqual(await page.evaluate(()=>__AGER__.hash()),hash,'replay must restore an actually changed world');
  await page.locator('#import-file').setInputFiles(replayPath);await page.waitForFunction(h=>__AGER__.hash()===h,hash);assert.equal((await snapshot()).options.scenario,id);
  await closeModal();await page.screenshot({path:resolve(out,id+'-city.png')});detail.savedHash=hash;detail.status='PASS';results.push(detail);await context.close();
 }
 assert.equal(results.length,expected.length);assert.ok(results.every(r=>r.reverseFocusContained),'reverse focus stays in every introduction');assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
 const sourceAfter=await hashes(sourceFiles),protectedAfter=await hashes(distFiles);assert.deepEqual(sourceAfter,sourceBefore,'source drift requires a fresh acceptance');assert.deepEqual(protectedAfter,protectedBefore,'distribution is protected');
 await writeFile(resolve(out,'receipt.json'),JSON.stringify({status:'PASS',scope:'source-built offline integrated UI; not packaged dist or full release certification',candidate,htmlSHA256:sha(html),browser:browser.version(),sourceBefore,sourceAfter,protectedBefore,protectedAfter,expected,results,errors,network},null,2));
 console.log(`PASS Frontiers integrated, ${results.length} offline campaign journeys with Latin governance, food forms and finite debits, processing and time, exact visible quotes, save, reload, export and replay identity. No external requests, page errors, source drift or distribution changes.`);
}catch(e){await page?.screenshot({path:resolve(out,'failure.png')}).catch(()=>{});await writeFile(resolve(out,'failure.json'),JSON.stringify({error:e.stack,results,errors,network,sourceBefore,htmlSHA256:sha(html)},null,2));throw e;}finally{await browser.close();}
