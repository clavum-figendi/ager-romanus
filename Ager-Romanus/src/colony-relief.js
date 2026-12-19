import {unzlibSync} from 'fflate';
import grids from '../content/geography/colony-relief.js';
import {terrainElevation} from './regional-geography.js';

// Decode only the window being visited. Row-major signed metre differences.
const cache=new Map();
export function measuredRelief(id,regional=false){
 const key=id+'/'+regional;
 if(cache.has(key))return cache.get(key);
 const grid=Object.hasOwn(grids,id)&&grids[id][Number(regional)];
 if(!grid)return null;
 const [bounds,width,height,encoded]=grid;
 const raw=unzlibSync(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)));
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
