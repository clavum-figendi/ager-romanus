import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {build} from 'esbuild';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir,open,unlink} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {assembleHTML} from '../tools/build.mjs';
import {createWorld,command,saveWorld,stateHash} from '../src/sim.js';
import {resolveContent} from '../src/content.js';
const root=resolve('.'),out=resolve('artifacts/public-projects');await mkdir(out,{recursive:true});
const lockPath=(await import('node:path')).join(process.env.AGER_WORK||(await import('node:os')).tmpdir(),'public-projects-browser.lock');const lock=await open(lockPath,'wx');
let browser,server;
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const protectedFiles=['dist/Ager Romanus.html','dist/Ager-Romanus-server.mjs','dist/SHA256SUMS.txt'];
const before=Object.fromEntries(await Promise.all(protectedFiles.map(async p=>[p,sha(await readFile(p))])));
try{
 const result=await build({entryPoints:['src/main.js'],bundle:true,format:'iife',target:'es2022',write:false});
 const html=assembleHTML(await readFile('index.html','utf8'),await readFile('styles.css','utf8'),result.outputFiles[0].text);
 server=createServer(async(req,res)=>{try{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/'){res.setHeader('Content-Type','text/html');res.end(html);return;}
  const file=resolve(root,'.'+decodeURIComponent(path));if(!file.startsWith(root+sep)||path.includes('..')){res.writeHead(403).end();return;}
  res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'})[extname(file)]??'application/octet-stream');res.end(await readFile(file));
 }catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}`;
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{if(!localStorage.getItem('ager-romanus.settings.v1'))localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({graphicsQuality:'canvas',audio:false}));});
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__AGER__);
 const content=resolveContent([{manifest:{id:'crew-ui-fixture',version:'1.0.0',dependencies:{}},content:{scenarios:{'crew-pressure':{id:'crew-pressure',name:'Finite crew UI fixture',startYearBCE:240,geography:'Fictional test fixture',office:'duumvir',history:[],climate:'normal',initial:{levy:{workers:246,days:180}}}}}}]);
 const w=createWorld(73,{contractRevision:'contracts-v1',content,scenario:'crew-pressure'});
 for(const tile of [319,320])assert.equal(command(w,{type:'build',building:'well',tile}).ok,true);
 const importWorld=async(world)=>{await page.locator('#import-file').setInputFiles({name:'projects.rsave',mimeType:'application/json',buffer:Buffer.from(saveWorld(world))});await page.waitForFunction(h=>__AGER__.hash()===h,stateHash(world));};
 await importWorld(w);await page.evaluate(()=>__AGER__.open('economy'));
 const form=()=>page.locator('#public-projects form[data-construction-project="319"]');
 assert.equal(await form().count(),1,'Accounts exposes an actual public project control');
 await form().locator('[name="priority"]').fill('10');await form().locator('[name="crew"]').fill('24');
 await form().locator('button[type="submit"]').focus();await page.keyboard.press('Enter');
 let after=await page.evaluate(()=>__AGER__.snapshot());
 assert.equal(after.map.tiles[319].building.priority,10);assert.equal(after.map.tiles[319].building.crew,24);
 assert.deepEqual([after.treasury,after.timber,after.stone],[w.treasury,w.timber,w.stone]);
 assert.equal(await page.evaluate(()=>document.activeElement?.dataset?.constructionApply),'319','focus survives accepted rerender');
 await page.locator('.modal-notice',{hasText:'priority 10, a crew of up to 24'}).waitFor();
 assert.match(await form().locator('..').innerText(),/Workers on site: 18/);
 await form().locator('..').locator('[data-tile="319"]').click();
 assert.equal(await page.locator('#inspector form[data-construction-project="319"]').count(),1);
 assert.doesNotMatch(await page.locator('#inspector').textContent(),/Available labour below one work crew/,'inspector must not confuse reserved labour with an absent construction crew');
 await page.locator('#pause').click();await page.waitForFunction(()=>__AGER__.snapshot().day>=2);await page.locator('#pause').click();
 const progressed=await page.evaluate(()=>__AGER__.snapshot());
 assert.ok(progressed.map.tiles[319].building.work>=36);assert.equal(progressed.map.tiles[320].building.work,0,'UI-selected priority receives the constrained crew');
 await page.evaluate(()=>__AGER__.open('economy'));
 await form().locator('[name="crew"]').fill('25');await form().locator('button[type="submit"]').click();
 assert.equal((await page.evaluate(()=>__AGER__.snapshot())).map.tiles[319].building.crew,24,'native bounds reject oversize crew');
 await form().locator('[name="crew"]').fill('0');await form().locator('button[type="submit"]').click();
 after=await page.evaluate(()=>__AGER__.snapshot());assert.equal(after.map.tiles[319].building.crew,0);
 const savedHash=await page.evaluate(()=>__AGER__.hash());await page.keyboard.press('Escape');await page.locator('[data-action="game-menu"]').click();await page.locator('[data-action="save"]').click();
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__AGER__);await page.locator('[data-action="continue"]').click();
 assert.equal(await page.evaluate(()=>__AGER__.hash()),savedHash);
 await page.evaluate(()=>__AGER__.open('economy'));
 await page.setViewportSize({width:800,height:900});await form().scrollIntoViewIfNeeded();
 assert.ok(await form().evaluate(el=>el.scrollWidth<=el.clientWidth+1),'project form fits narrow desktop');
 await page.screenshot({path:resolve(out,'accounts.png')});
 // Visible authority loss is not a disabled-only security boundary: sim tests
 // separately submit the same command without either capability.
 const lost=structuredClone(after);for(const cap of Object.keys(lost.authority))lost.authority[cap]=false;
 // Use the authoritative office holder rather than a forged save capability.
 const office=lost.society.offices.find(o=>o.id===lost.society.primaryOffice);office.holder='fabia';
 await importWorld(lost);await page.evaluate(()=>__AGER__.open('economy'));
 assert.equal(await form().locator('button[type="submit"]').isDisabled(),true);
 assert.match(await page.locator('#public-projects').innerText(),/Your office may not order public works/);
 const legacy=createWorld(73);await importWorld(legacy);await page.evaluate(()=>__AGER__.open('economy'));
 assert.equal(await page.locator('#public-projects').count(),0);
 assert.deepEqual(errors,[]);
 const afterFiles=Object.fromEntries(await Promise.all(protectedFiles.map(async p=>[p,sha(await readFile(p))])));assert.deepEqual(afterFiles,before);
 const files=['src/sim.js','src/main.js','src/construction-ui.js','tests/public-projects.test.js','tests/public-projects.browser.mjs','index.html','styles.css'];
 const hashes=Object.fromEntries(await Promise.all(files.map(async p=>[p,sha(await readFile(p))])));
 await writeFile(resolve(out,'receipt.json'),JSON.stringify({status:'PASS',browser:browser.version(),url,htmlSHA256:sha(html),hashes,protectedBefore:before,protectedAfter:afterFiles,savedHash,progress:{day:progressed.day,preferredWork:progressed.map.tiles[319].building.work,otherWork:progressed.map.tiles[320].building.work},errors},null,2));
 console.log('Public projects browser PASS: real Accounts form, keyboard submit, bounded crew/pause, municipal cost unchanged, focus/status, save/reload, office-loss lockout, legacy hidden, 800px layout; persistent dist unchanged.');
}finally{await browser?.close();if(server)await new Promise(r=>server.close(r));await lock.close();await unlink(lockPath);}
