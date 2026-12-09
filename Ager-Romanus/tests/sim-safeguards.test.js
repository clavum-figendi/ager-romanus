import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,command,validateCommand,stateHash,saveWorld,loadWorld,validateWorld,exportReplay,playReplay} from '../src/sim.js';
import {canonicalHash} from '../src/kernel.js';
import {BUILDINGS,VERSION,COMMAND_FIELDS,CONTENT_HASH,DEFAULT_CONTENT,resolveContent} from '../src/content.js';

test('content identity is derived from immutable gameplay definitions, not a literal package label',()=>{
 assert.equal(VERSION,3,'expanded content rules have an explicit version');
 assert.match(BUILDINGS.temple.description,/enables civic feasts/i);
 const {hash,...definitions}=DEFAULT_CONTENT;
 assert.equal(CONTENT_HASH,canonicalHash(definitions));
 assert.ok(Object.values(BUILDINGS).every(Object.isFrozen));
 assert.ok(Object.isFrozen(COMMAND_FIELDS)&&Object.values(COMMAND_FIELDS).every(Object.isFrozen));
 const changed=structuredClone(definitions);changed.buildings.well.cost++;
 assert.notEqual(CONTENT_HASH,canonicalHash(changed));
});

test('the instructional year is forgiving but policy and weather still produce emergent food inequality',()=>{
 const summaries=[];
 for(const seed of [1,24,240,720]) {
  const a=createWorld(seed),b=createWorld(seed);command(b,{type:'ration',enabled:true});
  advance(a,360);assert.ok(a.population>=480);assert.ok(a.cohorts.every(c=>c.food>=85));
  advance(a,720);advance(b,1080);
  assert.ok(a.cohorts[1].food<90&&a.cohorts[1].debt>0);assert.equal(b.cohorts[1].food,100);
  assert.ok(a.grain>b.grain);summaries.push(a.stats.harvestHistory.map(h=>h.quantity).join(','));
 }
 assert.equal(new Set(summaries).size,4);
 const dry=createWorld(240,{climate:'dry'}),normal=createWorld(240);
 advance(dry,3600);advance(normal,3600);
 assert.ok(dry.population<normal.population);assert.ok(dry.cohorts[0].food<normal.cohorts[0].food);
});

test('portable replay rejects excessive horizons and command work before executing',()=>{
 const source=JSON.parse(exportReplay(createWorld()));
 const encode=change=>{const e=structuredClone(source);change(e);const {checksum,...data}=e;e.checksum=canonicalHash(data);return JSON.stringify(e);};
 assert.throws(()=>playReplay(encode(e=>{e.day=36001;})),/replay work budget/i);
 assert.throws(()=>playReplay(encode(e=>{e.journal=Array.from({length:10001},()=>({day:0,command:{type:'tax',rate:5}}));})),/replay work budget/i);
 assert.throws(()=>playReplay(encode(e=>{e.hidden=true;})),/record fields/);
});

test('rehashed saves reject malformed nested data, unknown fields and forged future event structure',()=>{
 const w=createWorld();advance(w,90);
 assert.equal(command(w,{type:'build',building:'well',tile:11*28+11}).ok,true);
 assert.equal(command(w,{type:'import',neighbor:1,quantity:100}).ok,true);
 const mutations={
  rootExtension:s=>{s.executable='not part of this format';},
  mapExtension:s=>{s.map.hidden=[];},
  falseBuilding:s=>{s.map.tiles[0].building=false;},
  missingEstateName:s=>{delete s.estates[0].name;},
  missingNeighborName:s=>{delete s.neighbors[0].name;},
  malformedMemory:s=>{s.neighbors[0].memories.push({day:-1,action:'anything'});},
  malformedHistory:s=>{s.stats.harvestHistory.push({day:0});},
  malformedPetitionHistory:s=>{s.petitionHistory.levy='yesterday';},
  forgedChoice:s=>{s.decisions[0].choices[0].id='not-a-supported-response';},
  expiredPetition:s=>{s.decisions[0].expires=s.day;},
  missingExpiry:s=>{s.queue=s.queue.filter(e=>e.type!=='decisionExpire');},
  futureMonth:s=>{s.queue.find(e=>e.type==='month').day+=300;},
  eventPayload:s=>{s.queue.find(e=>e.type==='weather').data.extra=true;},
  falseConstructionProgress:s=>{s.map.tiles[11*28+11].building.progress=99;},
  privatePublicWork:s=>{s.map.tiles[11*28+11].owner='private';},
  unsafeFutureArithmetic:s=>{s.cohorts[0].wealth=Number.MAX_SAFE_INTEGER;},
  shipmentDelay:s=>{s.shipments[0].delayed='yes';},
  futureArrivalMarkedComplete:s=>{s.shipments[0].status='arrived';s.queue=s.queue.filter(e=>e.type!=='arrival');},
  duplicateReport:s=>{s.events[1].id=s.events[0].id;},
  missingSeverity:s=>{delete s.events[0].severity;},
  factionIdentity:s=>{s.factions[1].id=s.factions[0].id;},
  herdOwnership:s=>{delete s.herds[0].owner;},
 };
 const accepted=[];for(const [name,change] of Object.entries(mutations)) {
  try {loadWorld(rehashedSave(w,change));accepted.push(name);}catch(e){assert.match(e.message,/Invalid save/);}
 }
 assert.deepEqual(accepted,[],'malformed saves accepted');
});

