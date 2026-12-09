import test from "node:test";
import assert from "node:assert/strict";
import {createWorld,advance,command,validateWorld,saveWorld,loadWorld,stateHash,exportReplay,playReplay} from "../src/sim.js";
import {reconcileSociety,executeSocietyCommand} from "../src/society.js";
const world=()=>createWorld(73,{contractRevision:"contracts-v1"});
function pair(){const w=world();executeSocietyCommand(w,{type:"society.split",group:"g0",count:125,name:"Cash rich workers"});const a=w.society.groups.find(g=>g.id==="g0"),b=w.society.groups.at(-1);a.wealth=0;a.debt=1000;b.wealth=5000;for(const e of w.estates)e.grain=40;for(const t of w.society.tenures)if(t.owner===a.id){t.owner="g3";w.estates.find(e=>e.id===t.estate).owner=3;}reconcileSociety(w);return {w,a,b};}
test("same-size same-stratum actual cash determines scarce-food purchases and persistent hunger",()=>{const {w,a,b}=pair();advance(w,30);assert.ok(b.lastMarket?.purchased>a.lastMarket?.purchased);assert.ok(b.food>a.food);assert.equal(a.lastMarket.borrowed,0);Object.assign(w.society.tenures.find(t=>t.owner==="g3"),{tenant:a.id,rent:1000,nextRent:60,expires:360});for(let i=0;i<3;i++){for(const e of w.estates)e.grain=40;advance(w,30);}assert.ok(a.hungryMonths>=3);assert.ok(a.count<b.count);assert.ok(a.debt>=1000);assert.equal(validateWorld(w),true);});
test("rent paid before food bidding reduces only tenant food access",()=>{const {w,a,b}=pair();a.wealth=b.wealth=1000;a.debt=b.debt=1000;const t=w.society.tenures.find(t=>t.owner==="g3");Object.assign(t,{tenant:a.id,rent:1000,nextRent:30,expires:360});reconcileSociety(w);advance(w,30);assert.equal(w.society.ledger.rent,1000);assert.ok(a.lastMarket.purchased<b.lastMarket.purchased);assert.ok(a.food<b.food);});
test("independent legal status restricts office eligibility not private wealth",()=>{const w=world();advance(w,1);const g=w.society.groups.find(g=>g.cohort===3);g.legalStatus="resident";g.wealth=999999;reconcileSociety(w);const r=command(w,{type:"society.platform",candidate:"aelia",policy:"civic"});assert.equal(r.ok,false);assert.equal(r.code,"ELIGIBILITY");g.legalStatus="citizen";g.wealth=0;reconcileSociety(w);assert.equal(command(w,{type:"society.platform",candidate:"aelia",policy:"civic"}).ok,true);});

test('player can inspect group bids, hunger duration and scenario-owned rights',async()=>{const {societyPanel}=await import('../src/society-ui.js');const {w}=pair();advance(w,30);const html=societyPanel(w);assert.match(html,/Last month bought/);assert.match(html,/hungry month/);assert.match(html,/citizen/);});
test('detail roots conserve physical grain daily, with split/merge and loaded continuation',()=>{
 const w=world();assert.equal(command(w,{type:'society.split',group:'g0',count:125,name:'Separate workers'}).ok,true);
 const stock=w=>w.grain+w.estates.reduce((n,e)=>n+e.grain,0)+w.neighbors.reduce((n,e)=>n+e.grain,0)+w.cohorts.reduce((n,c)=>n+c.inventory,0)+w.shipments.filter(s=>s.status==='transit').reduce((n,s)=>n+s.quantity,0);
 const initial=stock(w);
 for(let d=1;d<=720;d++){
  advance(w,1);assert.equal(validateWorld(w),true);
  assert.equal(stock(w),initial+w.stats.produced+w.stats.regionalProduced-w.stats.consumed-w.stats.regionalConsumed-w.stats.losses-w.stats.grainExported,'grain day '+d);
  for(const c of w.cohorts)for(const k of ['count','wealth','debt','inventory'])assert.equal(c[k],w.society.groups.filter(g=>g.cohort===c.id).reduce((n,g)=>n+g[k],0));
  assert.ok(w.society.groups.every(g=>g.wealth>=0&&g.inventory>=0));
  if(d===60){const before=stock(w);assert.equal(command(w,{type:'society.merge',from:'g4',into:'g0'}).ok,true);assert.equal(stock(w),before);}
 }
 const restored=loadWorld(saveWorld(w));advance(w,90);advance(restored,90);assert.equal(stateHash(w),stateHash(restored));
 assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});

