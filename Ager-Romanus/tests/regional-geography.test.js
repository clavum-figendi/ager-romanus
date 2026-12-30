import test from 'node:test';
import assert from 'node:assert/strict';
import {terrainElevation} from '../src/regional-geography.js';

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
