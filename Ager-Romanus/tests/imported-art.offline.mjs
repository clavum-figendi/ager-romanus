import {waysOf,dwelling,premises} from '../src/building-ways.js';
import {getBuildings} from '../src/sim.js';
import {housingStanding,houseLevel,visualFor} from '../src/scene-model.js';
import {openOffline} from './helpers/offline.mjs';
// MIT test. Build only a scratch candidate; never mutate dist/release artifacts.
import {readFile,writeFile,mkdir} from 'node:fs/promises';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import {tmpdir} from 'node:os';import {createHash} from 'node:crypto';import {chromium} from 'playwright';import assert from 'node:assert/strict';import {buildGame} from '../tools/build.mjs';
const checkout=process.argv.includes('--checkout'),packed=checkout||process.argv.includes('--built');
const output=checkout?resolve('Ager Romanus.html'):packed?resolve('dist/Ager Romanus.html'):resolve(process.env.TMPDIR||tmpdir(),'ager-reference-art-offline.html'),out='artifacts/imported-art';await mkdir(out,{recursive:true});
const html=packed?await readFile(output,'utf8'):await buildGame({candidateOnly:true});
if(!packed)await writeFile(output,html);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const errors=[],requests=[];
try{const page=await browser.newPage({viewport:{width:1440,height:1000}});page.setDefaultTimeout(150000);page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'||/GL_INVALID_(VALUE|OPERATION)|Shader Error/.test(m.text()))errors.push(m.text());});await page.route(/^https?:/,r=>{requests.push(r.request().url());return r.abort();});await page.addInitScript(()=>{localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({graphicsQuality:'auto',audio:false,reducedMotion:true,guide:false}));});await openOffline(page,pathToFileURL(output).href);await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();await page.waitForFunction(()=>__AGER__.graphics().artReady&&__AGER__.graphics().frames>=1);const graphics=await page.evaluate(()=>__AGER__.graphics());assert.equal(graphics.mapWidth,96);assert.equal(graphics.art.loaded,19);
// Surveyed Ostia uses the same local plots in SwiftShader as in the full renderer.
const w=await page.evaluate(()=>__AGER__.snapshot());
const defs=getBuildings(w),standing=housingStanding(w.map,defs),ways=waysOf(w.geography,w);
const expected={};
for(const tile of w.map.tiles){
 if(tile.building?.progress!==100||tile.building.condition===0)continue;
 const type=visualFor(tile.building.type,defs);
 if(!['housing','farm','workshop','granary','smithy'].includes(type))continue;
 const rank=standing.get(tile.id);
 const {key}=type==='housing'?dwelling(ways,tile.id,houseLevel(tile,rank),rank):premises(ways,type,tile.id);
 expected[key]=(expected[key]??0)+1;
}
assert.ok(Object.keys(expected).length>0);
assert.deepEqual(Object.fromEntries(Object.entries(graphics.artCounts).filter(([key])=>key.includes('@'))),expected);
assert.equal(Object.keys(graphics.artCounts).some(key=>key.startsWith('roman_house_')),false);
await page.screenshot({path:out+'/offline-file-play.png'});assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);const result={output,sha256:createHash('sha256').update(html).digest('hex'),bytes:Buffer.byteLength(html),graphics,requests,errors,scope:checkout?'Checked-in local page':packed?'Built page from dist/':'Scratch candidate assembled with existing build assembler; not a release package or license/signoff substitute.'};await writeFile(out+'/offline.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));}finally{await browser.close();}
