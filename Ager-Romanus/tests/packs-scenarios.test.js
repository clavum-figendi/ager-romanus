import test from 'node:test';import assert from 'node:assert/strict';
import {createWorld,command,advance,validateWorld,getContent,saveWorld,loadWorld,exportReplay,playReplay,stateHash} from '../src/sim.js';
test('colony, coastal administration and wartime supply have distinct operational offices, authored initial settings and BCE dates',()=>{
 const a=createWorld(240),b=createWorld(240,{scenario:'harbor'}),c=createWorld(240,{scenario:'wartime-218'});
 assert.equal(a.startYearBCE,240);assert.equal(c.startYearBCE,218);assert.equal(getContent(b).scenarios.harbor.office,'harbor-commissioner');
 assert.equal(a.authority.tax,true);assert.equal(b.authority.tax,false);assert.equal(b.authority.levy,false);assert.equal(command(b,{type:'tax',rate:10}).ok,false);
 assert.ok(b.routes.some(r=>r.type==='sea'));assert.ok(b.map.tiles.some(t=>getContent(b).buildings[t.building?.type]?.role==='landing'));
 assert.ok(c.activeLevy>0);assert.ok(c.labor<a.labor);assert.equal(c.authority.ritual,false);assert.equal(c.options.climate,'dry');assert.ok(c.routes.some(r=>r.closedUntil>0));
 for(const w of [a,b,c]){assert.equal(validateWorld(w),true);advance(w,210);assert.equal(validateWorld(w),true);assert.equal(stateHash(loadWorld(saveWorld(w))),stateHash(w));assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));}
 assert.equal(c.activeLevy,0);
});
