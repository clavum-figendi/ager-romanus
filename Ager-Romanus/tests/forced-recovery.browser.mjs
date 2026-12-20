import {openOffline} from './helpers/offline.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {loadWorld,saveWorld,advance,stateHash} from '../src/sim.js';
import {pickCampaign,openCompat} from './helpers/welcome.mjs';
const out=resolve(process.env.RECOVERY_OUTPUT||'artifacts/forced-recovery'),candidate=resolve(process.env.OFFLINE_CANDIDATE||'dist/Ager Romanus.html');await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true});
try{
 const context=await browser.newContext({viewport:{width:1280,height:900}}),errors=[],network=[];let page=await context.newPage();
 page.on('pageerror',e=>errors.push(e.message));
 await context.route(/^https?:/,r=>{network.push(r.request().url());return r.abort();});
 await context.addInitScript(()=>{if(!localStorage.getItem('ager-romanus.settings.v1'))localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({audio:false,graphicsQuality:'canvas'}));const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(window.__quotaJournal&&k==='ager-romanus.save.v1.journal')throw new DOMException('forced journal quota','QuotaExceededError');return set.call(this,k,v);};});
 const url=pathToFileURL(candidate).href+'?dev=1';
 await openOffline(page,url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__AGER__);
 assert.equal(await (await openCompat(page)).locator('#contract-revision').inputValue(),'contracts-v1');
 await pickCampaign(page,'sicily-agyrium');await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();await page.locator('#welcome').waitFor({state:'hidden'});
 const initial=await page.evaluate(()=>__AGER__.snapshot());assert.equal(initial.options.scenario,'sicily-agyrium');assert.equal(initial.content.scenarioContracts['sicily-agyrium'].revision,'coverage-v1');
 const openInspector=async()=>{if(!await page.locator('[data-action="inspect-event"]').count()){await page.keyboard.press('Escape');await page.locator('.rail [data-panel="settings"]').click();await page.locator('[data-panel="advanced"]').click();}const details=page.locator('details').filter({has:page.locator('[data-action="inspect-event"]')});if(!await details.evaluate(el=>el.open))await details.locator('summary').click();};
 await openInspector();
 const before=await page.evaluate(()=>({hash:__AGER__.hash(),journal:localStorage.getItem('ager-romanus.save.v1.journal')}));
 await page.evaluate(()=>window.__quotaJournal=true);await page.locator('[data-action="inspect-event"]').click();
 assert.equal(await page.evaluate(()=>__AGER__.hash()),before.hash,'quota failure cannot publish event');assert.equal(await page.evaluate(()=>localStorage.getItem('ager-romanus.save.v1.journal')),before.journal,'quota failure preserves durable journal');
 await page.evaluate(()=>window.__quotaJournal=false);
 for(let n=0;n<100;n++){await openInspector();await page.locator('[data-action="inspect-event"]').click();await openInspector();if(/Day in progress/.test(await page.locator('#modal-body').innerText()))break;}
 const partial=await page.evaluate(()=>__AGER__.snapshot()),partialHash=await page.evaluate(()=>__AGER__.hash());
 await openInspector();assert.match(await page.locator('#modal-body').innerText(),/Day in progress/);
 await page.screenshot({path:out+'/single-step.png'});
 const crashed=page.waitForEvent('crash',{timeout:10000});const cdp=await context.newCDPSession(page);void cdp.send('Page.crash').catch(()=>{});await crashed;
 await page.close();page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await openOffline(page,url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__AGER__);await page.locator('[data-action="continue"]').click();assert.equal(await page.evaluate(()=>__AGER__.hash()),partialHash,'forced renderer crash recovers exact partial-day journal');
 await openInspector();assert.match(await page.locator('#modal-body').innerText(),/Day in progress/);await page.locator('[data-action="inspect-finish"]').click();
 const expected=loadWorld(saveWorld(initial));advance(expected,partial.day);
 const completed=await page.evaluate(()=>__AGER__.snapshot()),completedHash=await page.evaluate(()=>__AGER__.hash());await openInspector();assert.match(await page.locator('#modal-body').innerText(),/Day complete/);await writeFile(out+'/finish-comparison.json',JSON.stringify({initial,partial,completed,expected},null,2));assert.equal(completedHash,stateHash(expected),'finish UI equals ordinary whole-day advancement');
 await page.keyboard.press('Escape');await page.locator('.rail [data-panel="settings"]').click();await page.locator('[data-action="save"]').click();
 // Chromium can drop a large storage write when the page closes within moments of it.
 await page.waitForTimeout(800);await page.close({runBeforeUnload:false});const reopened=await context.newPage();reopened.on('pageerror',e=>errors.push(e.message));await openOffline(reopened,url,{waitUntil:'domcontentloaded'});await reopened.waitForFunction(()=>!!window.__AGER__);await reopened.locator('[data-action="continue"]').click();assert.equal(await reopened.evaluate(()=>__AGER__.hash()),completedHash,'closed page recovers completed checkpoint');
 assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
 const files=['src/main.js','src/local-recovery.js','src/sim.js',candidate,'tests/forced-recovery.browser.mjs'];const hashes=Object.fromEntries(await Promise.all(files.map(async f=>[f,createHash('sha256').update(await readFile(f)).digest('hex')])));
 await writeFile(out+'/receipt.json',JSON.stringify({status:'PASS',browser:browser.version(),hashes,before:before.hash,partialHash,completedHash,forcedRendererCrash:true,quotaRejected:true,errors,network},null,2));console.log('Forced recovery PASS: shipped offline Sicily default; quota rejects event before publication; UI single-step, actual renderer crash, exact partial recovery, finish-day equality and closed-page checkpoint recovery.');
}finally{await browser.close();}
