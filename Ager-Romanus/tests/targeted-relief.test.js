import test from 'node:test';
import assert from 'node:assert/strict';
import {advance,createWorld,stateHash,loadWorld,saveWorld,playReplay,exportReplay,command} from '../src/sim.js';
import {householdFoodMarket} from '../src/society-food.js';
import {publishSociety} from '../src/society.js';
import {VECTORS,runVector} from '../tools/conformance.mjs';
import {flowReport,flowSnapshot} from '../src/flows.js';
import {fiscalOutlook,provincialShare} from '../src/civic-costs.js';
import {panelContent} from '../src/panels.js';

function fresh(id='relief-wartime') {
  return runVector(VECTORS.find(v=>v.id===id),{months:0}).world;
}

// Remove the private supply to isolate transfers from the public reserve.
function meals(stock, shortfall, revision='upkeep-v2'){
  const w=fresh();
  w.options.fiscalRevision=revision;
  w.ration=true;
  w.grain=stock;
  for(const e of w.estates)e.grain=e.seed;
  for(const [i,g] of w.society.groups.entries())g.inventory=g.count*3-shortfall(g,i);
  publishSociety(w);
  const old=w.stats.grainLedger.rations;
  householdFoodMarket(w,{markets:false,well:true,buyFood:()=>0,report:()=>{},context:{}});
  assert.equal(stock-w.grain,w.stats.grainLedger.rations-old);
  return w;
}

test('the standing ration leaves a full town untouched and fills only a measured gap',()=>{
  const full=meals(3000,()=>0);
  assert.equal(full.grain,3000);
  const short=meals(3000,(g,i)=>i===1?7:0);
  assert.equal(short.grain,2993);
  assert.ok(short.society.groups.every(g=>g.lastMarket.consumed===g.lastMarket.need));
  assert.equal(short.stats.consumed,full.stats.consumed);
  const old=meals(3000,()=>0,'upkeep-v1');
  assert.equal(old.grain,3000-2*old.population);
});

test('scarcity shares grain in proportion to unmet meals and respects both limits',()=>{
  for(const reserve of [0,1,101,3000]){
    const w=meals(reserve,g=>3*g.count);
    const total=Math.min(reserve,w.population*2);
    const groups=w.society.groups;
    assert.equal(groups.reduce((a,g)=>a+g.lastMarket.consumed,0),total);
    assert.equal(w.grain,reserve-total);
    for(const g of groups){
      const ideal=total*g.lastMarket.need/(3*w.population);
      assert.ok(Math.abs(g.lastMarket.consumed-ideal)<1);
      assert.equal(g.inventory,0);
    }
  }
});

test('the provincial share reconciles across months, including odd receipts and replay',()=>{
  const w=fresh('province-agyrium');
  const previous=createWorld(w.seed,{...w.options,content:w.content,fiscalRevision:'upkeep-v1'});
  const before=flowSnapshot(w);
  assert.equal(provincialShare(w,101),50);
  assert.equal(provincialShare(previous,101),0);
  assert.equal(fiscalOutlook(w).assessed,Math.ceil(fiscalOutlook(previous).assessed/2));
  assert.equal(command(w,{type:'tax',rate:5}).ok,false);
  assert.doesNotMatch(panelContent(w,'economy'),/id="tax-rate"/);
  advance(w,30);advance(previous,30);
  assert.equal(w.stats.taxCollected,previous.stats.taxCollected);
  assert.equal(previous.treasury-w.treasury,provincialShare(w));
  const resumed=loadWorld(saveWorld(w));
  advance(resumed,150);advance(w,150);
  assert.equal(stateHash(resumed),stateHash(w));
  const r=flowReport(w,before,'treasury');
  assert.equal(r.rows.find(row=>row[0]==='Provincial administration')[1],-Math.floor(w.stats.taxCollected/2));
  assert.equal(r.rows.reduce((a,row)=>a+row[1],0),r.net);
  assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});

test('an empty granary and a recalled magistrate show the reason for unavailable actions',()=>{
  const w=fresh();
  w.grain=0;
  let html=panelContent(w,'economy');
  assert.match(html,/granary is empty/);
  assert.doesNotMatch(html,/release-quantity/);
  w.grain=300;
  w.authority.spend=w.authority.tax=false;
  html=panelContent(w,'economy');
  assert.doesNotMatch(html,/release-quantity|data-policy="ration"|id="tax-rate"/);
  assert.match(html,/office cannot release/);
});
