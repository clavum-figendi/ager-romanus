import {advancedControl} from './browser-fixture-navigation.mjs';
// Focused presentation regressions.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {HISTORICAL_CLAIMS,SOURCE_RECORDS,claimsFor} from '../src/knowledge.js';
import {createWorld,saveWorld} from '../src/sim.js';
import {resolveContent} from '../src/content.js';
import {openCompat} from './helpers/welcome.mjs';
const out=process.env.PROBE_OUT||'artifacts/presentation-regressions';await mkdir(out,{recursive:true});
const results=[],errors=[];
const check=async(name,fn)=>{try{const data=await fn();results.push({name,status:'PASS',data});console.log('PASS',name,JSON.stringify(data));}catch(e){results.push({name,status:'FAIL',error:e.stack});console.log('FAIL',name,e.stack);await page?.keyboard.press('Escape');}};
const browser=await chromium.launch({headless:true});let host,page;
try{
 page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(30000);page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({graphicsQuality:'low',audio:false,reducedMotion:true,guide:false})));
 await page.goto('http://127.0.0.1:4173');if(!await page.locator('#rules-mode').isVisible())await page.locator('.welcome-options > summary').click();await (await openCompat(page)).locator('#contract-revision').selectOption('legacy');await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();await page.waitForFunction(()=>__AGER__.graphics().frames>0);
 const hash=await page.evaluate(()=>__AGER__.hash());
 const well=await page.evaluate(()=>__AGER__.snapshot().map.tiles.find(t=>t.building?.type==='well').id);
 const city=()=>page.evaluate(id=>__AGER__.screenForTile(id),well);
 const atlas=()=>page.evaluate(()=>({a:__AGER__.screenForPlace('ostia'),b:__AGER__.screenForPlace('roma')}));
 const distance=p=>Math.hypot(p.a.x-p.b.x,p.a.y-p.b.y);
 const level=async id=>{await page.locator(`[data-view-level="${id==='city'?'city':'world'}"]`).click();if(id!=='city'&&await page.evaluate(()=>__AGER__.regional().level)!==id)await page.locator('[data-action="outer-atlas"]').click();};
 await check('both atlas cameras consume focused +/- once and retain city and other atlas',async()=>{
  const c=await city(),saved={};for(const id of ['region','world']){await level(id);saved[id]=await atlas();}
  const evidence=[];
  for(const id of ['region','world']){
   await level(id);const start=await atlas();await page.locator('#atlas').focus();await page.keyboard.press('+');const plus=await atlas();assert.ok(Math.abs(distance(plus)/distance(start)-1.2)<1e-9,'Focused atlas must zoom exactly once');await level('city');assert.deepEqual(await city(),c,'Atlas + changed hidden city camera');await level(id);await page.locator('#atlas').focus();
   await page.keyboard.press('-');assert.deepEqual(await atlas(),start);await level('city');assert.deepEqual(await city(),c,'Atlas - changed hidden city camera');await level(id);await page.locator('#atlas').focus();await page.keyboard.press('ArrowRight');const pan=await atlas();assert.equal(pan.a.x,start.a.x-70);await page.keyboard.press('Home');assert.deepEqual(await atlas(),saved[id]);
   await level(id==='world'?'region':'world');assert.deepEqual(await atlas(),saved[id==='world'?'region':'world']);await level('city');assert.deepEqual(await city(),c,'Atlas input changed hidden city camera');evidence.push({id,start,plus});
  }return evidence;
 });
 await check('unfocused atlas shortcuts target visible view; city +/- remains operational',async()=>{
  await level('city');const c=await city();await page.locator('#world').focus();await page.keyboard.press('+');assert.notDeepEqual(await city(),c);await page.keyboard.press('-');const restored=await city();assert.ok(Math.hypot(restored.x-c.x,restored.y-c.y)<1e-9);
  const evidence=[];for(const id of ['region','world']){await level(id);const a=await atlas();await page.locator('#atlas').focus();await page.locator('#atlas').evaluate(el=>el.blur());assert.equal(await page.evaluate(()=>document.activeElement.tagName),'BODY');await page.keyboard.press('+');const b=await atlas();assert.ok(Math.abs(distance(b)/distance(a)-1.2)<1e-9,'Global zoom must target visible atlas exactly once');await page.keyboard.press('-');const z=await atlas();assert.ok(Math.abs(distance(z)-distance(a))<1e-9);evidence.push({id,a,b});}
  await level('city');assert.deepEqual(await city(),restored);return evidence;
 });
 await check('trade instructions remain visible while limitations are optional',async()=>{
  await page.locator('.rail [data-hub="trade"]').click();if(await page.locator('#hub-tabs [data-panel="region"]').count())await page.locator('#hub-tabs [data-panel="region"]').click();const body=page.locator('#modal-body');const visible=await body.innerText();assert.match(visible,/Dashed links are closed for now/);assert.ok(!visible.includes('Geography and numerical parameters are gameplay abstractions.'));
  const details=body.locator('details').filter({has:page.locator('summary',{hasText:'Routes · time, cost'})});assert.equal(await details.getAttribute('open'),null);await details.locator('summary').click();assert.match(await details.innerText(),/Coins per 100/);await page.keyboard.press('Escape');return {visible};
 });
 await check('optional Civilopedia register renders original claims and source records, quotations primary',async()=>{
  await page.locator('.rail [data-hub="records"]').click();if(await page.locator('#hub-tabs [data-panel="history"]').count())await page.locator('#hub-tabs [data-panel="history"]').click();await page.locator('[data-history="agriculture"]').click();const body=page.locator('#modal-body');assert.ok(await body.locator('.ancient-passage').count()>0);const evidence=body.locator('details').filter({has:page.locator('summary',{hasText:'Sources & evidence register'})});assert.equal(await evidence.getAttribute('open'),null);assert.equal(await body.locator('[data-claim-id]').first().isVisible(),false);await evidence.locator('summary').first().click();
  const ids=await body.locator('[data-claim-id]').evaluateAll(es=>es.map(e=>e.dataset.claimId));assert.deepEqual(ids,claimsFor('agriculture').map(c=>c.id));await page.locator('[data-action="all-history"]').click();await page.locator('[data-history="art"]').click();
  const all=body.locator('details').filter({has:page.locator('summary',{hasText:'Sources & evidence register'})});await all.locator('summary').first().click();assert.deepEqual(await body.locator('[data-claim-id]').evaluateAll(es=>es.map(e=>e.dataset.claimId)),HISTORICAL_CLAIMS.map(c=>c.id));
  for(const c of HISTORICAL_CLAIMS){const item=body.locator(`[data-claim-id="${c.id}"]`);await item.locator('summary').click();const text=await item.textContent();for(const value of [c.statement,c.classification,c.chronology,c.geography,c.abstraction])assert.ok(text.includes(value),`${c.id}: missing ${value}`);for(const ref of c.sources){const s=SOURCE_RECORDS[ref.id];for(const value of [s.author,s.work,ref.passage,s.kind,s.language,s.date,s.bias])assert.ok(text.includes(value),`${c.id}: missing source ${value}`);assert.ok(await item.locator('a').evaluateAll((es,url)=>es.some(e=>e.href===url),s.url));}}
  await page.screenshot({path:out+'/civilopedia-register.png'});await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);return {allClaims:HISTORICAL_CLAIMS.length,agricultureClaims:ids};
 });
 await check('actual default evidence campaign explains unsupported multiplayer without changing offline authority',async()=>{
  const before=await page.evaluate(()=>({hash:__AGER__.hash(),options:__AGER__.snapshot().options}));assert.equal(before.options.evidenceProfile,'mediterranean-v1');
  await page.locator('[data-panel="settings"]').first().click();await (await advancedControl(page,'[data-action="network-panel"]')).click();const body=page.locator('#modal-body'),text=await body.innerText();
  for(const phrase of ['Network evidence profiles are unsupported','mediterranean-v1','Released calendar','new campaign','does not convert'])assert.ok(text.includes(phrase),phrase);
  assert.ok(!text.includes('node server.mjs'));assert.equal(await page.locator('[data-action="network-connect"]').isDisabled(),true);assert.equal(await page.locator('#network-name').inputValue(),'Ostia');
  assert.equal(await page.evaluate(()=>__AGER__.hash()),before.hash);await page.keyboard.press('Escape');return {text,options:before.options,hash:before.hash};
 });
 await check('displayed immersive startup command launches compatible real host and joins through actual lobby',async()=>{
  await page.locator('[data-panel="settings"]').first().click();await (await advancedControl(page,'[data-action="menu"]')).click();if(!await (await openCompat(page)).locator('#evidence-profile').isVisible())if(!await page.locator('#rules-mode').isVisible())await page.locator('.welcome-options > summary').click();await (await openCompat(page)).locator('#evidence-profile').selectOption('legacy-v1');await (await openCompat(page)).locator('#contract-revision').selectOption('legacy');await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();
  const options=await page.evaluate(()=>__AGER__.snapshot().options);assert.equal(Object.hasOwn(options,'evidenceProfile'),false);assert.equal(options.rules,'living');
  await page.locator('[data-panel="settings"]').first().click();await (await advancedControl(page,'[data-action="network-panel"]')).click();const body=page.locator('#modal-body');const command=await body.locator('code').first().innerText();assert.match(command,/^node server\.mjs .*--expanded/);assert.equal(await page.locator('#network-name').inputValue(),'Ostia');assert.ok(!(await body.innerText()).includes('Tokens are never displayed'));
  const details=body.locator('details').filter({has:page.locator('summary',{hasText:'Connection & security details'})});await details.locator('summary').first().click();const security=await details.innerText();for(const phrase of ['Do not expose','session storage','Tokens are never displayed or put in URLs','no account recovery'])assert.ok(security.includes(phrase));
  // The operator archive ships dist/Ager-Romanus-server.mjs as server.mjs.
  const args=command.split(/\s+/).slice(1);args[0]='dist/Ager-Romanus-server.mjs';args.push('--port','0');host=spawn(process.execPath,args,{cwd:process.cwd(),stdio:['ignore','pipe','pipe']});let output='';host.stdout.on('data',d=>output+=d);host.stderr.on('data',d=>output+=d);const until=Date.now()+20000;while(!/listening on 127\.0\.0\.1:\d+/.test(output)){if(host.exitCode!==null||Date.now()>until)throw new Error('Host startup failed: '+output);await new Promise(r=>setTimeout(r,100));}
  const port=output.match(/listening on 127\.0\.0\.1:(\d+)/)[1],url=`http://127.0.0.1:${port}`,hello=await (await fetch(url+'/hello')).json();assert.equal(hello.contentHash,await page.evaluate(()=>__AGER__.snapshot().contentHash));
  await page.locator('#network-url').fill(url);await page.locator('[data-action="network-connect"]').click();await page.waitForFunction(()=>document.querySelector('#network-status')?.textContent.startsWith('Connected'));const width=await page.evaluate(()=>__AGER__.snapshot().map.width);assert.equal(width,64);await writeFile(out+'/real-host.log',output);await page.locator('[data-action="network-disconnect"]').click();return {command,hello,mapWidth:width,options,security};
 });
 await check('imported legacy and custom campaigns display their own setup, not builtin immersive instructions',async()=>{
  const content=resolveContent([{manifest:{id:'test.instructions',version:'1.0.0',dependencies:{}},content:{commodities:{clay:{name:'Clay',unit:'basket',initial:7}}}}]);
  const evidence=[];
  for(const [id,w]of [['legacy',createWorld(240,{scenario:'wartime-218'})],['custom',createWorld(240,{content})]]){
   await page.locator('#import-file').setInputFiles({name:id+'.rsave',mimeType:'application/json',buffer:Buffer.from(saveWorld(w))});await page.waitForFunction(hash=>__AGER__.snapshot().contentHash===hash,w.contentHash);await page.locator('[data-panel="settings"]').first().click();await (await advancedControl(page,'[data-action="network-panel"]')).click();const body=page.locator('#modal-body'),text=await body.innerText();assert.equal(await page.evaluate(()=>__AGER__.snapshot().map.width),28);
   if(id==='legacy'){const command=await body.locator('code').first().innerText();assert.ok(!command.includes('--immersive'));assert.ok(command.includes('--scenario wartime-218'));evidence.push({id,command});}else{assert.match(text,/same local packs/);assert.ok(text.includes(w.contentHash));assert.ok(text.includes('--expanded for packs'));assert.ok(!text.includes('node server.mjs'));evidence.push({id,text});}
   await page.keyboard.press('Escape');
  }return evidence;
 });
 await check('no application page errors',async()=>{assert.deepEqual(errors,[]);return errors;});
}finally{if(host&&host.exitCode===null){host.kill('SIGTERM');await once(host,'exit');}await browser.close();await writeFile(out+'/'+(process.env.PROBE_PHASE||'focused-results')+'.json',JSON.stringify(results,null,2));}
if(results.some(r=>r.status==='FAIL'))process.exitCode=1;
