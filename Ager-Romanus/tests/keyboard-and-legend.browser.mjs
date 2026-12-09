import {classicRules, advancedControl, selectOverlay} from './browser-fixture-navigation.mjs';
import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {CampaignServer} from '../src/network.js';
import {browserCampaignContent, bounded} from './browser-multiplayer-fixture.mjs';
import {createCampaignHttpServer} from '../src/server.js';
import {openCompat} from './helpers/welcome.mjs';
let browser;before(async()=>{browser=await chromium.launch();});after(async()=>{await browser?.close();});
const base='http://127.0.0.1:4173';
async function lobby(page){await page.addInitScript(()=>localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({graphicsQuality:'canvas',audio:false})));await page.goto(base);await classicRules(page);await page.locator('[data-action=new]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();await page.locator('[data-panel=settings]').first().click();await (await advancedControl(page,'[data-action=network-panel]')).click();}
for(const operation of ['join','reconnect'])for(const exit of ['menu','local','postawait-menu'])test(`browser: ${operation} cannot reverse ${exit}`,async t=>{
 const campaign=new CampaignServer({seed:777,options:{content:browserCampaignContent()}}),server=createCampaignHttpServer({campaign,allowedOrigins:[base]});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));
 const origin='http://127.0.0.1:'+server.address().port,context=await browser.newContext(),page=await context.newPage();t.after(()=>context.close());
 if(operation==='reconnect'){
  const session=campaign.join({...campaign.compatibility(),name:'Saved'});
  await context.addInitScript(({origin,token})=>sessionStorage.setItem('ager-romanus.remote-session',JSON.stringify({url:origin,token})),{origin,token:session.token});
 }
 await lobby(page);await page.locator('#network-url').fill(origin);
 let release,reached;const gate=new Promise(r=>release=r),requested=new Promise(r=>reached=r);t.after(()=>release());
 await page.evaluate(async({operation,exit})=>{const {RemoteSession}=await import('/src/network-client.js');const original=RemoteSession.prototype[operation];RemoteSession.prototype[operation]=async function(...args){try{const value=await original.apply(this,args);if(exit==='postawait-menu')(document.querySelector('[data-action=game-menu]').click(),document.querySelector('#modal [data-action=menu]').click());return value;}finally{window.__finalAttemptSettled=true;}};},{operation,exit});
 if(exit!=='postawait-menu')await page.route(origin+'/**',async route=>{const response=await route.fetch();if(new URL(route.request().url()).pathname==='/'+operation){reached();await bounded(gate,'multiplayer response gate');}await route.fulfill({response});});
 const action=operation==='join'?'network-connect':'network-reconnect';
 await page.locator(`[data-action=${action}]`).click();
 if(exit!=='postawait-menu'){
  await bounded(requested,'intercepted multiplayer request');
  await page.evaluate(()=>(document.querySelector('[data-action=game-menu]').click(),document.querySelector('#modal [data-action=menu]').click()));
  if(exit==='local'){if(!await (await openCompat(page)).locator('#seed').isVisible())if(!await page.locator('#rules-mode').isVisible())await page.locator('.welcome-options > summary').click();await (await openCompat(page)).locator('#seed').fill('123');await page.locator('[data-action=new]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();}
  release();
 }
 // Poll from a later browser task, after the connection promise has settled.
 await page.waitForFunction(()=>window.__finalAttemptSettled===true);
 if(exit==='local'){
  assert.equal(await page.evaluate(()=>__AGER__.snapshot().seed),123,'stale remote completion overwrote local campaign');
  assert.equal(await page.locator('#welcome').isHidden(),true);
 }else assert.equal(await page.locator('#welcome').isVisible(),true,'stale completion hid the menu');
 assert.equal(await page.locator('#time-status').textContent(),'Paused');
 const stored=await page.evaluate(()=>sessionStorage.getItem('ager-romanus.remote-session'));
 if(operation==='join'&&exit!=='postawait-menu')assert.equal(stored,null,'stale join persisted credentials');
});
test('UI keyboard: focused Well Space selects tool; map Space still toggles time',async t=>{
 const context=await browser.newContext(),page=await context.newPage();t.after(()=>context.close());await page.goto(base);await page.locator('[data-action=new]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();
 await page.locator('[data-category=water]').click();await page.locator('#build-tray [data-tool=well]').focus();await page.keyboard.press('Space');
 assert.equal(await page.locator('#placement').isVisible(),true,'Space must activate the focused Well button');assert.equal(await page.locator('#time-status').textContent(),'Paused');
 await page.locator('#world').focus();await page.keyboard.press('Space');assert.equal(await page.locator('#time-status').textContent(),'1× speed');
});
test('UI food legend describes a settlement average without claiming cohort parcel locations',async t=>{
 const context=await browser.newContext(),page=await context.newPage();t.after(()=>context.close());await page.goto(base);await page.locator('[data-action=new]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();await selectOverlay(page,'food');
 assert.equal(await page.locator('#overlay-legend').getAttribute('aria-label'),'Settlement-wide food access shown on housing; green = secure, red = stressed. Open Households to see who goes short.');
});
