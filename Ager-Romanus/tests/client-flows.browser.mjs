import { oldTown } from './helpers/free-page.mjs';
import {classicRules, advancedControl, visiblePublicLot} from './browser-fixture-navigation.mjs';
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createWorld,command,advance,saveWorld,exportReplay,stateHash} from '../src/sim.js';
import {exportObject,exportWorld} from '../src/portable.js';
import {CampaignServer} from '../src/network.js';
import {createCampaignHttpServer} from '../src/server.js';
import {browserCampaignContent, bounded} from './browser-multiplayer-fixture.mjs';
import {openCompat} from './helpers/welcome.mjs';
const base='http://127.0.0.1:4173';
let browser;before(async()=>{browser=await chromium.launch();});after(async()=>{await browser?.close();});
async function fresh(t){const context=await browser.newContext(),page=await context.newPage();t.after(()=>context.close());page.setDefaultTimeout(5000);page.setDefaultNavigationTimeout(30000);await page.addInitScript(()=>localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({graphicsQuality:'canvas',audio:false})));await page.goto(base,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__AGER__);await start(page);return page;}
async function targetTile(page){const t=await visiblePublicLot(page);assert.ok(t,'Missing unobscured central public building lot');return t.id;}
async function start(page,seed=240){await classicRules(page);await openCompat(page);await (await openCompat(page)).locator('#seed').fill(String(seed));await oldTown(page);await page.locator('[data-action=new]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();await page.waitForFunction(seed=>__AGER__.snapshot().seed===seed&&document.querySelector('#welcome').hidden,seed);}
async function panel(page,name){
 if(['society','editor','content','extensions','land'].includes(name))return (await advancedControl(page,`[data-panel="${name}"]`)).click();
 if(await page.locator('#modal').isVisible())await page.keyboard.press('Escape');
 await page.locator(`${await page.locator('#welcome').isVisible()?'#welcome':'.rail'} [data-panel="${name}"]`).click();
}
async function menu(page){await (await advancedControl(page,'[data-action=menu]')).click();}
async function upload(page,name,text){await page.locator('#import-file').setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(text)});}
async function gateFiles(page){await page.evaluate(()=>{const original=File.prototype.text;window.__fileReads={};File.prototype.text=function(){const file=this;return new Promise((resolve,reject)=>{window.__fileReads[file.name]={release:async()=>{try{resolve(await original.call(file));}catch(e){reject(e);}}};});};});}
async function release(page,name){await page.waitForFunction(name=>!!window.__fileReads[name],name);await page.evaluate(name=>window.__fileReads[name].release(),name); // evaluate returns in a later task after the change handler continuation
 await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,0)));}
