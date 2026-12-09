import test from 'node:test';import assert from 'node:assert/strict';
import {createWorld,saveWorld,loadWorld} from '../src/sim.js';import {canonicalHash} from '../src/kernel.js';
import {resolveContent} from '../src/content.js';
test('rehashed v3 imports cannot smuggle undeclared inventory, content changes, origins or unvalidated subsystem records',()=>{
 const p={manifest:{id:'test.stocks',version:'1.0.0',dependencies:{}},content:{commodities:{clay:{name:'Clay',unit:'basket',initial:3}}}};
 const source=JSON.parse(saveWorld(createWorld(240,{content:resolveContent([p])})));
 const bad=[w=>delete w.inventory.clay,w=>w.inventory.clay=-1,w=>w.inventory.constructor=3,w=>w.inventory.undeclared=9,w=>w.stats.commodityProduced=[],w=>w.stats.commodityProduced.undeclared=1,w=>w.content.buildings.well.cost=0,w=>w.options.content=w.content,w=>w.society={version:1},w=>{w.origin={state:structuredClone(w)};w.origin.state.origin={};}];
 for(const mutate of bad){const e=structuredClone(source);mutate(e.state);e.checksum=canonicalHash(e.state);assert.throws(()=>loadWorld(JSON.stringify(e)),/Invalid|content/);}
});
