import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';

test('real PCM softens distant ambience, preserves stereo location and fades edges',async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage();
  await page.route('http://audio.test/**',async route=>{
   const path=new URL(route.request().url()).pathname;
   if(path==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html>'});
   if(!path.startsWith('/src/')||path.includes('..'))return route.abort();
   await route.fulfill({contentType:'text/javascript',body:await readFile(new URL('..'+path,import.meta.url))});
  });
  await page.goto('http://audio.test/');
  const measurements=await page.evaluate(async()=>{
   const {Soundscape}=await import('/src/audio.js');
   async function render(near,pan=0,muted=false){
    const c=new OfflineAudioContext(2,48000,48000),s=new Soundscape();s.ctx=c;s.paused=false;s.ready=()=>true;s.ambience=c.createGain();s.ambience.connect(c.destination);s.mix.ambience=muted?0:1;
    const b=c.createBuffer(1,24000,48000),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=.5*Math.cos(2*Math.PI*7000*i/48000);
    s.clip=async()=>b;const started=await s.sample('probe',{bus:'ambience',level:.32,near,pan});
    const out=await c.startRendering(),left=out.getChannelData(0),right=out.getChannelData(1);
    const rms=x=>Math.sqrt(x.reduce((n,v)=>n+v*v,0)/x.length);
    return {started,left:rms(left),right:rms(right),peak:Math.max(...left.map(Math.abs),...right.map(Math.abs)),onset:Math.abs(left[0])+Math.abs(right[0]),tail:rms(left.slice(26000)),voices:s.voices.size};
   }
   const {FIELD_RECORDINGS}=await import('/src/field-recordings.js');
   const contacts=[];
   for(const key of Object.keys(FIELD_RECORDINGS)){
    const ctx=new OfflineAudioContext(2,48000*11,48000), s=new Soundscape();
    s.ctx=ctx;s.ready=()=>true;s.paused=false;
    s.effects=ctx.createGain();s.effects.connect(ctx.destination);
    s.ambience=ctx.createGain();s.ambience.connect(ctx.destination);
    const b=await s.clip(key), tactile=/^(latch|shut|ratchet|stylus|coins|mallet)/.test(key);
    const started=await s.sample(key,{bus:tactile?'effects':'ambience',level:.38,pan:.35,near:.9,tactile});
    const out=await ctx.startRendering(),l=out.getChannelData(0),r=out.getChannelData(1);
    const active=r.subarray(0,Math.ceil(b.duration*48000));
    contacts.push({key,started,rms:Math.sqrt(active.reduce((sum,v)=>sum+v*v,0)/active.length),peak:active.reduce((a,v)=>Math.max(a,Math.abs(v)),0),stereo:active.some((v,i)=>v!==l[i]),end:r.at(-1),voices:s.voices.size});
   }
   return {contacts,near:await render(1),far:await render(.1),right:await render(1,.8),muted:await render(1,0,true)};
  });
  console.log('Field bank PCM',measurements.contacts.length,'peak',Math.max(...measurements.contacts.map(x=>x.peak)),'min active RMS',Math.min(...measurements.contacts.map(x=>x.rms)));
  assert.equal(measurements.contacts.length,36);
  for(const sample of measurements.contacts){
   assert.ok(sample.started && sample.rms>.0005 && sample.peak<.32 && sample.stereo && sample.end===0 && sample.voices===0,JSON.stringify(sample));
  }
  assert.ok(measurements.near.left>.01);assert.ok(measurements.near.peak<.5);
  assert.ok(measurements.far.left<measurements.near.left*.15,'distance removes harsh high frequencies');
  assert.ok(measurements.near.onset<.001,'soft attack avoids clicks');
  assert.ok(measurements.right.right>measurements.right.left*3,'location is audible in stereo');
  assert.equal(measurements.near.tail,0);assert.equal(measurements.near.voices,0);
  assert.equal(measurements.muted.started,false);assert.equal(measurements.muted.peak,0);
 }finally{await browser.close();}
});