function rehashedSave(w,change) {
 const envelope=JSON.parse(saveWorld(w));change(envelope.state);
 envelope.checksum=canonicalHash(envelope.state);return JSON.stringify(envelope);
}

test('credit is denominated in coins and arrears remain bounded during a thousand-year run',()=>{
 const w=createWorld(19);advance(w,360000);assert.equal(validateWorld(w),true);
 assert.ok(w.cohorts.every(c=>c.debt<100000));
 const poor=createWorld();poor.cohorts[0].wealth=0;poor.cohorts[0].debt=1999;poor.price=400;
 advance(poor,30);
 // The 2,000-coin credit ceiling may accrue 1% interest, not borrow four times the remaining coin headroom.
 assert.ok(poor.cohorts[0].debt<=2020);
});

test('petition policy responses cannot bypass the same authority required by direct commands',()=>{
 const w=createWorld(22,{climate:'dry'});advance(w,90);
 for(const [kind,choice] of [['harvest','ration'],['woodland','protect']]) {
  for(let i=0;i<24&&!w.decisions.some(d=>d.kind===kind);i++) advance(w,30);
  const d=w.decisions.find(d=>d.kind===kind);assert.ok(d,kind);
  w.authority.spend=false;const before=stateHash(w),c={type:'decide',id:d.id,choice};
  assert.equal(validateCommand(w,c).ok,false,kind);
  assert.equal(command(w,c).ok,false,kind);assert.equal(stateHash(w),before);
  w.authority.spend=true;assert.equal(command(w,c).ok,true);
 }
});

test('autonomous builders cannot appropriate municipal materials without fiscal and trade authority',()=>{
 for(const capability of ['spend','trade']) {
  const w=createWorld();w.authority[capability]=false;const timber=w.timber,stone=w.stone;
  advance(w,30);
  assert.equal(w.stats.privateMaterialSales,0,capability);assert.equal(w.timber,timber);assert.equal(w.stone,stone);
  assert.ok(!w.map.tiles.some(t=>t.building?.private));
 }
 const w=createWorld();w.authority.construct=false;
 const timber=w.timber,stone=w.stone;advance(w,30);
 assert.equal(w.timber,timber-BUILDINGS.housing.timber);assert.equal(w.stone,stone-BUILDINGS.housing.stone);
 assert.equal(w.stats.privateMaterialSales,BUILDINGS.housing.cost);
 assert.ok(w.map.tiles.some(t=>t.owner==='private'&&t.building?.private&&t.building.progress<100));
 advance(w,20);assert.equal(w.stats.privateBuildings,1);
});

test('a functioning sanctuary enables civic feasts and paid upkeep restores ruined public services',()=>{
 const content=resolveContent([{manifest:{id:'test.no-trade',version:'1.0.0',dependencies:{}},content:{patches:Object.entries(DEFAULT_CONTENT.offices).map(([id,d])=>({table:'offices',id,field:'capabilities',expect:d.capabilities,value:d.capabilities.filter(c=>c!=='trade')}))}}]);
 const w=createWorld(7,{content});w.taxRate=0;w.treasury=0;for(const a of w.society.actors)if(a.id!==w.society.player)a.eligible=false;
 advance(w,1800);
 const sanctuary=w.map.tiles.find(t=>t.building?.type==='temple').building;
 assert.equal(sanctuary.condition,0);assert.ok(w.routes.every(r=>r.condition===40));
 w.treasury=1000;w.taxRate=20;
 const before=stateHash(w);assert.equal(command(w,{type:'festival'}).ok,false);assert.equal(stateHash(w),before);
 advance(w,390);assert.ok(sanctuary.condition>=25);assert.ok(w.stats.maintenancePaid>0);
 const grain=w.grain,coin=w.treasury,trust=w.neighbors[0].trust;
 assert.equal(command(w,{type:'festival'}).ok,true);assert.equal(w.grain,grain-120);assert.equal(w.treasury,coin-100);
 assert.ok(w.neighbors[0].trust>trust);assert.equal(w.festivalUntil,w.day+3);
 assert.equal(validateWorld(w),true);
});
