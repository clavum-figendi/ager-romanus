import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {readContentPack,writeContentPack} from '../src/packs.js';import {resolveContent} from '../src/content.js';import {createWorld,command,advance,validateWorld,saveWorld,loadWorld,exportReplay,playReplay,stateHash} from '../src/sim.js';
const read=name=>JSON.parse(readFileSync(new URL('../content/examples/'+name+'.json',import.meta.url)));
test('both shipped example archives add complete content and the dependent patch actually changes construction and production',()=>{
 const a=read('clayworks'),b=read('efficient-clayworks');assert.deepEqual(readContentPack(new Uint8Array(readFileSync(new URL('../content/examples/clayworks.rmod',import.meta.url)))),a);assert.deepEqual(readContentPack(new Uint8Array(readFileSync(new URL('../content/examples/efficient-clayworks.rmod',import.meta.url)))),b);
 const alone=resolveContent([readContentPack(writeContentPack(a))]),combined=resolveContent([readContentPack(writeContentPack(b)),readContentPack(writeContentPack(a))]);
 assert.ok(combined.history['claywork-abstraction']);assert.ok(combined.assets['kiln-mark']);assert.ok(combined.scenarios['clay-colony']);assert.ok(combined.commodities.tiles);assert.equal(combined.packs.length,2);
 const w=createWorld(240,{scenario:'clay-colony',content:alone}),n=createWorld(240,{scenario:'clay-colony',content:combined}),tile=11+11*28;
 for(const x of [w,n])assert.equal(command(x,{type:'build',building:'claypit',tile}).ok,true);
 advance(w,3);advance(n,3);assert.equal(n.map.tiles[tile].building.progress,100);assert.ok(w.map.tiles[tile].building.progress<100);assert.ok(n.treasury>w.treasury);
 advance(w,27);advance(n,27);assert.ok(n.inventory.clay>w.inventory.clay);
 assert.equal(command(n,{type:'build',building:'roofkiln',tile:12+11*28}).ok,true);advance(n,30);assert.ok(n.inventory.tiles>0);
 for(const x of [w,n]){assert.equal(validateWorld(x),true);assert.equal(stateHash(loadWorld(saveWorld(x))),stateHash(x));assert.equal(stateHash(playReplay(exportReplay(x))),stateHash(x));}
});
