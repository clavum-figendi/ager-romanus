import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {build} from 'esbuild';
import {findDataUrls,leanMedia,mediaBlocks,mediaManifest,soundsBeside,takeLandforms,takeRelief} from '../tools/lean-media.mjs';
import * as landforms from '../content/geography/landforms.js';
import reliefs from '../content/geography/colony-relief.js';
import {assembleHTML} from '../tools/build.mjs';
const payload=Buffer.alloc(2048,7).toString('base64');
test('offline paintings unpack once on use, sharing their URL with catalogue entries',async()=>{
 const root=await mkdtemp(join(tmpdir(),'ager-pictures-')),entry=join(root,'art.js');
 const url='data:image/webp;base64,'+payload;
 let objectURL;
 try{
  await writeFile(entry,"export {default as map} from './itinerary-art.js';export {POSTERS} from './stage-plates.js';export {R} from './pack.js'");
  await writeFile(join(root,'itinerary-art.js'),`export default '${url}';`);
  await writeFile(join(root,'stage-plates.js'),`export const POSTERS = Object.freeze({play: "${url}"});`);
  await writeFile(join(root,'pack.js'),`export const R={"map":"${url}"};`);
  const lean=leanMedia({root,full:true}),out=await build({entryPoints:[entry],bundle:true,format:'esm',write:false,plugins:[lean.plugin]});
  const js=out.outputFiles[0].text;
  assert.ok(!js.includes(payload));
  assert.equal(lean.media.size,1);
  const [file]=mediaManifest(lean.media);assert.equal(file.uses.length,3);
  let reads=0;
  globalThis.document={getElementById(id){
   assert.equal(id,'ager-media-'+file.id);
   return {dataset:{mime:file.mime},readBytes(){reads++;return Buffer.from(payload,'base64');}};
  }};
  const art=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
  assert.equal(reads,0);
  objectURL=String(art.map);
  assert.match(objectURL,/^blob:/);
  assert.equal(String(art.POSTERS.play),objectURL);
  assert.equal(art.R.map,objectURL);
  assert.equal(reads,1);
  const response=await fetch(objectURL);
  assert.equal(response.headers.get('content-type'),'image/webp');
  assert.equal(Buffer.from(await response.arrayBuffer()).toString('base64'),payload);
 }finally{
  if(objectURL)URL.revokeObjectURL(objectURL);
  delete globalThis.document;
  await rm(root,{recursive:true,force:true});
 }
});
test('the recordings of towns and occasions lie beside the page and are fetched when one is asked for',async()=>{
 const root=await mkdtemp(join(tmpdir(),'ager-apart-')),entry=join(root,'situation-recordings.js');
 try{
  await writeFile(entry,`export const R={"ar-town-ostia":"data:audio/ogg;base64,${payload}","ar-select-wax":"data:audio/ogg;base64,${Buffer.alloc(2048,9).toString('base64')}"};`);
  const lean=leanMedia({root,full:true}),out=await build({entryPoints:[entry],bundle:true,format:'esm',write:false,plugins:[lean.plugin]});
  assert.deepEqual([[...lean.media.values()],[...lean.apart.values()]].map(l=>l.map(m=>m.uses[0].split('#')[1])),[['ar-select-wax'],['ar-town-ostia']]);
  assert.ok(!mediaBlocks(lean.media,true,lean.apart).includes(payload)&&mediaBlocks(lean.media,true,lean.apart).includes('"file":"Ager Romanus sounds.js"'));
  const asked=[];globalThis.document={createElement:()=>({}),head:{append(s){asked.push(s.src);(0,eval)(soundsBeside(lean.apart));s.onload();}}};
  const {R}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
  assert.deepEqual(asked,[],'nothing is fetched at the start');assert.equal(await R['ar-town-ostia'],'data:audio/ogg;base64,'+payload);await R['ar-town-ostia'];assert.deepEqual(asked,['Ager%20Romanus%20sounds.js'],'and once for all of them');
 }finally{delete globalThis.document;delete globalThis.agerSounds;await rm(root,{recursive:true,force:true});}
});
test('the shipped colony pictures and shore recording stay lazy after packing', async () => {
 const root=join(import.meta.dirname,'..'),lean=leanMedia({root,full:true});
 const out=await build({stdin:{contents:"export { CITY_MEDIA } from './src/city-media.js'; export { SITUATION_RECORDINGS } from './src/situation-recordings.js';",resolveDir:root},bundle:true,format:'esm',write:false,plugins:[lean.plugin]});
 // A module import has no document here. Neither image reads nor an attempt
 // to append the sound script should occur before the first property access.
 const {CITY_MEDIA,SITUATION_RECORDINGS}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
 for(const key of ['scene-tarracina-329','scene-fregellae-328'])
  assert.equal(typeof Object.getOwnPropertyDescriptor(CITY_MEDIA,key)?.get, 'function', key);
 assert.equal(typeof Object.getOwnPropertyDescriptor(SITUATION_RECORDINGS,'ar-town-tarracina')?.get,'function');
});

