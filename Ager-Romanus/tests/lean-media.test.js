import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {build} from 'esbuild';
import {findDataUrls,leanMedia,mediaBlocks,mediaManifest} from '../tools/lean-media.mjs';
import {assembleHTML} from '../tools/build.mjs';
const payload=Buffer.alloc(2048,7).toString('base64');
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
