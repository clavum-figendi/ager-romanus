import test from 'node:test';
import assert from 'node:assert/strict';
import {terrainElevation} from '../src/regional-geography.js';
import {FRONTIER_REGIONS} from '../src/frontier-region.js';
import {landBetween,landGrid} from '../src/hinterland-geo.js';
import {romanRoads} from '../src/roman-roads.js';

test('the roads that are drawn from station to station keep out of the sea and the lakes',()=>{
 const lakes=Object.values(FRONTIER_REGIONS).flatMap(r=>r.lakes??[]);
 for(const {name,surveyed,lines} of romanRoads(30)){
  if(surveyed)continue;
  for(const line of lines){
   const lats=line.map(p=>p[1]),land=landBetween(Math.min(...lats),Math.max(...lats));
   line.slice(1).forEach(([u,v],i)=>{
    const [x,y]=line[i],n=Math.ceil(Math.hypot(u-x,v-y)/.01);
    for(let k=0;k<=n;k++){const lon=x+(u-x)*k/n,lat=y+(v-y)*k/n;assert.ok(land(lon,lat)&&!lakes.some(([,a,b,rx,ry])=>Math.hypot((lon-a)/rx,(lat-b)/ry)<1.1),`${name}: ${lon.toFixed(3)}, ${lat.toFixed(3)}`);}
   });
  }
 }
});

test('a grid of dry land is the point test, cell by cell',()=>{
 for(const [w,s,e,n] of [FRONTIER_REGIONS.aquileia.bounds,FRONTIER_REGIONS.buthrotum.bounds,[11.9,41.3,13.1,42.2],[-11,30,36.7,48.4]]){
  const cols=90,cell=(e-w)/cols,rows=Math.ceil((n-s)/cell),land=landBetween(s-1,n+1),grid=landGrid(w,n,cell,cols,rows);
  assert.deepEqual(grid,Uint8Array.from(grid,(_,i)=>land(w+(i%cols+.5)*cell,n-(Math.floor(i/cols)+.5)*cell)));
  assert.ok(grid.includes(0)&&grid.includes(1));
 }
});

test('regional relief samples north-first coordinates and real coastal/mountain contrast',()=>{
 const fixture={bounds:[0,0,2,2],width:2,height:2,heights:[0,20,40,60]};
 assert.equal(terrainElevation(0,2,fixture),0);
 assert.equal(terrainElevation(2,0,fixture),60);
 assert.equal(terrainElevation(1,1,fixture),30);
 assert.equal(terrainElevation(-1,1,fixture),null);
 assert.equal(terrainElevation(NaN,1,fixture),null);
 const ostia=terrainElevation(12.2893574,41.7535758),mountain=terrainElevation(12.7099,41.7507),sea=terrainElevation(11.8,41.3);
 assert.ok(ostia>=0&&ostia<40,`Ostia delta: ${ostia}`);
 assert.ok(mountain>400&&mountain<1100,`Alban Hills: ${mountain}`);
 assert.ok(sea<0,`Tyrrhenian sea: ${sea}`);
});
