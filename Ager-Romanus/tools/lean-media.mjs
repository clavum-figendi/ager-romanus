// Lean media for the single-file build: large data URLs leave the JavaScript for inert
// <script type="application/octet-stream"> blocks read on first use, and are optionally
// transcoded (Ogg Vorbis q1, WebP q90) from the pinned originals. CC BY-SA 3.0 derivatives:
// the manifest embedded in the build records each source sha256 and the transcoding applied.
import {TOWN_RECORDINGS} from '../src/town-recordings.js';
import {MUSIC} from '../src/city-sounds.js';
import {AUDIO_PACK} from '../src/audio-pack-data.js';
import {build} from 'esbuild';
import {pack} from './compact-blocks.mjs';
import {sharedJson} from './shared-json.mjs';
import {readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {spawnSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {deflateRawSync} from 'node:zlib';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve,join} from 'node:path';
export const MEDIA_SOURCES=/[\\/](?:audio-pack-data|building-previews|previews|pack|town-recordings|field-recordings|foley-media|situation-recordings|city-media|terrain-media|street-media|street-pack-data|stage-music|plates|colony-relief|landforms)\.js$/;
export const LEAN_PROFILE=Object.freeze({
 'audio/ogg':{mime:'audio/ogg',ext:'ogg',args:['-c:a','libvorbis','-q:a','1'],settings:'ffmpeg libvorbis -q:a 1'},
 'image/png':{mime:'image/webp',ext:'webp',args:['-c:v','libwebp','-quality','90','-compression_level','6'],settings:'ffmpeg libwebp -quality 90'}
});
const MARK='":"data:',MIN_BYTES=1024;
// Linear scan for "key":"data:<mime>;base64,<payload>" (regexes overflow V8's stack on 1 MB+ payloads).
export function findDataUrls(text){
 const out=[];
 for(let at=text.indexOf(MARK);at>=0;at=text.indexOf(MARK,at+1)){
  const keyStart=text.lastIndexOf('"',at-1)+1,semi=text.indexOf(';base64,',at),end=text.indexOf('"',at+MARK.length);
  if(semi<0||semi>end||end-semi-8<MIN_BYTES)continue;
  out.push({start:keyStart-1,end:end+1,key:text.slice(keyStart,at),mime:text.slice(at+MARK.length,semi),base64:text.slice(semi+8,end)});
  at=end;
 }
 return out;
}
const RUNTIME=fileURLToPath(new URL('./offline-media.mjs',import.meta.url));
// Unlike the catalogues above, these files export individual pictures, used
// as URLs. The hosted build's lift() already gives them separate files.
const ILLUSTRATIONS=/[\\/](?:inspection-art|itinerary-art|lamps|market-art|material-images|reapers|signal-art|sky-art|stage-plates|water-art|wayfarers)\.js$/;
// The beds of the towns, the music of a situation and the close-ups are a quarter of the single file. They lie beside it in
// a file of their own, fetched when the first of them is to be heard; without that file the older sounds go on alone.
const APART=/^ar-(?:town|score|detail)-/;
// The same holds for the later music. These pieces stay in the page, so that it has a score without the other file.
const KEPT=new Set(['governor','ingenuity','harvest','juno','helen','celtica','hellespont','atlas','salt-road','olive-courts','lamps-on-the-tiber','seikilos','seikilos-sung','seikilos-midi','delphic-hymn','carnyx','alba-longa','etruscan-hills','mountain-idyll']);
const LATER=new Set(MUSIC.filter(key=>!KEPT.has(key)).map(key=>AUDIO_PACK[key]?.path??key));
/** What a recording is called: its key, or in the pack, where every key is `url`, the path of its file. */
const nameOf=(text,f)=>{if(f.key!=='url')return f.key;const at=text.lastIndexOf('"path":"',f.start)+8;return text.slice(at,text.indexOf('"',at));};
const goesBeside=name=>APART.test(name)||LATER.has(name);
/** The file beside the single page: every recording kept apart, by its id. */
export const soundsBeside=apart=>`globalThis.agerSounds={${[...apart.values()].sort((a,b)=>a.id<b.id?-1:1).map(m=>`"${m.id}":"data:${m.mime};base64,${m.base64}"`).join(',\n')}};\n`;
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const run=promisify(execFile),ffmpegReady=()=>spawnSync('ffmpeg',['-hide_banner','-version'],{stdio:'ignore'}).status===0;
export function mediaManifest(media){return [...media.values()].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0).map(({base64,uses,...m})=>({...m,uses:[...uses].sort()}));}
export function mediaBlocks(media,compact=false,apart=new Map()){
 const manifest=mediaManifest(media),beside=mediaManifest(apart).map(m=>({...m,file:'Ager Romanus sounds.js'}));
 return manifest.map(m=>{
  const data=media.get(m.id).base64;
  const size=compact?` data-bytes="${m.bytes}"`:'';
  const body=compact?pack(Buffer.from(data,'base64')):data;
  return `<script type="application/octet-stream" id="ager-media-${m.id}"${size} data-mime="${m.mime}">${body}</script>`;
 }).join('\n')+`<script type="application/json" id="ager-media-manifest">${JSON.stringify([...manifest,...beside])}</script>`;
}
/** A self-contained worker for either build. */
export async function backgroundScript(root, entry='background'){
 const result=await build({entryPoints:[resolve(root,'src',entry+'.js')],bundle:true,format:'iife',target:'es2022',write:false,minify:true,legalComments:'none',plugins:[sharedJson]});
 return Buffer.from(result.outputFiles[0].contents);
}
/** Takes the numbers of the 3D models out of their module: one binary file, compressed here because no server is sure to do it. */
export function takeModels(text,models,place){
 const parts=[];let at=0;const put=base64=>{const bytes=Buffer.from(base64,'base64'),ref=[at,bytes.length],room=-bytes.length&3;parts.push(bytes,Buffer.alloc(room));at+=bytes.length+room;return ref;};
 const lean=Object.fromEntries(Object.entries(models).map(([name,m])=>[name,{...m,attributes:Object.fromEntries(Object.entries(m.attributes).map(([k,v])=>[k,put(v)])),index:put(m.index)}]));
 const start=text.indexOf('export const models='),end=text.indexOf(';',start);if(start<0)throw new Error('The model pack has changed its form');
 return text.slice(0,start)+`export const models=${JSON.stringify(lean)}`+text.slice(end)+`\nexport const packed=${place(deflateRawSync(Buffer.concat(parts),{level:9}))};`;
}
/** One file for each town: `lift(entry,put)` gives the entry with every packed string handed to `put`, which answers where it lies. */
const eachTown=(entries,name,place,lift)=>`{${Object.entries(entries).map(([id,entry])=>{
 const parts=[];let at=0;const lean=lift(entry,base64=>{const bytes=Buffer.from(base64,'base64'),ref=[at,bytes.length];parts.push(bytes);at+=bytes.length;return ref;});
 return `${JSON.stringify(id)}:{file:${place(Buffer.concat(parts))},${name}:${JSON.stringify(lean)}}`;
}).join(',')}}`;
/** The measured relief as one file for each town. */
export const takeRelief=(grids,place)=>`export default ${eachTown(grids,'grids',place,(list,put)=>list.map(grid=>grid&&[...grid.slice(0,3),put(grid[3])]))};`;
/** The land from the forum to the horizon, likewise. */
export const takeLandforms=({default:towns,SHEETS},place)=>`export const SHEETS=${JSON.stringify(SHEETS)};export default ${eachTown(towns,'parts',place,([scale,...sheets],put)=>[scale,...sheets.map(put)])};`;
/** `external`, given a medium, names the file it will be served from: the hosted build keeps media out of the script. */
export function leanMedia({root,full=false,external=null,cacheDir=resolve(root,'.cache/lean-media')}={}){
 const media=new Map(),apart=new Map(),pending=new Map(),canTranscode=!full&&ffmpegReady();
 function transcode(bytes,profile,source){
  const key=sha(`${source}|${profile.settings}`);
  if(!pending.has(key))pending.set(key,transcodeOnce(bytes,profile,key));
  return pending.get(key);
 }
 async function transcodeOnce(bytes,profile,key){
  const cached=join(cacheDir,`${key}.${profile.ext}`);
  const hit=await readFile(cached).catch(()=>null);if(hit)return hit;
  const input=join(tmpdir(),`ager-${key}-in`),output=join(tmpdir(),`ager-${key}.${profile.ext}`);
  await writeFile(input,bytes);
  const ok=await run('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',input,'-map_metadata','-1','-fflags','+bitexact','-flags','+bitexact',...profile.args,output]).then(()=>true,()=>false);
  const out=ok?await readFile(output):null;
  await Promise.all([rm(input,{force:true}),rm(output,{force:true})]);
  if(out){await mkdir(cacheDir,{recursive:true});await writeFile(cached,out);}
  return out;
 }
 async function encode(mime,base64,alreadyEncoded){
  // Music in Opus is as small as it may be: encoding it a second time would only cost quality.
  const bytes=Buffer.from(base64,'base64'),source=sha(bytes),profile=!alreadyEncoded&&canTranscode&&!bytes.subarray(0,64).includes('OpusHead')&&LEAN_PROFILE[mime];
  const out=profile&&await transcode(bytes,profile,source),lean=out&&out.length<bytes.length;
  return {id:source.slice(0,16),source,sourceBytes:bytes.length,...(lean?{mime:profile.mime,base64:out.toString('base64'),bytes:out.length,settings:profile.settings}:{mime,base64,bytes:bytes.length,settings:'original'})};
 }
 /** Data that is no picture or sound: named by its address, or by its block in the single file. */
 const place=origin=>bytes=>{
  const m={id:sha(bytes).slice(0,16),source:sha(bytes),sourceBytes:bytes.length,mime:'application/octet-stream',base64:bytes.toString('base64'),bytes:bytes.length,settings:'packed',uses:[origin]};
  if(external)return JSON.stringify(external(m));
  media.set(m.id,m);return JSON.stringify({block:`ager-media-${m.id}`});
 };
 return {media,apart,plugin:{name:'lean-media',setup(b){
  b.onLoad({filter:/[\\/]content[\\/]geography[\\/]colony-relief\.js$/},async({path})=>({contents:takeRelief((await import(pathToFileURL(path))).default,place('content/geography/colony-relief.js')),loader:'js'}));
  b.onLoad({filter:/[\\/]content[\\/]geography[\\/]landforms\.js$/},async({path})=>({contents:takeLandforms(await import(pathToFileURL(path)),place('content/geography/landforms.js')),loader:'js'}));
  b.onResolve({filter:/^ager:media$/},()=>({path:RUNTIME}));
  if(!external)b.onLoad({filter:ILLUSTRATIONS},async({path})=>{
   const text=await readFile(path,'utf8'),origin=path.slice(root.length+1).replaceAll('\\','/');
   const parts=['import {picture as __agerPicture} from "ager:media";'];
   let last=0;
   for(const hit of text.matchAll(/(['"])data:image\/webp;base64,([A-Za-z0-9+/=]+)\1/g)){
    const m=await encode('image/webp',hit[2],true);
    if(!media.has(m.id))media.set(m.id,{...m,uses:[]});
    media.get(m.id).uses.push(origin+'#'+hit.index);
    parts.push(text.slice(last,hit.index),'__agerPicture('+JSON.stringify(m.id)+')');
    last=hit.index+hit[0].length;
   }
   return {contents:parts.join('')+text.slice(last),loader:'js'};
  });
  b.onLoad({filter:MEDIA_SOURCES},async({path})=>{
   let text=await readFile(path,'utf8');
   if(path.endsWith('terrain-media.js')){
    const {TERRAIN}=await import(pathToFileURL(path));
    const files=await Promise.all(Object.entries(TERRAIN).map(async([key,file])=>[key,'data:image/webp;base64,'+await readFile(resolve(root,file),'base64')]));
    text='export const TERRAIN=Object.freeze('+JSON.stringify(Object.fromEntries(files))+');';
   }
   if(/converted[\\/]pack\.js$/.test(path))text=takeModels(text,(await import(pathToFileURL(path))).models,place('assets/0ad/converted/pack.js'));
   // Keep earlier paintings and recordings available to the source catalogues, but only
   // ship their replacements. The new Tiber view serves the opening and briefing in CSS.
   const town=path.endsWith('town-recordings.js'),city=path.endsWith('city-media.js');
   if(town||city||path.endsWith('/plates.js')||path.endsWith('\\plates.js')){
    const parts=[];
    let end=0;
    for(const f of findDataUrls(text)){
     if(town ? MUSIC.includes(f.key) : city ? !Object.hasOwn(TOWN_RECORDINGS,f.key)&&!['basalt-setts','ostia-harbour'].includes(f.key) : f.key!=='ostia-dawn')continue;
     parts.push(text.slice(end,f.start),JSON.stringify(f.key)+':null');
     end=f.end;
    }
    text=parts.join('')+text.slice(end);
   }
   const found=findDataUrls(text);
   if(!found.length)return {contents:text,loader:'js'};
   const encoded=await Promise.all(found.map(f=>encode(f.mime,f.base64,path.endsWith('field-recordings.js'))));
   const origin=path.slice(root.length+1).replaceAll('\\','/'),parts=external?[]:['import {media as __agerMedia,apart as __agerApart} from "ager:media";'];let last=0;
   found.forEach((f,i)=>{
    const m=encoded[i],aside=!external&&goesBeside(nameOf(text,f)),kept=aside?apart:media;if(!kept.has(m.id))kept.set(m.id,{...m,uses:[]});kept.get(m.id).uses.push(`${origin}#${f.key}`);
    parts.push(text.slice(last,f.start),`get ${JSON.stringify(f.key)}(){return ${external?JSON.stringify(external(m)):`${aside?'__agerApart':'__agerMedia'}(${JSON.stringify(m.id)})`}}`);last=f.end;
   });
   parts.push(text.slice(last));
   return {contents:parts.join(''),loader:'js'};
  });
 }}};
}
