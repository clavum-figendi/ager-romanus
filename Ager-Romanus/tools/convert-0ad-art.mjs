// Reproducible offline COLLADA flattening. Tool code MIT; output art CC BY-SA 3.0.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {execFileSync} from 'node:child_process';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const pack=resolve(root,'assets/0ad'),art=resolve(pack,'originals/binaries/data/mods/public/art');
const roman=['roman_house_a','roman_house_b','roman_house_c','roman_house_d','rome_fc','rome_workshop','rome_storehouse'];
const regional=JSON.parse(await readFile(resolve(pack,'regional-art.json'),'utf8'));
const names=[...roman,...Object.keys(regional.models)];
const source=`import {ColladaLoader} from 'three/addons/loaders/ColladaLoader.js';import * as THREE from 'three';
window.flatten=(xml)=>{const s=new ColladaLoader().parse(xml,'').scene;s.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(s),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
const scale=.88/Math.max(size.x,size.z),attributes={position:[],normal:[],uv:[],uv1:[]};let meshCount=0;
s.traverse(o=>{if(!o.isMesh)return;meshCount++;const g=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld);if(!g.attributes.uv||!g.attributes.uv1)throw Error('Missing UV0 / UV1');for(let i=0;i<g.attributes.position.count;i++){const p=new THREE.Vector3().fromBufferAttribute(g.attributes.position,i);attributes.position.push((p.x-center.x)*scale,p.y*scale,(p.z-center.z)*scale);for(const key of ['normal','uv','uv1']){const a=g.attributes[key];for(let c=0;c<a.itemSize;c++)attributes[key].push(a.array[i*a.itemSize+c]);}}g.dispose();});
return {attributes,sourceBounds:{min:box.min.toArray(),max:box.max.toArray()},normalizedSize:[size.x*scale,size.y*scale,size.z*scale],metresToTile:scale,meshCount};};`;
const bundle=await build({stdin:{contents:source,resolveDir:root},bundle:true,format:'iife',write:false});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-gpu']});
const models={},receipts=[];
try{const page=await browser.newPage();await page.addScriptTag({content:bundle.outputFiles[0].text});
 for(const name of names){const xml=await readFile(resolve(art,'meshes/structural',name+'.dae'),'utf8');const m=await page.evaluate(xml=>flatten(xml),xml);
 // Preserve independent UV0 and UV1; indexed by the complete attribute tuple.
 const unique=new Map(),arrays={position:[],normal:[],uv:[],uv1:[]},index=[];
 for(let i=0;i<m.attributes.position.length/3;i++){const values=[];for(const k of Object.keys(arrays)){const n=k==='position'||k==='normal'?3:2;values.push(...m.attributes[k].slice(i*n,i*n+n).map(v=>Math.round(v*1e6)/1e6));}const key=values.join(',');let id=unique.get(key);if(id===undefined){id=unique.size;unique.set(key,id);let at=0;for(const k of Object.keys(arrays)){const n=k==='position'||k==='normal'?3:2;arrays[k].push(...values.slice(at,at+n));at+=n;}}index.push(id);}
 const attributes={};for(const [k,values]of Object.entries(arrays))attributes[k]=Buffer.from(new Float32Array(values).buffer).toString('base64');
 if(unique.size>65535)throw new Error(`Too many vertices for the indexed shell: ${name}`);
 const model=regional.models[name],ao=name.replace('roman_','rome_');
 models[name]={attributes,index:Buffer.from(new Uint16Array(index).buffer).toString('base64'),vertices:unique.size,triangles:index.length/3,ao:ao+'.png',normalizedSize:m.normalizedSize,...(model&&{atlas:'atlas-'+model.atlas.split('.')[0]})};
 const contributor=xml.match(/<author>(.*?)<\/author>/)?.[1]||null;
 receipts.push({name,sourceAxis:xml.match(/<up_axis>(.*?)<\/up_axis>/)?.[1],sourceUnit:xml.match(/<unit[^>]+>/)?.[0],contributor,...Object.fromEntries(Object.entries(m).filter(([k])=>k!=='attributes')),vertices:unique.size,triangles:index.length/3});
 console.log(name,receipts.at(-1));
 }
}finally{await browser.close();}
await mkdir(resolve(pack,'converted'),{recursive:true});
await writeFile(resolve(pack,'converted/models.json'),JSON.stringify(models));
execFileSync('python3',[resolve(root,'tools/convert-0ad-textures.py')],{stdio:'inherit'});
const files=Object.fromEntries(['atlas','dirt','farmland',...names.map(n=>n.replace('roman_','rome_'))].map(name=>[name,name+'.png']));
for(const {atlas} of Object.values(regional.models)){const key='atlas-'+atlas.split('.')[0];files[key]=key+'.webp';}
for(const key of Object.keys(regional.terrain))files[key]=key+'.webp';
const textures={};for(const [key,file] of Object.entries(files)){const mime=file.endsWith('.webp')?'webp':'png';textures[key]=`data:image/${mime};base64,`+(await readFile(resolve(pack,'converted',file))).toString('base64');}
// JS container makes both source ES modules and the existing single-HTML esbuild
// pipeline offline without introducing fetch URLs or package-loader changes.
await writeFile(resolve(pack,'converted/pack.js'),'// Wildfire Games art; CC BY-SA 3.0. See ../README.md and ../source-manifest.json.\nexport const models='+JSON.stringify(models)+';\nexport const textures='+JSON.stringify(textures)+';\n');
const hashes={};for(const file of ['models.json','pack.js',...Object.values(files)]){const data=await readFile(resolve(pack,'converted',file));hashes[file]={bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')};}
await writeFile(resolve(pack,'conversion.json'),JSON.stringify({tool:'tools/convert-0ad-art.mjs + tools/convert-0ad-textures.py',three:'0.187.0',format:'LE float32 attributes / uint16 indices, base64; all transforms baked',changes:'Z-up and unit conversion via Three MIT ColladaLoader; world matrices flattened; shell centred horizontally, authored Y=0 actor ground preserved (underground plinths remain buried); uniform fit to .88 tile maximum horizontal dimension. UV0 atlas and UV1 AO independently preserved. Player-colour mask baked muted ochre into opaque atlas. Normal/parallax/specular intentionally not used: diffuse + AO + fixed nonmetallic roughness, no specular-as-roughness.',models:receipts,converted:hashes},null,2)+'\n');