function fixtures(){const w=createWorld(987),objectWorld=createWorld(240,{content:browserCampaignContent()}),tile=objectWorld.map.tiles.find(t=>t.owner==='public'&&t.terrain==='grass'&&!t.road&&!t.building&&Math.abs(t.x-32)<5&&Math.abs(t.y-32)<5).id;assert.equal(command(objectWorld,{type:'build',building:'well',tile}).ok,true);return {rsave:saveWorld(w),rreplay:exportReplay(w),rworld:exportWorld(w),robject:exportObject(objectWorld,[tile],'Well')};}
const files=fixtures();
test('a rejected duplicate join click does not cancel the real in-flight join',async t=>{
 const campaign=new CampaignServer({seed:777,slots:2,options:{content:browserCampaignContent()}}),server=createCampaignHttpServer({campaign,allowedOrigins:[base]});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));const page=await fresh(t),origin='http://127.0.0.1:'+server.address().port;await menu(page);await panel(page,'settings');await (await advancedControl(page,'[data-action=network-panel]')).click();await page.locator('#network-url').fill(origin);
 let unblock,reached;const gate=new Promise(r=>unblock=r),requested=new Promise(r=>reached=r);t.after(()=>unblock());await page.route(origin+'/hello',async route=>{const response=await route.fetch();reached();await bounded(gate,'multiplayer response gate');await route.fulfill({response});});await page.locator('[data-action=network-connect]').click();await bounded(requested,'intercepted multiplayer request');await page.locator('[data-action=network-connect]').click();unblock();await page.waitForFunction(()=>document.querySelector('#network-status')?.textContent.includes('Connected'));assert.equal(await page.locator('#welcome').isHidden(),true,'duplicate busy rejection must not strand an authenticated session behind the title');
});
test('all 14 existing society command flows still journal successful actions',async t=>{
 const page=await fresh(t),cases=[['platform',{policy:'tenants'}],['patronage',{amount:10}],['split',{group:'g0',count:10,name:'Regression households'}],['merge',{from:'g4',into:'g0'}],['landSale',{estate:'0',buyer:'g3',offer:1000}],['lease',{estate:'0',tenant:'g1',rent:8,days:360}],['credit',{lender:'g3',borrower:'g0',estate:'0',amount:100,interest:1}],['repay',{amount:10}],['resolveDispute',{choice:'mediate'}],['charity',{source:'public',group:'g0',quantity:20}],['ritual',{source:'public'}],['calendar',{enabled:'true',source:'owned'}],['enquire',{neighbor:'0',source:'merchant',subject:'grain'}],['negotiate',{neighbor:'0',policy:'commerce',amount:50}]];
 for(const [type,values]of cases){const w=createWorld(240);if(type==='merge')assert.equal(command(w,{type:'society.split',group:'g0',count:10,name:'Regression households'}).ok,true);if(type==='repay')assert.equal(command(w,{type:'society.credit',lender:'g3',borrower:'g0',estate:0,amount:100,interest:1}).ok,true);if(type==='resolveDispute'){assert.equal(command(w,{type:'society.credit',lender:'g3',borrower:'g0',estate:0,amount:10000,interest:10}).ok,true);w.cohorts[0].wealth=0;advance(w,90);}
  await panel(page,'settings');await upload(page,type+'.rsave',saveWorld(w));await page.waitForFunction(hash=>__AGER__.hash()===hash,stateHash(w));await panel(page,'people');await panel(page,'society');await page.locator('#modal-body details').evaluateAll(es=>es.forEach(e=>e.open=true));const form=page.locator(`[data-society-command=${type}]`).first();for(const [name,value]of Object.entries(values)){const field=form.locator(`[name=${name}]`);if(await field.evaluate(el=>el.tagName==='SELECT'))await field.selectOption(String(value));else await field.fill(String(value));}
  const before=await page.evaluate(()=>__AGER__.snapshot().journal.length);await form.locator('button').focus();await page.keyboard.press('Enter');const after=await page.evaluate(()=>__AGER__.snapshot());assert.equal(after.journal.length,before+1,type+' failed: '+await page.locator('.modal-notice').textContent());assert.equal(after.journal.at(-1).command.type,'society.'+type);assert.equal(await page.evaluate(()=>document.querySelector('#modal').contains(document.activeElement)),true,type+' lost modal focus');await page.keyboard.press('Escape');
 }
});
for(const phase of ['joining','connected'])test(`actual blueprint placement defends against an independent ${phase} session`,async t=>{
 const campaign=new CampaignServer({seed:240,slots:2,options:{content:browserCampaignContent()}}),server=createCampaignHttpServer({campaign,allowedOrigins:[base]});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));const origin='http://127.0.0.1:'+server.address().port,page=await fresh(t);
 // Capture the real session through its existing method; bypass only UI preflight
 // to prove the mutation boundary also rejects a connection from another caller.
 await page.evaluate(async()=>{const {RemoteSession}=await import('/src/network-client.js'),original=RemoteSession.prototype.disconnect;RemoteSession.prototype.disconnect=function(...args){window.__placementSession=this;return original.apply(this,args);};});await menu(page);await start(page);await panel(page,'settings');await upload(page,'armed.robject',files.robject);await page.waitForFunction(()=>!document.querySelector('#placement').hidden);
 let unblock,reached;const gate=new Promise(r=>unblock=r),requested=new Promise(r=>reached=r);t.after(()=>unblock());if(phase==='joining')await page.route(origin+'/hello',async route=>{const response=await route.fetch();reached();await bounded(gate,'multiplayer response gate');await route.fulfill({response});});
 await page.evaluate(origin=>{window.__placementSession.setCompatibilityFromWorld(__AGER__.snapshot());window.__placementJoin=window.__placementSession.join(origin,'Defensive placement probe').then(()=>window.__placementJoined=true);},origin);if(phase==='joining')await bounded(requested,'intercepted multiplayer request');else{await page.waitForFunction(()=>window.__placementJoined);await page.waitForFunction(()=>document.querySelector('#time-status').textContent.includes('Shared'));}
 const tile=await targetTile(page),before=await page.evaluate(()=>__AGER__.hash()),serverBefore=phase==='connected'?stateHash(campaign.view(await page.evaluate(()=>window.__placementSession.token)).own.city):null,point=await page.evaluate(id=>__AGER__.screenForTile(id),tile);await page.mouse.click(point.x,point.y);assert.equal(await page.evaluate(()=>__AGER__.hash()),before);assert.equal((await page.evaluate(()=>__AGER__.snapshot())).map.tiles[tile].building,null);assert.doesNotMatch(await page.locator('#toasts').textContent(),/Blueprint commissioned/);assert.equal(await page.locator('#placement').isVisible(),false);
 if(phase==='connected')assert.equal(stateHash(campaign.view(await page.evaluate(()=>window.__placementSession.token)).own.city),serverBefore);else{unblock();await page.waitForFunction(()=>window.__placementJoined);}
});
for(const boundary of ['continue','editor-play'])test(`delayed save cannot reverse ${boundary}`,async t=>{
 const page=await fresh(t);await panel(page,'settings');await gateFiles(page);await upload(page,'slow.rsave',files.rsave);await page.waitForFunction(()=>window.__fileReads['slow.rsave']);
 if(boundary==='continue'){await page.evaluate(text=>localStorage.setItem('ager-romanus.save.v1',text),saveWorld(createWorld(123)));await page.evaluate(()=>document.querySelector('[data-action=continue]').click());}else{await panel(page,'editor');await page.locator('[data-editor-settings] [name=grain]').fill('4321');await page.locator('[data-editor-settings] button').click();await page.locator('[data-editor-action=play]').click();}
 const before=await page.evaluate(()=>__AGER__.hash());await release(page,'slow.rsave');assert.equal(await page.evaluate(()=>__AGER__.hash()),before);
});
for(const order of ['old-first','new-first'])test(`overlapping imports ${order} retain latest selection and result`,async t=>{
 const page=await fresh(t);await panel(page,'settings');await gateFiles(page);await upload(page,'old.rsave',files.rsave);await upload(page,'latest.rsave',saveWorld(createWorld(123)));
 if(order==='old-first'){await release(page,'old.rsave');assert.equal(await page.locator('#import-file').evaluate(el=>el.files[0]?.name),'latest.rsave','older finally cleared the newer file input');assert.equal(await page.evaluate(()=>__AGER__.snapshot().seed),240);await release(page,'latest.rsave');}else{await release(page,'latest.rsave');await release(page,'old.rsave');}
 assert.equal(await page.evaluate(()=>__AGER__.snapshot().seed),123);assert.equal(await page.locator('#import-file').inputValue(),'');
});
for(const format of ['rsave','rreplay','rworld','robject'])test(`normal local ${format} import still works`,async t=>{
 const page=await fresh(t);await panel(page,'settings');await upload(page,'valid.'+format,files[format]);
 if(format==='robject'){await page.waitForFunction(()=>!document.querySelector('#placement').hidden);const tile=await targetTile(page),before=await page.evaluate(()=>__AGER__.snapshot().treasury);const point=await page.evaluate(id=>__AGER__.screenForTile(id),tile);await page.mouse.click(point.x,point.y);const w=await page.evaluate(()=>__AGER__.snapshot());assert.equal(w.map.tiles[tile].building?.type,'well');assert.equal(w.treasury,before-90);assert.match(await page.locator('#toasts').textContent(),/Blueprint commissioned/);}else{await page.waitForFunction(()=>__AGER__.snapshot().seed===987);assert.match(await page.locator('#toasts').textContent(),/Campaign restored and validated/);}
});
for(const format of ['rsave','rreplay','rworld','robject'])for(const operation of ['join','reconnect'])for(const phase of ['joining','connected'])test(`pending ${format} cancelled at ${operation} ${phase}; no ghost or false success`,async t=>{
 const campaign=new CampaignServer({seed:240,slots:2,options:{content:browserCampaignContent()}}),server=createCampaignHttpServer({campaign,allowedOrigins:[base]});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));const origin='http://127.0.0.1:'+server.address().port;
 const page=await fresh(t);if(operation==='reconnect'){const session=campaign.join({...campaign.compatibility(),name:'Saved'});await page.evaluate(({origin,token})=>sessionStorage.setItem('ager-romanus.remote-session',JSON.stringify({url:origin,token})),{origin,token:session.token});}
 const filename='slow.'+format;await panel(page,'settings');await gateFiles(page);await upload(page,filename,files[format]);await page.waitForFunction(name=>!!window.__fileReads[name],filename);await (await advancedControl(page,'[data-action=network-panel]')).click();await page.locator('#network-url').fill(origin);
 let unblock,reached;const gate=new Promise(r=>unblock=r),requested=new Promise(r=>reached=r);t.after(()=>unblock());
 if(phase==='joining')await page.route(origin+'/hello',async route=>{const response=await route.fetch();reached();await bounded(gate,'multiplayer response gate');await route.fulfill({response});});
 await page.locator(`[data-action=network-${operation==='join'?'connect':'reconnect'}]`).click();
 if(phase==='joining')await bounded(requested,'intercepted multiplayer request');else await page.waitForFunction(()=>document.querySelector('#network-status')?.textContent.includes('Connected'));
 const beforeRelease=await page.evaluate(()=>__AGER__.hash());await release(page,filename);assert.equal(await page.evaluate(()=>__AGER__.hash()),beforeRelease,'late import replaced campaign during connection');assert.equal(await page.locator('#placement').isVisible(),false,'pending import armed a blueprint across connection intent');
 if(phase==='joining'){await upload(page,'forbidden.'+format,files[format]);assert.match(await page.locator('.modal-notice').textContent(),/Disconnect before loading/);assert.equal(await page.evaluate(name=>!!window.__fileReads[name],'forbidden.'+format),false,'joining import must reject before reading');unblock();await page.waitForFunction(()=>document.querySelector('#network-status')?.textContent.includes('Connected'));}
 const tile=await targetTile(page),token=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('ager-romanus.remote-session')).token),authorityBefore=stateHash(campaign.view(token).own.city),clientBefore=await page.evaluate(()=>__AGER__.hash());await page.keyboard.press('Escape');const point=await page.evaluate(id=>__AGER__.screenForTile(id),tile);await page.mouse.click(point.x,point.y);
 const client=await page.evaluate(()=>__AGER__.snapshot());assert.equal(client.map.tiles[tile].building,null);assert.equal(await page.evaluate(()=>__AGER__.hash()),clientBefore,'client read model mutated');assert.equal(stateHash(campaign.view(token).own.city),authorityBefore,'server snapshot mutated');assert.doesNotMatch(await page.locator('#toasts').textContent(),/Blueprint commissioned|Campaign restored/);
});
test('resolved conditional judgment focuses its ledger, not BODY',async t=>{
 const page=await fresh(t),w=createWorld(240);assert.equal(command(w,{type:'society.credit',lender:'g3',borrower:'g0',estate:0,amount:10000,interest:10}).ok,true);w.cohorts[0].wealth=0;advance(w,90);assert.ok(w.society.disputes.some(d=>d.status==='open'));await panel(page,'settings');await upload(page,'dispute.rsave',saveWorld(w));await page.waitForFunction(hash=>__AGER__.hash()===hash,stateHash(w));await panel(page,'people');await panel(page,'society');await page.locator('#modal-body details').evaluateAll(es=>es.forEach(e=>e.open=true));
 const form=page.locator('[data-society-command=resolveDispute]').first(),id=await form.locator('[name=dispute]').inputValue();await form.locator('button').focus();await page.keyboard.press('Enter');assert.notEqual((await page.evaluate(()=>__AGER__.snapshot())).society.disputes.find(d=>d.id===id).status,'open');
 assert.equal(await page.evaluate(()=>document.activeElement.tagName),'SUMMARY');assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Land, contracts & credit');await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.querySelector('#modal').contains(document.activeElement)),true);
});
test('keyboard submit retains equivalent control, disclosure, scroll and modal Tab',async t=>{
 const page=await fresh(t);await panel(page,'people');await panel(page,'society');
 const button=page.locator('[data-society-command=platform] button');if(!await button.isVisible())await page.locator('.ledger-nav [data-ledger="office"]').click();await button.focus();await page.keyboard.press('Enter');
 assert.equal(await button.evaluate(el=>el===document.activeElement),true,'rerender lost keyboard submit focus');
 await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.querySelector('#modal').contains(document.activeElement)),true);
 await page.locator('#modal-body details').evaluateAll(es=>es.forEach(e=>e.open=true));const ritual=page.locator('[data-society-command=calendar]').nth(1),funding=ritual.locator('[name=source]');await funding.focus();
 const before=await page.locator('#modal-body').evaluate(el=>({scroll:el.scrollTop,open:[...el.querySelectorAll('details[open]>summary')].map(e=>e.textContent)}));
 await page.evaluate(()=>document.activeElement.form.requestSubmit());await page.waitForFunction(()=>__AGER__.snapshot().journal.at(-1)?.command.type==='society.calendar');
 assert.equal(await funding.evaluate(el=>el===document.activeElement),true,'focus must return to the same repeated form/control');
 const after=await page.locator('#modal-body').evaluate(el=>({scroll:el.scrollTop,open:[...el.querySelectorAll('details[open]>summary')].map(e=>e.textContent)}));assert.deepEqual(after,before);
 const last=page.locator('#modal button:not(:disabled),#modal a,#modal input,#modal select,#modal summary').filter({visible:true}).last();await last.focus();await page.keyboard.press('Tab');assert.equal(await page.locator('[data-action=close]').evaluate(el=>el===document.activeElement),true);await page.keyboard.press('Shift+Tab');assert.equal(await last.evaluate(el=>el===document.activeElement),true);
});
test('lease field states days, bounds whole months, and expiry honours days',async t=>{
 const page=await fresh(t);await panel(page,'people');await panel(page,'society');await page.locator('#modal-body details').evaluateAll(es=>es.forEach(e=>e.open=true));
 const form=page.locator('[data-society-command=lease]'),days=form.locator('[name=days]');
 assert.match(await days.locator('..').innerText(),/Duration \(days; 30 per month\)/);
 assert.equal(await days.getAttribute('min'),'30');assert.equal(await days.getAttribute('max'),'3600');assert.equal(await days.getAttribute('step'),'30');
 for(const invalid of ['1','31','3630']){await days.fill(invalid);assert.equal(await days.evaluate(el=>el.checkValidity()),false);}
 for(const valid of ['30','360','3600']){await days.fill(valid);assert.equal(await days.evaluate(el=>el.checkValidity()),true);}
 const w=await page.evaluate(()=>__AGER__.snapshot()),tenure=w.society.tenures.find(x=>!x.tenant&&x.owner!=='g1');assert.ok(tenure);await form.locator('[name=estate]').selectOption(String(tenure.estate));await form.locator('[name=rent]').fill(String(w.estates.find(x=>x.id===tenure.estate).area));await days.fill('360');await form.locator('button').click();
 const after=await page.evaluate(()=>__AGER__.snapshot());assert.equal(after.journal.at(-1).command.days,360);assert.equal(after.society.tenures.find(x=>x.estate===tenure.estate).expires-after.day,360);
});
for(const format of ['rsave','rreplay','rworld','robject'])for(const exit of ['menu','new'])test(`delayed ${format} cannot reverse ${exit}`,async t=>{
 const page=await fresh(t);await panel(page,'settings');await gateFiles(page);await upload(page,'slow.'+format,files[format]);await page.waitForFunction(()=>!!window.__fileReads[Object.keys(window.__fileReads)[0]]);await menu(page);if(exit==='new')await start(page,123);
 const before=await page.evaluate(()=>__AGER__.hash());await release(page,'slow.'+format);
 assert.equal(await page.evaluate(()=>__AGER__.hash()),before,'stale import replaced or mutated campaign');assert.equal(await page.locator('#welcome').isVisible(),exit==='menu');assert.equal(await page.locator('#placement').isVisible(),false,'stale blueprint armed');assert.doesNotMatch(await page.locator('#toasts').textContent(),/Campaign restored|Choose public land/);
});
