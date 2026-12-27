import assert from 'node:assert/strict';
import test from 'node:test';
import {trackBuilt,touchBuilt,touchHousing,unfinished,roadStamp} from '../src/built.js';
import {housingCapacity} from '../src/settlement.js';
import {createWorld} from '../src/sim.js';

test('tick indexes retain live condition, comfort, completed work and paved streets',()=>{
 const w=createWorld();
 const tiles=w.map.tiles;
 const house=tiles.find(t=>t.building?.type==='housing');
 assert.ok(house);
 const b=house.building;
 b.progress=95;
 // Within a tick the capacity is kept; whoever changes a house says so.
 trackBuilt(w,true);
 try{
  const before=housingCapacity(w);
  assert.ok(unfinished(w).includes(house));
  b.progress=100;b.condition=100;b.level=1;touchHousing(w);
  assert.equal(unfinished(w).includes(house),false);
  assert.equal(housingCapacity(w),before+28);
  b.level=3;touchHousing(w);
  assert.equal(housingCapacity(w),before+40);
  b.condition=24;touchHousing(w);
  assert.equal(housingCapacity(w),before);
  const mark=roadStamp(w);
  const t=tiles.find(t=>!t.building&&!t.road);
  t.building={...b,progress:1};
  touchBuilt(w);
  assert.ok(unfinished(w).includes(t));
  t.building=null;t.road=true;
  touchBuilt(w);
  assert.equal(roadStamp(w),mark+t.id+1);
 }finally{trackBuilt(w,false);}
 b.condition=100;
 assert.equal(housingCapacity(w),tiles.reduce((sum,t)=>{
  const h=t.building;
  return sum+(h?.type==='housing'&&h.progress===100&&(h.condition??100)>=25?[0,28,34,40,48][h.level]:0);
 },0));
});
