import { oldTown, ungoverned } from './helpers/free-page.mjs';
import {setToggle} from './browser-fixture-navigation.mjs';
import {advancedControl} from './browser-fixture-navigation.mjs';
// An integrated journey through the client. Production state is read via __AGER__;
// input travels through the real UI. Only isolated fixture creation imports sim.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {pickCampaign} from './helpers/welcome.mjs';
const out='artifacts/client-journey';await mkdir(out,{recursive:true});
const results=[],errors=[],external=[];
const browser=await chromium.launch({headless:true});
let page;
const check=async(name,fn)=>{try{const data=await fn();results.push({name,status:'PASS',data});console.log('PASS',name,JSON.stringify(data??null));}catch(e){results.push({name,status:'FAIL',error:e.stack});console.log('FAIL',name,e.stack);}};
try{
 page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(45000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{const u=new URL(route.request().url());if(['http:','https:'].includes(u.protocol)&&u.hostname!=='127.0.0.1'){external.push(u.href);return route.abort();}return route.continue();});
 await page.addInitScript(()=>{
  if(!localStorage.getItem('ager-romanus.settings.v1'))localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({graphicsQuality:'low',audio:false,reducedMotion:true,guide:false}));
  const Native=window.AudioContext;window.__specAudio=[];
  if(Native)window.AudioContext=class extends Native{constructor(...a){super(...a);const gains=[],original=this.createGain.bind(this);this.createGain=()=>{const g=original();gains.push(g);return g;};window.__specAudio.push({ctx:this,gains});}};
 });
 await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173');await oldTown(page);await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();
 await page.waitForFunction(()=>__AGER__.graphics().frames>0);
 await check('fresh built-in real 64 map and safe Three renderer',async()=>{const d=await page.evaluate(()=>({graphics:__AGER__.graphics(),map:__AGER__.snapshot().map.width,geography:__AGER__.snapshot().geography,options:__AGER__.snapshot().options}));assert.equal(d.map,96);assert.equal(d.geography.placeId,'ostia');assert.equal(d.graphics.mode,'webgl');assert.equal(d.graphics.budget,'economy');return d;});
 const original=await page.evaluate(()=>__AGER__.hash());
 await page.screenshot({path:out+'/city.png',timeout:45000});
 const point=async id=>page.evaluate(id=>__AGER__.screenForTile(id),id);
 const well=await page.evaluate(()=>__AGER__.snapshot().map.tiles.find(t=>t.building?.type==='well').id);
 let p=await point(well);await page.mouse.click(p.x,p.y);
 await check('contextual illustrated inspector and quote focus hover tap',async()=>{
  const text=await page.locator('#inspector').innerText();assert.ok(!/attested|Cato says|not a reconstruction/i.test(text));
  await page.locator('#inspector .more > summary').click();const q=page.locator('#inspector [data-quote]');await q.focus();await page.waitForSelector('#ancient-quote-tooltip:not([hidden])');const quote=await page.locator('#ancient-quote-tooltip').innerText();assert.ok(quote.length>40);
  await page.keyboard.press('Escape');const again=await point(well);await page.mouse.click(again.x,again.y);if(!await q.isVisible())await page.locator('#inspector .more > summary').click();await q.hover();await page.waitForSelector('#ancient-quote-tooltip:not([hidden])');await q.click();
  const body=await page.locator('#modal-body').innerText();assert.ok(body.includes('Civilopedia')||body.includes('Water')||body.includes('Cato')||body.length>100);await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>__AGER__.hash()),original);return {text,quote};
 });
 await check('city keyboard orientation pan zoom and scale return context',async()=>{
  const a=await point(well);await page.locator('#world').focus();await page.keyboard.press('e');await page.keyboard.press('ArrowRight');await page.locator('[data-action="zoom-in"]').click();await page.waitForTimeout(1500);const b=await point(well);assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>5);
  for(const level of ['hinterland','world']){await page.locator(`[data-view-level="${level}"]`).focus();await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>__AGER__.view()),level);}
  await page.locator('[data-view-level="city"]').focus();await page.keyboard.press('Space');await page.waitForFunction(()=>__AGER__.view()==='city');await page.waitForTimeout(2600);const c=await point(well);assert.ok(Math.hypot(b.x-c.x,b.y-c.y)<.01);assert.equal(await page.locator('#inspector').isVisible(),true);assert.equal(await page.evaluate(()=>__AGER__.hash()),original);await page.getByRole('button',{name:'Civic core',exact:true}).click();return {initial:a,changed:b,returned:c};
 });
 await check('regional real linked neighbour and camera preserved independently',async()=>{
  await page.locator('[data-view-level="world"]').click();await page.locator('#atlas-location').selectOption('roma');await page.locator('#atlas-inspector [data-panel="region"]').click();const region=await page.locator('#modal-body').innerText();assert.ok(region.includes('Roma'));await page.keyboard.press('Escape');
  await page.locator('#atlas').focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('+');const a=await page.evaluate(()=>__AGER__.screenForPlace('roma'));await page.screenshot({path:out+'/hinterland.png'});
  await page.locator('.scales [data-action="scale-world"]').click();await page.locator('.scales [data-view-level="world"]').click();const b=await page.evaluate(()=>__AGER__.screenForPlace('roma'));assert.deepEqual(b,a);assert.equal(await page.evaluate(()=>__AGER__.hash()),original);return {region:region.slice(0,1000),camera:a};
 });
 await check('non-Latium world location action keeps geographical context',async()=>{
  await page.locator('[data-view-level="world"]').click();await page.locator('.scales [data-action="scale-world"]').click();const options=await page.locator('#atlas-location option').evaluateAll(es=>es.map(e=>({value:e.value,text:e.textContent})));const option=options.find(o=>/Alexandr/i.test(o.text));assert.ok(option,'Alexandria selectable');await page.locator('#atlas-location').selectOption(option.value);const text=await page.locator('#atlas-inspector').innerText();assert.ok(text.includes(option.text));const link=await page.locator('#atlas-inspector details a').getAttribute('href');assert.ok(link.startsWith('https://pleiades.stoa.org/places/'));
  await page.locator('[data-action="atlas-locate"]').click();assert.equal(await page.evaluate(()=>__AGER__.view()),'world');const xy=await page.evaluate(id=>__AGER__.screenForPlace(id),option.value);assert.ok(xy.x>0&&xy.x<1440&&xy.y>0&&xy.y<900);await page.screenshot({path:out+'/world-alexandria.png'});assert.equal(await page.evaluate(()=>__AGER__.hash()),original);return {option,text,xy,source:link};
 });
 await check('actual application mixer measurable music output and master mute',async()=>{
  await page.locator('[data-panel="settings"]').first().click();await setToggle(page,'#audio-setting',true);await page.waitForFunction(()=>__specAudio.some(s=>s.ctx.state==='running'));
  const set=async(key,v)=>page.locator(`[data-audio-mix="${key}"]`).evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));},v);
  const sample=(action=null)=>page.evaluate(async action=>{const s=__specAudio.at(-1),dest=s.ctx.createMediaStreamDestination();s.gains[0].connect(dest);const chunks=[],rec=new MediaRecorder(dest.stream);rec.ondataavailable=e=>chunks.push(e.data);const started=new Promise(r=>rec.onstart=r);rec.start();await started;await new Promise(r=>setTimeout(r,80));if(action)document.querySelector(action).click();await new Promise(r=>setTimeout(r,1100));const stopped=new Promise(r=>rec.onstop=r);rec.stop();await stopped;const data=await new Blob(chunks).arrayBuffer(),buffer=await s.ctx.decodeAudioData(data);let peak=0,sum=0,n=0;for(let c=0;c<buffer.numberOfChannels;c++)for(const v of buffer.getChannelData(c)){peak=Math.max(peak,Math.abs(v));sum+=v*v;n++;}s.gains[0].disconnect(dest);dest.stream.getTracks().forEach(t=>t.stop());return {peak,rms:Math.sqrt(sum/n),state:s.ctx.state,samples:n,method:'actual master MediaRecorder output decoded to PCM'};},action);
  const readings={};await set('master',.7);
  await set('music',1);await page.waitForTimeout(500);readings.music=await sample();assert.ok(readings.music.peak>.0001,'music has signal');assert.ok(readings.music.peak<1,'music bounded');
  await set('master',0);await page.waitForTimeout(800);readings.muted=await sample();assert.ok(readings.muted.peak<.00001);await setToggle(page,'#audio-setting',false);assert.equal(await page.evaluate(()=>__specAudio.at(-1).ctx.state),'suspended');assert.equal(await page.evaluate(()=>__AGER__.hash()),original);return readings;
 });
 await check('integrated editor outer parcel pointer painting export and Play this world',async()=>{
  await (await advancedControl(page,'[data-panel="editor"]')).click();assert.equal(await page.locator('[data-editor-tile]').count(),9216);await page.locator('[data-editor-brush="terrain"]').selectOption('forest');await page.locator('[data-editor-tile="9215"]').click();assert.equal(await page.evaluate(()=>__AGER__.hash()),original);
  const download=page.waitForEvent('download');await page.locator('[data-editor-action="export"]').click();const d=await download;await d.saveAs(out+'/authored.rworld');await page.locator('[data-editor-action="play"]').click();await page.waitForFunction(()=>__AGER__.snapshot().map.tiles[9215].terrain==='forest');const w=await page.evaluate(()=>__AGER__.snapshot());assert.equal(w.map.width,96);assert.equal(w.map.tiles[9215].terrain,'forest');return {width:w.map.width,outer:w.map.tiles[9215],download:d.suggestedFilename()};
 });
 await check('legacy 28 save imported through real controller unchanged',async()=>{
  const fixture=await page.evaluate(async()=>{const {createWorld,saveWorld,stateHash}=await import('/src/sim.js');const w=createWorld(240);return {text:saveWorld(w),hash:stateHash(w)};});
  await page.locator('[data-panel="settings"]').first().click();await page.locator('#import-file').setInputFiles({name:'legacy.rsave',mimeType:'application/json',buffer:Buffer.from(fixture.text)});await page.waitForFunction(()=>__AGER__.snapshot().map.width===28);assert.equal(await page.evaluate(()=>__AGER__.hash()),fixture.hash);return {width:28,hash:fixture.hash};
 });
 await check('real content profile import custom28 and built-in64 campaign integration',async()=>{
  await page.locator('[data-panel="settings"]').first().click();await (await advancedControl(page,'[data-panel="content"]')).click();const prior=await page.evaluate(()=>__AGER__.hash());await page.locator('#mod-file').setInputFiles(['content/examples/clayworks.rmod','content/examples/efficient-clayworks.rmod']);await page.waitForSelector('[data-mod-key="example.efficient-clayworks@1.0.0"]');
  for(const key of ['example.clayworks@1.0.0','example.efficient-clayworks@1.0.0']){await page.locator(`[data-mod-key="${key}"]`).check();await page.waitForTimeout(150);}
  await page.waitForSelector('#scenario option[value="clay-colony"]',{state:'attached'});assert.equal(await page.evaluate(()=>__AGER__.hash()),prior);await page.keyboard.press('Escape');await page.locator('[data-panel="settings"]').first().click();await (await advancedControl(page,'[data-action="menu"]')).click();await pickCampaign(page,'clay-colony');await ungoverned(page);await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();let w=await page.evaluate(()=>__AGER__.snapshot());assert.equal(w.map.width,28);assert.ok(w.content.buildings.claypit);assert.equal(w.options.scenario,'clay-colony');
  await page.locator('[data-panel="settings"]').first().click();await (await advancedControl(page,'[data-action="menu"]')).click();await pickCampaign(page,'harbor');await ungoverned(page);await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();w=await page.evaluate(()=>__AGER__.snapshot());assert.equal(w.map.width,96);assert.ok(w.content.buildings.claypit);assert.equal(w.geography.placeId,'ostia');return {customWidth:28,builtinWidth:w.map.width,packs:w.content.packs};
 });
 await check('mixer persisted and narrow layout no horizontal overflow',async()=>{
  await page.reload();await oldTown(page);await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();await page.locator('[data-panel="settings"]').first().click();assert.equal(await page.locator('#audio-setting').isChecked(),false);assert.equal(await page.locator('[data-audio-mix="master"]').inputValue(),'0');await page.keyboard.press('Escape');await page.setViewportSize({width:390,height:844});await page.locator('[data-view-level="world"]').click();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await page.screenshot({path:out+'/mobile.png'});return {width:390};
 });
 await check('no page errors and runtime no external HTTP requests',async()=>{assert.deepEqual(errors,[]);assert.deepEqual(external,[]);return {errors,external};});
}finally{await browser.close();await writeFile(out+'/browser-results.json',JSON.stringify({results,errors,external},null,2));}
if(results.some(r=>r.status==='FAIL'))process.exitCode=1;