test('rations target actual poor groups rather than their wealthy compatibility stratum',()=>{const {w,a,b}=pair();b.wealth=100000;for(const e of w.estates)e.grain=0;w.grain=100;w.stats.grainLedger.initial=100;w.ration=true;reconcileSociety(w);advance(w,30);assert.ok(a.lastMarket.consumed>0);});
test('market credit and title receipts conserve cash apart from explicit wages and recorded external costs',()=>{const w=world();for(const c of w.cohorts)c.wealth=c.id===3?30000:0;reconcileSociety(w);const cash=w=>w.treasury+w.society.groups.reduce((n,g)=>n+g.wealth,0);const before=cash(w),earned=w.cohorts.map(c=>Math.floor(c.count*[420,200,500,400][c.id]*(c.id===0?110:100)/10000)),wages=earned.reduce((n,x)=>n+x,0)-Math.floor(earned[0]*70/100);advance(w,30);reconcileSociety(w);assert.ok(w.society.groups.some(g=>g.lastMarket.borrowed>0));assert.equal(cash(w),before+wages-w.stats.householdImports-w.stats.maintenancePaid-w.stats.tradePaid-w.logistics.freight);});

test('secured bankruptcy changes title without erasing distinct food distress or replay/load continuation',()=>{
 const w=world(),g=w.society.groups.find(g=>g.id==='g0');
 for(const t of w.society.tenures)if(t.owner===g.id&&t.estate!==0){t.owner='g3';w.estates.find(e=>e.id===t.estate).owner=3;}
 assert.equal(command(w,{type:'society.credit',lender:'g3',borrower:'g0',amount:12000,interest:10,estate:0}).ok,true);
 g.wealth=0;w.estates[0].grain=0;reconcileSociety(w);
 advance(w,90);const dispute=w.society.disputes.find(d=>d.kind==='debt'&&d.status==='open');assert.ok(dispute);assert.ok(g.hungryMonths>=3);assert.ok(g.count<250);
 const before=w.society.loans[0].principal;
 assert.equal(command(w,{type:'society.resolveDispute',dispute:dispute.id,choice:'foreclose'}).ok,true);
 assert.equal(w.society.tenures.find(t=>t.estate===0).owner,'g3');assert.ok(w.society.loans[0].principal<before);assert.equal(w.society.loans[0].status,'unsecured');assert.equal(g.legalStatus,'citizen');assert.equal(validateWorld(w),true);
 const loaded=loadWorld(saveWorld(w));advance(w,120);advance(loaded,120);assert.equal(stateHash(w),stateHash(loaded));
});

test('contracts food diagnostics reject malformed fields and incompatible-status merges',()=>{const {w,a,b}=pair();advance(w,30);for(const value of [0,null,false,{...a.lastMarket,access:101},{...a.lastMarket,purchased:a.lastMarket.consumed+1}]){const p=structuredClone(w);p.society.groups.find(g=>g.id===a.id).lastMarket=value;assert.throws(()=>validateWorld(p),/society/);}b.legalStatus='resident';reconcileSociety(w);const before=stateHash(w);assert.equal(command(w,{type:'society.merge',from:b.id,into:a.id}).ok,false);assert.equal(stateHash(w),before);});
