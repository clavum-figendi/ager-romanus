import {unzlibSync} from 'fflate';
import grids from '../content/geography/colony-relief.js';
import {looseBytes} from './loose-data.js';
import {terrainElevation} from './regional-geography.js';

// In the builds each town has a file of its own: `{ file, grids }`, where a grid names its place in the file.
const files=new Map(),coming=new Map(),town=id=>Object.hasOwn(grids,id)?grids[id]:null;
/** Fetches the measured relief of a town, if it has one, before its country is first drawn. */
export function loadRelief(id){
 const t=town(id);if(!t?.file||files.has(id))return Promise.resolve();
 if(!coming.has(id))coming.set(id,looseBytes(t.file).then(b=>{files.set(id,b);}).finally(()=>coming.delete(id)));
 return coming.get(id);
}
// Decode only the window being visited. Row-major signed metre differences.
const cache=new Map();
export function measuredRelief(id,regional=false){
 const key=id+'/'+regional;
 if(cache.has(key))return cache.get(key);
 const t=town(id),grid=(t?.grids??t)?.[Number(regional)];
 if(!grid||t.file&&!files.has(id))return null;
 const [bounds,width,height,encoded]=grid;
 const raw=unzlibSync(typeof encoded==='string'?Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)):files.get(id).subarray(encoded[0],encoded[0]+encoded[1]));
 const view=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);
 const heights=new Int16Array(width*height);
 let z=0,min=Infinity,max=0;
 for(let i=0;i<heights.length;i++){
  heights[i]=z+=view.getInt16(i*2,true);
  min=Math.min(min,z);max=Math.max(max,z);
 }
 const data={bounds,width,height,heights};
 const sheet={bounds,min,max,sample:(lon,lat)=>terrainElevation(lon,lat,data)};
 cache.set(key,sheet);
 return sheet;
}
