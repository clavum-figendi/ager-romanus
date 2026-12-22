import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import { startCampaign } from '../tools/start-campaign.mjs';
import { STORY_ORDER, storyPage, storyClock } from '../src/embassies.js';
import { tourStops } from '../src/town-tour.js';
import { functioning } from '../src/built.js';
import { sceneArtURL } from '../src/city-sprites.js';
import { spokesman } from '../src/residents.js';
import { localDay } from '../src/local-weather.js';

const order=(stage,choice=1)=>({type:STORY_ORDER,stage,choice});
function sign(w,stage,choice) {
  const result=sim.command(w,order(stage,choice));
  assert.ok(result.ok,result.message);
  sim.validateWorld(w);
}
function through(w,choices) {
  for(const [i,v] of choices.entries()) {
    sign(w,i,v);
    if (i<3) sim.advance(w,8);
  }
  return w;
}
function replay(w) {
  const saved=sim.loadWorld(sim.saveWorld(w));
  const copy=sim.playReplay(sim.exportReplay(saved));
  assert.equal(sim.stateHash(w),sim.stateHash(copy));
  return saved;
}

test('a story is optional and time-limited, with no effect from reading it or signing a duplicate',()=>{
  const w=startCampaign('colony'), baseline=sim.stateHash(w);
  assert.equal(storyPage(w).stage,0);
  assert.equal(sim.command(w,order(2)).ok,false);
  assert.equal(sim.command(w,order(0,4)).ok,false);
  assert.equal(sim.command(w,{...order(0),cost:0}).ok,false);
  assert.equal(sim.stateHash(w),baseline);
  assert.equal(storyClock(sim.createWorld()),null);
  sign(w,0);
  const after=sim.stateHash(w);
  assert.equal(sim.command(w,order(0)).ok,false);
  assert.equal(sim.command(w,order(1)).ok,false);
  assert.equal(sim.stateHash(w),after);
  sim.advance(w,24);
  assert.ok(storyPage(w).expired);
  assert.equal(sim.command(w,order(1)).ok,false);
  const copy=replay(w);
  copy.journal.push({command:order(1),day:24});
  assert.throws(()=>sim.validateWorld(copy),/story journal/);
});

test('public boats consume timber and fund wages, then cargo splits between real households and reserves',()=>{
  const w=startCampaign('colony');
  const [timber,money,wealth]=[w.timber,w.treasury,w.cohorts[0].wealth];
  sign(w,0,3);
  assert.deepEqual([w.timber,w.treasury,w.cohorts[0].wealth],[timber-45,money-105,wealth+60]);
  sim.advance(w,8);
  sign(w,1,1);
  sim.advance(w,8);
  sign(w,2,1);
  sim.advance(w,8);
  const resumed=replay(w);
  const {grain,stats}=resumed, imported=stats.imported;
  const privateStock=()=>resumed.cohorts.reduce((n,c)=>n+c.inventory,0);
  const stock=privateStock();
  sign(resumed,3,2);
  assert.equal(resumed.grain,grain+360);
  assert.equal(privateStock(),stock+360);
  assert.equal(stats.imported,imported+720);
  assert.equal(storyClock(resumed).done,true);
  assert.equal(resumed.civic.roll.pleas.filter(x=>x.kind==='story').length,4);
  replay(resumed);
});

test('prior rights and the weather independently constrain the final bargain',()=>{
  const w=through(startCampaign('colony'),[2,3,3]);
  assert.match(sim.command(w,order(3,2)).message,/merchant/);
  assert.equal(storyPage(w).act.options[0].imports,300);
  const start=startCampaign('colony');
  const storm=Array.from({length:90},(_,d)=>d+24).find(d=>localDay(start,d).sky==='storm');
  assert.ok(storm);
  sim.advance(start,storm-24);
  through(start,[1,1,1]);
  assert.match(sim.command(start,order(3)).message,/storm/);
  sign(start,3,3);
});

test('the two sides of 209 BCE share a decision, with actual service, labour loss and return',()=>{
  const alba=startCampaign('alba-fucens-303',{era:1});
  assert.match(storyPage(alba).act.text,/Alba/);
  through(alba,[2,3,3]);
  assert.match(sim.command(alba,order(3,2)).message,/lists/);
  sign(alba,3,3);
  assert.equal(alba.activeLevy,0);
  replay(alba);
  const w=through(startCampaign('fregellae-209'),[3,1,1]);
  const before=w.grain, labour=w.labor;
  const men=storyPage(w).act.options[1].men;
  sign(w,3,2);
  assert.equal(w.activeLevy,men);
  assert.ok(w.labor<labour);
  assert.equal(w.grain,before-440);
  const copy=replay(w);
  sim.advance(copy,179);
  assert.equal(copy.activeLevy,men);
  sim.advance(copy);
  assert.equal(copy.activeLevy,0);
  assert.equal(copy.governance.cohorts.at(-1).status,'returned');
  sim.validateWorld(copy);
});

test('a disputed rent can close the public settlement, and all scenes have art',()=>{
  const w=through(startCampaign('cosa-218'),[2,1,1]);
  assert.match(sim.command(w,order(3,2)).message,/landlord/);
  sign(w,3,1);
  for (const scenario of ['colony','fregellae-209','cosa-218']) {
    const town=through(startCampaign(scenario),[1,1,1,2]);
    const page=storyPage(town);
    assert.ok(page.done);
    for(const act of page.past)assert.ok(sceneArtURL(act.art),act.art);
    replay(town);
  }
});

test('the tour visits the speaking household, follows the light and skips ruins without touching the world',()=>{
  const w=startCampaign('colony');
  sign(w,0);
  const hash=sim.stateHash(w);
  const stops=tourStops(w);
  assert.equal(sim.stateHash(w),hash);
  assert.ok(stops.length>=7);
  assert.ok(stops.every((s,i)=>functioning(w.map.tiles[s.id]) && (!i||s.phase>stops[i-1].phase)));
  const witness=spokesman(w,{kind:'story'});
  const house=stops.find(s=>s.title==='House '+witness.home);
  assert.match(house.text,/Hire local boatmen/);
  w.map.tiles[house.id].building.condition=0;
  assert.ok(!tourStops(w).some(s=>s.id===house.id));
});
