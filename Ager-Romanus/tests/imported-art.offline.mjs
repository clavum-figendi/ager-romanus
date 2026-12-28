import {getBuildings} from '../src/sim.js';
import {housingStanding,houseLevel,houseTradition,noise,visualFor} from '../src/scene-model.js';
import {openOffline} from './helpers/offline.mjs';
// MIT test. Build only a scratch candidate; never mutate dist/release artifacts.
import {writeFile,mkdir} from 'node:fs/promises';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import {tmpdir} from 'node:os';import {createHash} from 'node:crypto';import {chromium} from 'playwright';import assert from 'node:assert/strict';import {buildGame} from '../tools/build.mjs';
const output=resolve(process.env.TMPDIR||tmpdir(),'ager-reference-art-offline.html'),out='artifacts/imported-art';await mkdir(out,{recursive:true});
const html=await buildGame({candidateOnly:true});
await writeFile(output,html);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const errors=[],requests=[];
try{const page=await browser.newPage({viewport:{width:1440,height:1000}});page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'||/GL_INVALID_(VALUE|OPERATION)|Shader Error/.test(m.text()))errors.push(m.text());});await page.route(/^https?:/,r=>{requests.push(r.request().url());return r.abort();});await page.addInitScript(()=>{localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({graphicsQuality:'auto',audio:false,reducedMotion:true,guide:false}));});await openOffline(page,pathToFileURL(output).href);await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();await page.waitForFunction(()=>__AGER__.graphics().artReady&&__AGER__.graphics().frames>=1);const graphics=await page.evaluate(()=>__AGER__.graphics());assert.equal(graphics.mapWidth,96);assert.equal(graphics.art.loaded,16);
// Surveyed Ostia deals its models out by the parcel's own number, scattered. Huts use procedural geometry.
const w=await page.evaluate(()=>__AGER__.snapshot());
const defs=getBuildings(w),standing=housingStanding(w.map,defs);
const expected={};
for(const tile of w.map.tiles){
 if(!tile.building||visualFor(tile.building.type,defs)!=='housing')continue;
 // A house nobody has kept up is a heap of its own stones.
 if(!tile.building.condition)continue;
 const rank=standing.get(tile.id),level=houseLevel(tile,rank);
 if((rank==='hut'&&level===1)||houseTradition(w.geography,tile,level))continue;
 // Some low houses are drawn as two wings round a work yard, without an imported model.
 if(w.civic?.roll&&level<=2&&noise(tile.id,921)<.29)continue;
 const id='roman_house_'+'abcd'[Math.floor(noise(tile.id,29)*4096)%4];
 expected[id]=(expected[id]??0)+1;
}
assert.ok(Object.keys(expected).length>0);
assert.deepEqual(Object.fromEntries(Object.entries(graphics.artCounts).filter(([id])=>id.startsWith('roman_house_'))),expected);
await page.screenshot({path:out+'/offline-file-play.png'});assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);const result={output,sha256:createHash('sha256').update(html).digest('hex'),bytes:Buffer.byteLength(html),graphics,requests,errors,scope:'Scratch candidate assembled with existing build assembler; not a release package or license/signoff substitute.'};await writeFile(out+'/offline.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));}finally{await browser.close();}
