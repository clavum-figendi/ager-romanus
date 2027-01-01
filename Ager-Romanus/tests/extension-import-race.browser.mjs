import { oldTown } from './helpers/free-page.mjs';
import {advancedControl} from './browser-fixture-navigation.mjs';
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {CIVIC_LEDGER} from '../src/extension-examples.js';
const base='http://127.0.0.1:4173',KEY='ager-romanus.ui-extensions.v1';
const extension=id=>({id,name:id,version:'1.0.0',apiVersion:1,panels:[{id:'stats',title:id+' stats',description:'Read-only regression fixture',metrics:[{label:'Treasury',path:'treasury'}]}],overlays:[]});
const initial=count=>[CIVIC_LEDGER,...Array.from({length:count-1},(_,i)=>extension('regression.seed'+i))];
let browser;before(async()=>{browser=await chromium.launch();});after(async()=>{await browser?.close();});
// A cold load, the first campaign and the settings pages can take longer
// than a file read on a software renderer. Give only that setup more time.
async function enterLibrary(page, reload = false) {
 page.setDefaultTimeout(60000);
 try {
  if (reload) await page.reload({waitUntil:'domcontentloaded'});
  else await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__AGER__);
  await oldTown(page);
  await page.locator('[data-action=new]').click();
  await page.getByRole('button',{name:/^Enter /,exact:true}).click();
  await page.locator('[data-panel=settings]').first().click();
  await (await advancedControl(page,'[data-panel=extensions]')).click();
  // Even an empty library must be the fully opened panel.
  await page.locator('[data-action=extension-import]').waitFor();
 } finally {
  page.setDefaultTimeout(6000);
 }
}
async function fresh(t,count=15){
 // Seed the isolated origin once. A reload must read only what survived
 // in browser storage, including the oversized legacy array.
 const context=await browser.newContext({
  reducedMotion:'reduce',
  storageState:{cookies:[],origins:[{origin:new URL(base).origin,localStorage:[
   {name:'ager-romanus.settings.v1',value:JSON.stringify({graphicsQuality:'canvas',audio:false,reducedMotion:true})},
   {name:KEY,value:JSON.stringify(initial(count))}
  ]}]}
 });
 const errors=[];
 t.after(async()=>{await context.close();assert.deepEqual(errors,[],'uncaught browser errors');});
 const page=await context.newPage();
 page.on('pageerror',error=>errors.push(error.message));
 await enterLibrary(page);
 assert.equal(await page.locator('[data-extension-remove]').count(),count>16?0:count);
 return page;
}
async function upload(page,name,pack){await page.locator('#extension-file').setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(typeof pack==='string'?pack:JSON.stringify(pack))});}
async function gateReads(page){await page.evaluate(()=>{const original=File.prototype.text;window.__extensionReads={};File.prototype.text=function(){if(!this.name.startsWith('slow-'))return original.call(this);const file=this;return new Promise((resolve,reject)=>{window.__extensionReads[file.name]=async()=>{try{resolve(await original.call(file));}catch(error){reject(error);}};});};});}
async function pending(page,name,pack){await upload(page,name,pack);await page.waitForFunction(name=>!!window.__extensionReads[name],name);}
async function release(page,name){await page.evaluate(name=>window.__extensionReads[name](),name); // Original read resolves before its real async change handler resumes.
 await page.evaluate(()=>Promise.resolve()); // A subsequent browser task observes the entire synchronous commit/finally.
}
async function ids(page){return page.locator('[data-extension-remove]').evaluateAll(elements=>elements.map(el=>el.dataset.extensionRemove).sort());}
async function stored(page){return page.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);}
async function restored(page,expected){await enterLibrary(page,true);assert.deepEqual(await ids(page),expected);assert.deepEqual((await stored(page)).map(pack=>pack.id).sort(),expected);}
for(const invalid of ['duplicate','schema','json'])for(const first of ['invalid','valid'])test(`${invalid} import is atomic when ${first} read finishes first`,async t=>{
 const page=await fresh(t,14);await gateReads(page);const bad=invalid==='duplicate'?{...extension('regression.seed0'),name:'Must not replace existing package'}:invalid==='schema'?{...extension('regression.malformed'),script:'window.__extensionInjected=true'}:'{';
 await pending(page,'slow-invalid.rpanel',bad);await pending(page,'slow-valid.rpanel',extension('regression.valid'));const initialIDs=await ids(page),initialStored=await page.evaluate(key=>localStorage.getItem(key),KEY);
 if(first==='valid')await release(page,'slow-valid.rpanel');const beforeReject=await ids(page),storedBeforeReject=await page.evaluate(key=>localStorage.getItem(key),KEY);await release(page,'slow-invalid.rpanel');assert.deepEqual(await ids(page),beforeReject,'invalid import changed host registry');assert.equal(await page.evaluate(key=>localStorage.getItem(key),KEY),storedBeforeReject,'invalid import changed persisted descriptors');assert.match(await page.locator('.modal-notice').textContent(),invalid==='duplicate'?/Duplicate extension ID/:invalid==='schema'?/Invalid extension schema/:/Invalid extension JSON/);
 if(first==='invalid'){assert.deepEqual(beforeReject,initialIDs);assert.equal(storedBeforeReject,initialStored);await release(page,'slow-valid.rpanel');}
 assert.equal(await page.evaluate(()=>window.__extensionInjected),undefined);const expected=[...initial(14).map(pack=>pack.id),'regression.valid'].sort();assert.deepEqual(await ids(page),expected);assert.deepEqual((await stored(page)).find(pack=>pack.id==='regression.seed0'),initial(14).find(pack=>pack.id==='regression.seed0'));await restored(page,expected);
});
for(const first of ['a','b'])test(`simultaneous duplicate IDs preserve the ${first} completion without replacement`,async t=>{
 const page=await fresh(t,14);await gateReads(page);for(const name of ['a','b'])await pending(page,'slow-'+name+'.rpanel',{...extension('regression.same'),name:'First accepted '+name});await release(page,'slow-'+first+'.rpanel');const before=await page.evaluate(key=>localStorage.getItem(key),KEY);await release(page,'slow-'+(first==='a'?'b':'a')+'.rpanel');assert.equal(await page.evaluate(key=>localStorage.getItem(key),KEY),before);assert.match(await page.locator('.modal-notice').textContent(),/Duplicate extension ID/);assert.equal((await stored(page)).find(pack=>pack.id==='regression.same').name,'First accepted '+first);await restored(page,[...initial(14).map(pack=>pack.id),'regression.same'].sort());
});
test('legacy oversized stored array remains ignored without startup rewrite; next edit replaces fallback',async t=>{
 const page=await fresh(t,17),original=JSON.stringify(initial(17));assert.equal(await page.evaluate(key=>localStorage.getItem(key),KEY),original,'startup must not silently truncate or rewrite legacy data');assert.deepEqual(await ids(page),[]);await enterLibrary(page,true);assert.deepEqual(await ids(page),[]);assert.equal(await page.evaluate(key=>localStorage.getItem(key),KEY),original);
 await upload(page,'replacement.rpanel',extension('regression.after-legacy'));await page.waitForSelector('[data-extension-remove="regression.after-legacy"]');await restored(page,['regression.after-legacy']);
});
for(const first of ['a','b'])test(`older read cleanup preserves the newest file selection (${first} finishes first)`,async t=>{
 const page=await fresh(t,2);await gateReads(page);for(const name of ['a','b'])await pending(page,'slow-'+name+'.rpanel',extension('regression.cleanup-'+name));
 await release(page,'slow-'+first+'.rpanel');
 if(first==='a'){assert.equal(await page.locator('#extension-file').evaluate(el=>el.files[0]?.name),'slow-b.rpanel','older finally cleared the newer input');await release(page,'slow-b.rpanel');}
 else{assert.equal(await page.locator('#extension-file').inputValue(),'');await pending(page,'slow-c.rpanel',extension('regression.cleanup-c'));await release(page,'slow-a.rpanel');assert.equal(await page.locator('#extension-file').evaluate(el=>el.files[0]?.name),'slow-c.rpanel','older finally cleared a subsequent selection');await release(page,'slow-c.rpanel');}
 assert.equal(await page.locator('#extension-file').inputValue(),'');const expected=[...initial(2).map(pack=>pack.id),'regression.cleanup-a','regression.cleanup-b',...(first==='b'?['regression.cleanup-c']:[])].sort();assert.deepEqual(await ids(page),expected);await restored(page,expected);
});
for(const order of [['a','b'],['b','a']])test(`final capacity slot is atomic when reads finish ${order.join(' then ')}`,async t=>{
 const page=await fresh(t),hash=await page.evaluate(()=>__AGER__.hash());await gateReads(page);for(const name of ['a','b'])await pending(page,'slow-'+name+'.rpanel',extension('regression.last-'+name));
 await release(page,'slow-'+order[0]+'.rpanel');assert.equal(await page.locator('[data-extension-remove]').count(),16);await release(page,'slow-'+order[1]+'.rpanel');
 assert.equal(await page.locator('[data-extension-remove]').count(),16,'overlapping reads exceeded active capacity');assert.equal((await stored(page)).length,16,'overlapping reads persisted an oversized library');assert.match(await page.locator('.modal-notice').textContent(),/Remove an extension.*16 limit/);
 const expected=[...initial(15).map(pack=>pack.id),'regression.last-'+order[0]].sort();assert.deepEqual(await ids(page),expected);assert.equal(await page.evaluate(()=>__AGER__.hash()),hash,'extension installation mutated campaign');await restored(page,expected);
});
