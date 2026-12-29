import test from 'node:test';
import assert from 'node:assert/strict';
import {terrainElevation,regionalRoads} from '../src/regional-geography.js';
import {CONSULAR_ROADS,FRONTIER_REGIONS} from '../src/frontier-region.js';
import {landBetween,landGrid} from '../src/hinterland-geo.js';

test('Republican region roads are curated rather than importing the Imperial network',()=>{
 const roads=regionalRoads(240),names=new Set(roads.map(r=>r.name));
 for(const name of ['Rome-Ostia','Rome-Nomentum','Rome-Tibur','Tarracinae-Rome'])assert.ok(names.has(name),name);
 assert.ok(roads.length>4&&roads.length<30);
 assert.ok(roads.every(r=>!r.name.includes('Portus')&&!r.name.includes('Neronis')));
 assert.ok(roads.every(r=>r.periodBasis&&r.lines.every(line=>line.length>1)));
 assert.ok(regionalRoads(300).every(r=>r.name==='Tarracinae-Rome'));
 assert.equal(regionalRoads(400).length,0);
 for(const year of [NaN,Infinity,0,-1,'240'])assert.deepEqual(regionalRoads(year),[]);
});

test('the consular roads round the towns keep out of the sea and the lakes',()=>{
 for(const [id,roads] of Object.entries(CONSULAR_ROADS))for(const [name,,course] of roads){
  const lakes=FRONTIER_REGIONS[id].lakes??[],lats=course.map(p=>p[1]),land=landBetween(Math.min(...lats),Math.max(...lats));
  course.slice(1).forEach(([u,v],i)=>{
   const [x,y]=course[i],n=Math.ceil(Math.hypot(u-x,v-y)/.01);
   for(let k=0;k<=n;k++){const lon=x+(u-x)*k/n,lat=y+(v-y)*k/n;assert.ok(land(lon,lat)&&!lakes.some(([,a,b,rx,ry])=>Math.hypot((lon-a)/rx,(lat-b)/ry)<1.1),`${id}, ${name}: ${lon.toFixed(3)}, ${lat.toFixed(3)}`);}
  });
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
