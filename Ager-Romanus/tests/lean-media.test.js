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
