import {chromium} from 'playwright';
import {build} from 'esbuild';
const js=(await build({entryPoints:['src/relief-kernel.js'],bundle:true,format:'iife',globalName:'relief',write:false})).outputFiles[0].text;
const browser=await chromium.launch();
try {
 const page=await browser.newPage();await page.addScriptTag({content:js});
 console.log(await page.evaluate(()=>{
  const W=900,H=510,seed=Float32Array.from({length:W*H},(_,i)=>i%73?1e9:0),z=seed.map((v,i)=>v?i%2048:-1),px=new Uint8ClampedArray(z.length*4);
  const times=[[],[]];
  for(let n=0;n<8;n++)for(const native of [false,true]){
   const d=seed.slice(),start=performance.now();
   if(relief.coastDistances(d,W,H,native)!==native || relief.shadeRaster(px,z,W,H,4,43,.013,.024,1.4,true,native)!==native)throw Error('wrong backend');
   if(n)times[+native].push(performance.now()-start);
  }
  const [js,wasm]=times.map(a=>a.sort((a,b)=>a-b)[3]);
  return {W,H,js,wasm,speedup:js/wasm};
 }));
} finally {await browser.close();}
