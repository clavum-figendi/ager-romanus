import {REGIONAL_TERRAIN} from '../content/geography/regional-terrain.js';

export const REGIONAL_BOUNDS=Object.freeze([...REGIONAL_TERRAIN.bounds]);

// Modern measured relief; archaeological shoreline/land-cover interpretation is
// separate. Never use elevation/presentation values as authoritative game state.
export function terrainElevation(lon,lat,data=REGIONAL_TERRAIN){
 const [west,south,east,north]=data.bounds;
 if(!Number.isFinite(lon)||!Number.isFinite(lat)||lon<west||lon>east||lat<south||lat>north)return null;
 const x=(lon-west)/(east-west)*(data.width-1),y=(north-lat)/(north-south)*(data.height-1),ix=Math.floor(x),iy=Math.floor(y),jx=Math.min(ix+1,data.width-1),jy=Math.min(iy+1,data.height-1),fx=x-ix,fy=y-iy;
 const a=data.heights[iy*data.width+ix]*(1-fx)+data.heights[iy*data.width+jx]*fx,b=data.heights[jy*data.width+ix]*(1-fx)+data.heights[jy*data.width+jx]*fx;
 return a*(1-fy)+b*fy;
}
