import {openOffline} from './helpers/offline.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { enlargedContent } from '../src/enlarged-content.js';
import { militaryPicture } from '../src/military-picture.js';

const content = enlargedContent(expandedContent(frontierContent(bundledContent())));
const RULES = { rules: 'living', contractRevision: 'contracts-v1', chronicleRevision: 'local-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' };
const town = scenario => sim.createWorld(11, { scenario, content, ...RULES });
const picture = (w, last) => militaryPicture(w, w.content.buildings, last);
const threat = (w, kind, from, left, prepared = 'none') => { w.settlement.world.threats = [{ id: 0, kind, from, strength: 40, arrives: w.day + left, prepared, target: kind === 'pirates' ? 'coast' : 'town', site: 0, sally: 0 }]; };
const inside = (w, p) => p.x >= 0 && p.z >= 0 && p.x <= w.map.width && p.z <= w.map.height;

import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1000,height:680}}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await page.addInitScript(()=>localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({guide:false,audio:false,daySeconds:5,graphicsQuality:'low'})));
 await openOffline(page,pathToFileURL(resolve('dist/Ager Romanus.html')).href);
 page.setDefaultTimeout(90000);
 const w=town('colony');w.settlement.world.nextThreat=1;
 async function load(left){
  threat(w,'brigands',0,left,'muster');
  const save=sim.saveWorld(w);sim.loadWorld(save);
  await page.locator('#import-file').setInputFiles({name:'watch.rsave',mimeType:'application/json',buffer:Buffer.from(save)});
  await page.waitForFunction(left=>window.__AGER__?.snapshot()?.settlement?.world?.threats[0]?.arrives===left,left);
 }
 await load(13);await page.waitForFunction(()=>__AGER__.military());assert.equal(await page.evaluate(()=>__AGER__.military().band),null);
 await page.locator('#war-alert').click();assert.equal(await page.evaluate(()=>__AGER__.view()),'hinterland');
 if(process.env.AR_SHOTS)await page.screenshot({path:process.env.AR_SHOTS+'/rural.png'});
 await load(4);await page.locator('#war-alert').click();assert.equal(await page.evaluate(()=>__AGER__.view()),'city');
 const units=()=>page.evaluate(()=>__AGER__.unitScreens('fighter'));
 await page.waitForFunction(()=>__AGER__.unitScreens('fighter').length>1);
 const before=await units();await page.locator('#pause').click();
 // Pause on the first frame with measurable displacement, even on software WebGL.
 await page.waitForFunction(prev=>{if(!__AGER__.unitScreens('fighter').some((u,i)=>prev[i]&&Math.hypot(u.x-prev[i].x,u.y-prev[i].y)>1))return false;
 document.querySelector('#pause').click();return true;},before);
 assert.equal(await page.locator('#pause').getAttribute('aria-label'),'Resume');await page.waitForTimeout(500);const stopped=await units();await page.waitForTimeout(350);assert.deepEqual(await units(),stopped);
 if(process.env.AR_SHOTS)await page.screenshot({path:process.env.AR_SHOTS+'/fight.png'});
 assert.deepEqual(errors,[]);console.log('PASS rural alert, gate transition via save import, live fighters, pause:',before.length);
}finally{await browser.close()}
