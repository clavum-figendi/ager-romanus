// The situational recordings in the packaged offline game, played as a player would: a town, its close-ups and its buildings, a pause, a panel,
// a tab in the background, a race cut short, another town and the title again. Counts what is started; it cannot say how it sounds.
import {openOffline} from './helpers/offline.mjs';
import {oldTown} from './helpers/free-page.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const {clips}=JSON.parse(await readFile(new URL('../assets/situations/intake.json',import.meta.url),'utf8'));
const browser=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
try{
 const page=await browser.newPage({offline:true,viewport:{width:1280,height:840}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  const key='ager-romanus.settings.v1';if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({graphicsQuality:'canvas',audio:true,guide:false,comitia:false,yearCards:false,feastCards:false}));
  window.begun=[];const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
  AudioBufferSourceNode.prototype.start=function(at=0,offset=0,...rest){const row={seconds:this.buffer?.duration??0,loop:this.loop,offset,at:performance.now(),live:true};begun.push(row);this.row=row;this.addEventListener('ended',()=>{row.live=false;});return start.call(this,at,offset,...rest);};
  AudioBufferSourceNode.prototype.stop=function(...a){if(this.row)this.row.stopped=true;return stop.apply(this,a);};
 });
 await openOffline(page,pathToFileURL(resolve(process.env.AR_GAME||'dist/Ager Romanus.html')).href);
 const audio=()=>page.evaluate(()=>__AGER__.audio()),until=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:60000}),beds=()=>page.evaluate(()=>begun.filter(b=>b.loop&&b.seconds>40));
 // ── All 59 are in the file or beside it, in one format, and decode to their full length ──
 // The title draws one of the four pieces of Cosa, and one of them lies in the other file with the later music.
 await until(()=>window.__AGER__?.audio().status==='playing');
 assert.ok(await page.evaluate(()=>typeof agerSounds==='undefined'||__AGER__.audio().track==='mediterranean'),'no town is heard yet, and nothing of theirs is loaded');
 const decoded=await page.evaluate(async()=>{
  await new Promise((done,fail)=>document.head.append(Object.assign(document.createElement('script'),{src:'Ager%20Romanus%20sounds.js',onload:done,onerror:fail})));
  const list=JSON.parse(document.querySelector('#ager-media-manifest').textContent).filter(m=>m.uses.some(u=>u.includes('situation-recordings.js#'))),ctx=new OfflineAudioContext(2,48000,48000),out={};
  for(const m of list){const block=document.getElementById('ager-media-'+m.id),raw=atob(block?block.readBase64():agerSounds[m.id].split(',')[1]),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0)),b=await ctx.decodeAudioData(bytes.buffer);out[m.uses[0].split('#')[1]]={frames:b.length,mime:m.mime};}
  return out;
 });
 assert.deepEqual(Object.keys(decoded).sort(),Object.keys(clips).sort());
 // A bed has to be whole to the last frame, or its loop would click.
 for(const [key,{seconds,loop}] of Object.entries(clips)){assert.equal(decoded[key].mime,'audio/ogg');assert.ok(Math.abs(decoded[key].frames/48000-seconds)<(loop?1/48000:.005),`${key}: ${decoded[key].frames/48000} for ${seconds}`);}
 // ── A race from the title page has its music, and gives it back ──
 const title=(await audio()).track;
 await page.locator('#pastimes').click();await page.locator('[data-pastime="race"]').click();await page.locator('.stage-plan [data-go]').click();await until(()=>__AGER__.audio().situation==='race');
 assert.equal((await audio()).status,'paused','the title music has given way');
 await until(()=>begun.some(b=>!b.loop&&b.seconds>40));
 await page.keyboard.press('Escape');await page.getByRole('button',{name:'Give up the race'}).click();await page.locator('.stage-plan').waitFor();await until(()=>__AGER__.audio().situation===null);
 await until(()=>__AGER__.audio().status==='playing');assert.equal((await audio()).track,title,'the same piece goes on');await page.locator('.stage-plan [data-x]').click();
 // ── A town, its bed, and the quiet of a pause ──
 await oldTown(page);await page.locator('#welcome [data-action="new"]').click();await page.getByRole('button',{name:/^Enter /}).click();await page.locator('#welcome').waitFor({state:'hidden'});
 if(await page.locator('#modal').isVisible())await page.keyboard.press('Escape');
 await until(()=>__AGER__.audio().town==='ar-town-ostia');assert.equal((await audio()).townLevel,0,'time stands: the town is quiet');
 const day=await page.evaluate(()=>__AGER__.snapshot().day),hash=await page.evaluate(()=>__AGER__.hash());
 await page.locator('#pause').click();await until(()=>__AGER__.audio().townLevel>0);await until(()=>begun.some(b=>b.loop&&b.seconds>40));
 for(let i=0;i<3;i++){await page.locator('[data-panel=settings]:visible').first().click();await until(()=>__AGER__.audio().townLevel===0);await page.keyboard.press('Escape');await until(()=>__AGER__.audio().townLevel>0);}
 let bed=await beds();assert.equal(bed.length,1,'panels do not start the bed again');assert.ok(bed[0].live);
 await page.locator('#pause').click();await until(()=>__AGER__.audio().townLevel===0);
 // ── Close to a building: nothing for a turning wheel, one glimpse for a settled view ──
 const works=await page.evaluate(()=>{const w=__AGER__.snapshot();return w.map.tiles.filter(t=>t.building&&t.building.progress>=100&&['market','landing','smithy','pottery','forum','temple','well','granary'].includes(t.building.type)).map(t=>({id:t.id,x:t.x+.5,z:t.y+.5,type:t.building.type}));});assert.ok(works.length>2,'the town has works');
 const site=works[0],box=await page.locator('#world').boundingBox(),glimpses=()=>page.evaluate(()=>__AGER__.audio().cues.filter(c=>c.startsWith('ar-detail-')));
 await page.evaluate(({x,z})=>__AGER__.focus(x,z,9),site);await page.locator('#pause').click();
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);for(let i=0;i<24;i++){await page.mouse.wheel(0,i%2?-240:240);await page.waitForTimeout(60);}
 assert.deepEqual(await glimpses(),[],'a turning wheel plays nothing');
 await page.evaluate(({x,z})=>__AGER__.focus(x,z,9),site);await until(()=>__AGER__.audio().cues.some(c=>c.startsWith('ar-detail-')));
 const first=await glimpses();await page.waitForTimeout(12000);assert.deepEqual(await glimpses(),first,'and nothing more while the view stays');
 // ── Buildings chosen: one touch, not one for every redraw ──
 const touches=()=>page.evaluate(()=>begun.filter(b=>!b.loop&&b.seconds>.2&&b.seconds<.5).length);
 await page.locator('#pause').click();await page.waitForTimeout(700);const before=await touches(),points=await page.evaluate(ids=>ids.map(id=>__AGER__.screenForTile(id)),works.map(w=>w.id));
 await page.mouse.click(box.x+points[0].x,box.y+points[0].y);await until(()=>__AGER__.audio().cues.some(c=>c.startsWith('ar-select-')));await page.waitForTimeout(300);assert.equal(await touches(),before+1);
 await page.waitForTimeout(600);await page.mouse.click(box.x+points[0].x,box.y+points[0].y);await page.mouse.move(box.x+points[1].x,box.y+points[1].y);await page.waitForTimeout(400);assert.equal(await touches(),before+1,'the same one again, and passing over another, are silent');
 // ── A tab in the background, and the whole of it muted ──
 const count=()=>page.evaluate(()=>begun.length);
 await page.locator('#pause').click();await until(()=>__AGER__.audio().townLevel>0);
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.away===true});window.away=true;document.dispatchEvent(new Event('visibilitychange'));});
 await until(()=>__AGER__.audio().state==='suspended');const still=await count();await page.waitForTimeout(3000);assert.equal(await count(),still,'nothing begins in the background');
 await page.evaluate(()=>{window.away=false;document.dispatchEvent(new Event('visibilitychange'));});await until(()=>__AGER__.audio().state==='running');assert.equal((await beds()).length,1,'the bed goes on');
 await page.locator('#pause').click();await page.locator('[data-panel=settings]:visible').first().click();
 const ambience=v=>page.locator('[data-audio-mix="ambience"]').evaluate((el,value)=>{el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));},v);
 await ambience('0');await until(()=>__AGER__.audio().town===null);await ambience('.35');await page.keyboard.press('Escape');await until(()=>begun.filter(b=>b.loop&&b.seconds>40).length===2);bed=await beds();assert.equal((await audio()).town,'ar-town-ostia');assert.notEqual(bed[0].offset,bed[1].offset,'a fresh start from another place');
 // ── The country, the title, another town ──
 await page.locator('[data-view-level="hinterland"]').click();await until(()=>__AGER__.audio().town===null);await page.locator('[data-view-level="city"]').click();await until(()=>__AGER__.audio().town==='ar-town-ostia');
 assert.equal(await page.evaluate(()=>__AGER__.snapshot().seed),240);if(await page.evaluate(()=>__AGER__.snapshot().day)===day)assert.equal(await page.evaluate(()=>__AGER__.hash()),hash,'sound leaves no mark on the campaign');
 assert.ok(!/ar-|"heard"/.test(await page.evaluate(()=>JSON.stringify(__AGER__.snapshot()))),'nor on the save');
 await page.locator('[data-panel=settings]:visible').first().click();await page.locator('#modal [data-action=menu]').click();await until(()=>__AGER__.audio().town===null);await until(()=>begun.filter(b=>b.loop&&b.seconds>40).every(b=>b.stopped));
 await page.evaluate(()=>{const s=document.querySelector('#scenario');s.value='cosa-218';s.dispatchEvent(new Event('change',{bubbles:true}));});await page.locator('#welcome [data-action="new"]').click();await page.getByRole('button',{name:/^Enter /}).click();
 await until(()=>__AGER__.audio().town==='ar-town-cosa');
 assert.deepEqual(errors,[]);
 console.log('PASS situational sounds: 59 decoded from the package; bed, close-up, touch, race, pause, background, mute and town changes',JSON.stringify({first,beds:(await beds()).length}));
}finally{await browser.close();}
