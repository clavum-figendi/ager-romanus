import encoded from './relief-bytes.js';
import {terrainColor} from './regional-rendering.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let raster;
// One synchronous call per pass. A blocked or unsupported WASM module falls
// back to the original JS rasterizer; no per-pixel messages or asset requests.
function prepare(input,planes){
 if(raster===undefined){
  const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  raster=new WebAssembly.Instance(new WebAssembly.Module(bytes),{env:{sin:Math.sin,cos:Math.cos}}).exports;
 }
 const base=raster.__heap_base.value,mem=raster.memory;
 const extra=base+input.byteLength*planes-mem.buffer.byteLength;
 if(extra>0)mem.grow(Math.ceil(extra/65536));
 new Float32Array(mem.buffer,base,input.length).set(input);
 return base;
}
export function coastDistances(dist,W,H,accelerate=true){
 if(accelerate && raster!==null && W*H===dist.length && dist instanceof Float32Array)try{
  const ptr=prepare(dist,1);raster.coast(ptr,W,H);
  dist.set(new Float32Array(raster.memory.buffer,ptr,dist.length));return true;
 }catch{raster=null;}
 const D=1.4142;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(!dist[i])continue;let d=dist[i];if(x)d=Math.min(d,dist[i-1]+1);if(y){d=Math.min(d,dist[i-W]+1);if(x)d=Math.min(d,dist[i-W-1]+D);if(x<W-1)d=Math.min(d,dist[i-W+1]+D);}dist[i]=d;}
 for(let y=H-1;y>=0;y--)for(let x=W-1;x>=0;x--){const i=y*W+x;if(!dist[i])continue;let d=dist[i];if(x<W-1)d=Math.min(d,dist[i+1]+1);if(y<H-1){d=Math.min(d,dist[i+W]+1);if(x<W-1)d=Math.min(d,dist[i+W+1]+D);if(x)d=Math.min(d,dist[i+W-1]+D);}dist[i]=d;}
 return false;
}
export function shadeRaster(px,heights,W,H,w,n,lonPx,latPx,shade,fade,accelerate=true){
 if(accelerate && raster!==null && heights instanceof Float32Array && W*H===heights.length && px.length===W*H*4)try{
  const ptr=prepare(heights,2);raster.shade(ptr,W,H,w,n,lonPx,latPx,shade,fade);
  px.set(new Uint8Array(raster.memory.buffer,ptr+heights.byteLength,px.length));return true;
 }catch{raster=null;}
 const at=(x,y)=>Math.max(0,heights[clamp(y,0,H-1)*W+clamp(x,0,W-1)]);
 for(let y=0;y<H;y++){const lat=n-(y+.5)*latPx,arid=clamp((33.5-lat)/3.5,0,1);for(let x=0;x<W;x++){const i=y*W+x;if(heights[i]<0)continue;
  const lon=w+(x+.5)*lonPx,dx=(at(x+1,y)-at(x-1,y))*shade/500,dy=(at(x,y+1)-at(x,y-1))*shade/665,color=terrainColor(heights[i],dx,dy,lon,lat),k=dx*.7+dy*.74;
  const sand=[214*(1.03-k),196*(1.03-k),150*(1.03-k)];for(let j=0;j<3;j++)px[i*4+j]=clamp(Math.round(color[j]*(1-arid)+sand[j]*arid),0,255);
  px[i*4+3]=fade?Math.round(255*Math.min(1,Math.min(x,W-1-x,y,H-1-y)/(W*.04))):255;}}
 return false;
}
