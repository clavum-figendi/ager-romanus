// Lean media for the single-file build: large data URLs leave the JavaScript for inert
// <script type="application/octet-stream"> blocks read on first use, and are optionally
// transcoded (Ogg Vorbis q1, WebP q90) from the pinned originals. CC BY-SA 3.0 derivatives:
// the manifest embedded in the build records each source sha256 and the transcoding applied.
import {TOWN_RECORDINGS} from '../src/town-recordings.js';
import {MUSIC} from '../src/city-sounds.js';
import {pack} from './compact-blocks.mjs';
import {readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {spawnSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
export const MEDIA_SOURCES=/[\\/](?:audio-pack-data|building-previews|previews|pack|town-recordings|field-recordings|situation-recordings|city-media|plates)\.js$/;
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
const RUNTIME='const cache=new Map();export function media(id){let v=cache.get(id);if(v===undefined){const e=document.getElementById("ager-media-"+id);v="data:"+e.dataset.mime+";base64,"+(e.readBase64?e.readBase64():e.textContent);cache.set(id,v);}return v;}';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const run=promisify(execFile),ffmpegReady=()=>spawnSync('ffmpeg',['-hide_banner','-version'],{stdio:'ignore'}).status===0;
export function mediaManifest(media){return [...media.values()].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0).map(({base64,uses,...m})=>({...m,uses:[...uses].sort()}));}
export function mediaBlocks(media,compact=false){
 const manifest=mediaManifest(media);
 return manifest.map(m=>{
  const data=media.get(m.id).base64;
  const size=compact?` data-bytes="${m.bytes}"`:'';
  const body=compact?pack(Buffer.from(data,'base64')):data;
  return `<script type="application/octet-stream" id="ager-media-${m.id}"${size} data-mime="${m.mime}">${body}</script>`;
 }).join('\n')+`<script type="application/json" id="ager-media-manifest">${JSON.stringify(manifest)}</script>`;
}
/** `external`, given a medium, names the file it will be served from: the hosted build keeps media out of the script. */
export function leanMedia({root,full=false,external=null,cacheDir=resolve(root,'.cache/lean-media')}={}){
 const media=new Map(),pending=new Map(),canTranscode=!full&&ffmpegReady();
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
  const bytes=Buffer.from(base64,'base64'),source=sha(bytes),profile=!alreadyEncoded&&canTranscode&&LEAN_PROFILE[mime];
  const out=profile&&await transcode(bytes,profile,source),lean=out&&out.length<bytes.length;
  return {id:source.slice(0,16),source,sourceBytes:bytes.length,...(lean?{mime:profile.mime,base64:out.toString('base64'),bytes:out.length,settings:profile.settings}:{mime,base64,bytes:bytes.length,settings:'original'})};
 }
 return {media,plugin:{name:'lean-media',setup(b){
  b.onResolve({filter:/^ager:media$/},()=>({path:'media',namespace:'ager'}));
  b.onLoad({filter:/^media$/,namespace:'ager'},()=>({contents:RUNTIME,loader:'js'}));
  b.onLoad({filter:MEDIA_SOURCES},async({path})=>{
   let text=await readFile(path,'utf8');
   // The source catalogue still supplies the paintings and licensed tracks.
   // Remove superseded audio before encoding or adding it to the manifest.
   const town=path.endsWith('town-recordings.js');
   if(town||path.endsWith('city-media.js')){
    const parts=[];
    let end=0;
    for(const f of findDataUrls(text)){
     if(town ? MUSIC.includes(f.key) : !Object.hasOwn(TOWN_RECORDINGS,f.key))continue;
     parts.push(text.slice(end,f.start),JSON.stringify(f.key)+':null');
     end=f.end;
    }
    text=parts.join('')+text.slice(end);
   }
   const found=findDataUrls(text);
   if(!found.length)return {contents:text,loader:'js'};
   const encoded=await Promise.all(found.map(f=>encode(f.mime,f.base64,path.endsWith('field-recordings.js'))));
   const origin=path.slice(root.length+1).replaceAll('\\','/'),parts=external?[]:['import {media as __agerMedia} from "ager:media";'];let last=0;
   found.forEach((f,i)=>{
    const m=encoded[i];if(!media.has(m.id))media.set(m.id,{...m,uses:[]});media.get(m.id).uses.push(`${origin}#${f.key}`);
    parts.push(text.slice(last,f.start),`get ${JSON.stringify(f.key)}(){return ${external?JSON.stringify(external(m)):`__agerMedia(${JSON.stringify(m.id)})`}}`);last=f.end;
   });
   parts.push(text.slice(last));
   return {contents:parts.join(''),loader:'js'};
  });
 }}};
}
