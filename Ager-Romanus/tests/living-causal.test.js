import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,command,saveWorld,loadWorld,playReplay,exportReplay,stateHash,validateWorld} from '../src/sim.js';
import {immersiveContent} from '../src/immersive-campaign.js';
const start=()=>createWorld(240,{content:immersiveContent(),rules:'living',historyMode:'grounded'});
const act=(w,c)=>assert.equal(command(w,c).ok,true,JSON.stringify(c));
const assertPersistent=w=>{assert.equal(validateWorld(w),true);assert.equal(stateHash(loadWorld(saveWorld(w))),stateHash(w));assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));};

test('a commissioned road brings forward material-backed private development in an eight-year Living campaign',()=>{
 const works=start(),wait=start();assert.equal(stateHash(works),stateHash(wait));
 act(works,{type:'build',building:'road',tile:31*64+36});
 for(const w of [works,wait])advance(w,4);
 const commissioned=w=>w.map.tiles.filter(t=>t.building?.private && t.building.started>0);
 assert.ok(commissioned(works).length>commissioned(wait).length);
 assert.ok(works.stats.privateMaterialSales>wait.stats.privateMaterialSales);
 for(const w of [works,wait]){advance(w,2876);assert.equal(w.day,2880);assertPersistent(w);}
});

test('accepting a recruitment demand removes grain and workers relative to an exemption',()=>{
 const levy=start();advance(levy,540);const exempt=loadWorld(saveWorld(levy));
 act(levy,{type:'levy',accept:true});act(exempt,{type:'levy',accept:false});
 assert.equal(exempt.grain-levy.grain,200);assert.ok(levy.activeLevy>0);assert.ok(exempt.labor>levy.labor);
 for(const w of [levy,exempt]){advance(w,180);assert.equal(w.activeLevy,0);assertPersistent(w);}
});
