// Each of the twelve situations in the packaged game, reached the way the game reaches it, from a save made for it: its music begins, the
// regional score gives way, and leaving the scene ends it. (The race is in situation-sounds.browser.mjs.)
import {openOffline} from './helpers/offline.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {startCampaign as free} from './helpers/free-town.mjs';
import {startCampaign} from '../tools/start-campaign.mjs';
import {advance,command,saveWorld} from '../src/sim.js';
import {callers} from '../src/callers.js';
import {nextPoll} from '../src/polity/government.js';
import {atSea} from '../src/situations.js';
import {ROME} from '../src/visit.js';

const wait={timeout:120000},game=pathToFileURL(resolve(process.env.AR_GAME||'dist/Ager Romanus.html')).href;
const town=(days,make=()=>{},start=()=>free('colony',{seed:31}))=>{const w=start();if(days)advance(w,days);make(w);return w;};
const until=(w,done)=>{for(let i=0;i<1200&&!done(w);i++)advance(w,1);assert.ok(done(w),'the town comes to it');return w;};
const order=(w,c)=>{const r=command(w,c);assert.ok(r.ok,r.message??r.code);};
const open=name=>page=>page.evaluate(n=>__AGER__.open(n),name),run=page=>page.locator('#pause').click(),click=(page,s)=>page.locator(s).first().click(wait);
// Only the fight needs the 3D town.
/** name: [the town, how the scene is entered, how it is left (null: the state of the town itself)] */
const SCENES={
 raid:[()=>town(5,w=>{const s=w.settlement.world;s.threats=[{id:s.nextThreat++,kind:'brigands',from:0,strength:30,arrives:w.day+1,prepared:'muster',target:'town',site:0,sally:0}];}),
  async page=>{await page.evaluate(()=>document.querySelector('[data-action="battle"]').click());await click(page,'.battle [data-do="lead"]');},page=>click(page,'.battle [data-do="finish"]')],
 fire:[()=>until(free('colony',{seed:31}),w=>w.fires?.length),run,null],
 festival:[()=>town(40,w=>order(w,{type:'festival'})),run,null],
 senate:[()=>town(30,w=>{w.peers.visit={to:ROME,left:w.day-3,arrive:w.day,home:null,done:[],cargo:null};}),
  async page=>{await page.evaluate(()=>document.querySelector('[data-action="abroad"]').click());await page.waitForFunction(()=>window.__AGER_ABROAD__,null,wait);assert.equal((await page.evaluate(()=>__AGER__.audio())).situation,null,'not before he speaks');
   await page.evaluate(()=>{const {plan,scene}=__AGER_ABROAD__,s=plan.sights.find(s=>s.id==='curia');Object.assign(scene.me,{x:s.x,z:s.z});});await click(page,'.abroad-sight [data-act="senate"]');},page=>click(page,'.abroad [data-do="leave"]')],
 haggle:[()=>until(free('colony',{seed:31}),w=>callers(w).some(c=>!c.done)),async page=>{await open('region')(page);await click(page,'.peers [data-caller]');await page.locator('dialog.bargain').waitFor();},page=>click(page,'dialog.bargain [data-x]')],
 canvass:[()=>until(startCampaign('cosa-218',{seed:31}),w=>nextPoll(w)?.day-w.day<=30),
  async page=>{await open('faces')(page);await page.locator('[data-face-kind]').selectOption('broker');// Whoever has given his word to somebody else is not asked again: the first who still listens will do.
   const faces=page.locator('#modal-body .pl-people [data-face]');for(let i=0;i<await faces.count();i++){await faces.nth(i).click(wait);await page.waitForTimeout(200);if(await page.locator('#modal-body [data-order*="polity.canvass"]:not([aria-disabled])').count())break;}},page=>page.keyboard.press('Escape')],
 election:[()=>until(free('colony',{seed:31}),w=>w.society.elections.some(e=>e.office===w.society.primaryOffice)),open('comitia'),page=>page.keyboard.press('Escape')],
 voyage:[()=>town(0,w=>{order(w,{type:'visit.go',to:4});assert.ok(atSea(w));},()=>free('puteoli-194',{seed:31})),run,null],
 plague:[()=>town(200,w=>{w.settlement.world.epidemic={until:w.day+90,severity:2,source:null};}),run,null],
 harvest:[()=>town(121),run,null],
 night:[()=>town(10),open('quarter'),page=>page.keyboard.press('Escape')]
};
const only=process.env.SCENES?.split(','),browser=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}),heard=[];
try{for(const [name,[make,enter,leave]] of Object.entries(SCENES)){
 if(only&&!only.includes(name))continue;
 const save=saveWorld(make()),page=await browser.newPage({offline:true,viewport:{width:1280,height:840}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(quality=>localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({graphicsQuality:quality,audio:true,guide:false,comitia:false,yearCards:false,feastCards:false,daySeconds:20})),name==='raid'?'low':'canvas');
 await openOffline(page,game);await page.locator('#import-file').setInputFiles({name:name+'.rsave',mimeType:'application/json',buffer:Buffer.from(save)});await page.waitForFunction(()=>window.__AGER__?.audio().town,null,wait);
 if(await page.locator('#modal').isVisible())await page.keyboard.press('Escape');
 // A fire does not wait for the clock: its music begins within a second of the town, before or after this line.
 if(name!=='fire'){await page.waitForFunction(()=>__AGER__.audio().status==='playing',null,wait);assert.equal((await page.evaluate(()=>__AGER__.audio())).situation,null,name+' waits to be entered');}
 await enter(page);await page.waitForFunction(n=>__AGER__.audio().situation===n,name,{timeout:45000}).catch(async()=>{throw Error(`${name} was not heard: `+JSON.stringify(await page.evaluate(()=>({...__AGER__.audio(),day:__AGER__.snapshot().day,clock:document.querySelector('#time-status').textContent}))));});
 assert.equal((await page.evaluate(()=>__AGER__.audio())).status,'paused',name+': the regional score has given way');
 if(leave){await leave(page);await page.waitForFunction(()=>__AGER__.audio().situation===null,null,wait);await page.waitForFunction(()=>__AGER__.audio().status==='playing',null,wait);}
 assert.deepEqual(errors,[]);heard.push(name);console.log('  '+name);await page.close();
}
console.log('PASS situations heard where they happen: '+heard.join(', '));}finally{await browser.close();}