test('later music lies beside the page, and the pieces of the first score inside it',async()=>{
 const root=await mkdtemp(join(tmpdir(),'ager-later-')),entry=join(root,'audio-pack-data.js'),other=Buffer.alloc(2048,5).toString('base64');
 try{
  await writeFile(entry,`export const AUDIO_PACK={"juno":{"bus":"music","path":"music/Juno_Protect_You.ogg","url":"data:audio/ogg;base64,${payload}"},"pillars":{"bus":"music","path":"music/The_Pillars_of_Hercules.ogg","url":"data:audio/ogg;base64,${other}"}};`);
  const lean=leanMedia({root,full:true});await build({entryPoints:[entry],bundle:true,format:'esm',write:false,plugins:[lean.plugin]});
  assert.deepEqual([[...lean.media.values()],[...lean.apart.values()]].map(l=>l.map(m=>m.base64)),[[payload],[other]]);
 }finally{await rm(root,{recursive:true,force:true});}
});
test('data URL scanner finds only large base64 payloads with their keys',()=>{
 const text=`export const X={"big":"data:audio/ogg;base64,${payload}","small":"data:image/png;base64,AAAA"};`;
 const [f,...rest]=findDataUrls(text);
 assert.equal(rest.length,0);assert.equal(f.key,'big');assert.equal(f.mime,'audio/ogg');assert.equal(f.base64,payload);
 assert.equal(text.slice(f.start,f.end),`"big":"data:audio/ogg;base64,${payload}"`);
});
test('lean media lifts payloads into deduplicated DOM blocks behind lazy getters, with provenance',async()=>{
 const root=await mkdtemp(join(tmpdir(),'ager-lean-')),entry=join(root,'pack.js');
 try{
  await writeFile(entry,`export const textures={"a":"data:image/png;base64,${payload}","b":"data:image/png;base64,${payload}"};`);
  const lean=leanMedia({root,full:true}),out=await build({entryPoints:[entry],bundle:true,format:'esm',write:false,plugins:[lean.plugin]});
  const js=out.outputFiles[0].text;
  assert.ok(!js.includes(payload)&&/get a\(\)|get "a"\(\)/.test(js));
  const [m]=mediaManifest(lean.media);
  assert.equal(lean.media.size,1);assert.deepEqual(m.uses,['pack.js#a','pack.js#b']);assert.equal(m.settings,'original');assert.equal(m.source.length,64);
  const html=assembleHTML('<script type="module" src="src/main.js"></script>','',js,mediaBlocks(lean.media));
  assert.ok(html.indexOf(`id="ager-media-${m.id}"`)<html.indexOf('<script>'));
  assert.ok(html.includes(`data-mime="image/png">${payload}</script>`)&&html.includes('id="ager-media-manifest"'));
 }finally{await rm(root,{recursive:true,force:true});}
});
test('the land and the relief of each town leave the script as one file, and every sheet is found again in it',async()=>{
 const files=[],place=bytes=>JSON.stringify(files.push(bytes)-1),read=async text=>import('data:text/javascript;base64,'+Buffer.from(text).toString('base64')),found=(file,[at,size])=>files[file].subarray(at,at+size).toString('base64');
 const land=await read(takeLandforms(landforms,place)),{default:relief}=await read(takeRelief(reliefs,place));assert.deepEqual(land.SHEETS,landforms.SHEETS);
 for(const [id,[scale,...sheets]] of Object.entries(landforms.default)){const {file,parts}=land.default[id];assert.deepEqual(parts[0],scale);assert.deepEqual(parts.slice(1).map(ref=>found(file,ref)),sheets,id);}
 for(const [id,list] of Object.entries(reliefs)){const {file,grids}=relief[id];list.forEach((grid,i)=>grid?assert.equal(found(file,grids[i][3]),grid[3],id):assert.equal(grids[i],grid));}
 assert.equal(files.length,Object.keys(landforms.default).length+Object.keys(reliefs).length);
});
