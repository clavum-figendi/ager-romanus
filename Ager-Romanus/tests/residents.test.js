import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {startCampaign} from './helpers/free-town.mjs';
import {command,advance,saveWorld,loadWorld,playReplay,exportReplay,stateHash,getBuildings,contractQuote} from '../src/sim.js';
import {anniversaries,testimony,givenName,identity} from '../src/residents.js';
import {projection,rollPanel,householdPanel} from '../src/roll-ui.js';
import {townCoordinates} from '../src/country-relief.js';
import {createActivity} from '../src/scene-activity.js';
import {terrainHeights,templeOrder,masonryOf} from '../src/scene-model.js';
import {campaignPainting} from '../src/campaign-art.js';
import {CITY_MEDIA} from '../src/city-media.js';

function roundTrip(w){
 const hash=stateHash(w);
 assert.equal(stateHash(loadWorld(saveWorld(w))),hash);
 assert.equal(stateHash(playReplay(exportReplay(w))),hash);
}

test('forecast keeps the live journal untouched and accounts for every grain and loan',()=>{
 const w=startCampaign('colony'),hash=stateHash(w);
 const future=projection(w);
 assert.equal(stateHash(w),hash);
 const rationed=structuredClone(w);
 assert.ok(command(rationed,{type:'ration',enabled:true}).ok);
 const missed=p=>p.rows.reduce((n,m)=>n+m.need-m.fed,0);
 assert.ok(missed(future[2])>missed(projection(rationed)[2]));
 for(const month of future){
  advance(w,30);
  assert.deepEqual(w.civic.roll.market,month.rows);
  assert.equal(w.grain,month.grain);
  for(const g of w.society.groups){
   const rows=month.rows.filter(m=>m.group===g.id);
   for(const [a,b] of [['fed','consumed'],['loan','borrowed'],['need','need']])
    assert.equal(rows.reduce((n,m)=>n+m[a],0),g.lastMarket[b]);
  }
 }
 const short=future[2].rows.find(m=>m.fed<m.need);
 assert.ok(short.why&&householdPanel(w).includes(givenName(short.name)));
 const duplicate=structuredClone(w);
 duplicate.civic.roll.homes[0].people[0]=duplicate.civic.roll.homes[1].people[0];
 assert.throws(()=>loadWorld(saveWorld(duplicate)),/duplicate resident/);
 roundTrip(w);
});

test('a representative recalls a recorded answer on both anniversaries, including broken policy',()=>{
 const w=startCampaign('colony');
 const original=new Map(w.civic.roll.homes.flatMap(h=>h.people.map(p=>[p[0],identity(w,p).name])));
 while(!w.decisions.length&&w.day<360)advance(w,1);
 const recorded=w.civic.roll.pleas.length;
 const d=w.decisions[0];
 assert.ok(command(w,{type:'decide',id:d.id,choice:d.choices[0].id}).ok);
 const p=w.civic.roll.pleas[recorded];
 assert.ok(testimony(w,d).includes(p.answer));
 for(let i=0;i<2;i++){
  advance(w,360);
  assert.ok(w.events.some(e=>e.day===w.day&&e.title===p.name.replace(/ · \d+$/,'')+' of house '+p.home+' remembers the hearing'));
 }
 const survivors=w.civic.roll.homes.flatMap(h=>h.people).filter(p=>original.has(p[0]));
 assert.ok(survivors.length>300);
 for(const person of survivors)assert.equal(identity(w,person).name,original.get(person[0]));
 const living=new Set(survivors.map(p=>identity(w,p).name));
 for(const death of w.civic.roll.vital.filter(v=>!v.born))assert.ok(!living.has(death.name));
 const year=w.living.years.at(-1),vital=w.civic.roll.vital.filter(v=>v.day>(year.year-1)*360&&v.day<=year.year*360);
 assert.equal(vital.filter(v=>v.born).length,year.births);
 assert.equal(vital.filter(v=>!v.born).length,year.deaths);
 assert.ok(w.civic.roll.pleas.some(p=>p.mood===-2));
 roundTrip(w);
 const f=w.factions[p.faction];f.support=50;
 w.ration=false;w.civic.roll.pleas=[{...p,kind:'harvest',mood:1}];
 anniversaries(w,{report(){}});
 assert.equal(f.support,49);
});

test('grain contracts commit real stock, close the daily market and collect credit once',()=>{
 const w=startCampaign('colony'),q=contractQuote(w,0,200,'credit');
 const terms={type:'civic.contract',neighbor:0,quantity:200,terms:'credit'};
 const before=w.treasury,supply=w.neighbors[0].grain;
 assert.ok(command(w,terms).ok);
 assert.equal(w.treasury,before-q.now);
 assert.equal(w.neighbors[0].grain,supply-200);
 assert.equal(w.shipments.at(-1).quantity,200);
 assert.ok(!command(w,{type:'civic.bid',neighbor:0,discount:5}).ok);
 advance(w,59);
 assert.ok(!command(w,terms).ok);
 assert.equal(w.civic.roll.notes[0].balance,q.balance);
 const broken=structuredClone(w),trust=broken.neighbors[0].trust;
 broken.treasury=0;broken.day=60;
 anniversaries(broken,{report(){}});
 assert.equal(broken.neighbors[0].trust,Math.max(0,trust-15));
 broken.treasury=q.balance+10;broken.day++;
 anniversaries(broken,{report(){}});
 assert.equal(broken.treasury,10);
 advance(w,2);assert.equal(w.civic.roll.notes[0].balance,0);
 roundTrip(w);
});

test('town and relief share a reversible survey, staffed stalls use the roll',()=>{
 const w=startCampaign('colony'),hash=stateHash(w);
 const {X,Z,toTown}=townCoordinates({geo:{town:{x:301,y:407},cell:30}},w);
 const p=toTown(X(42.3),Z(30.25));
 assert.ok(Math.hypot(p.x-42.3,p.z-30.25)<1e-8);
 const geo=new THREE.BoxGeometry(),mat=new THREE.MeshBasicMaterial();
 const a=createActivity(w,getBuildings(w),terrainHeights(w.map),new Proxy({},{get:()=>geo}),new Proxy({},{get:()=>mat}),'low');
 try{
  a.update(8);
  const sellers=a.actors.filter(x=>x.kind==='seller');
  assert.equal(sellers.length,3);
  for(const s of sellers){
   const card=a.describe(s);
   assert.ok(rollPanel(w).includes(card.title));
   assert.doesNotMatch(card.title,/\d/,'a person is named, not numbered');
   assert.ok(card.text.includes(s.goods));
  }
  assert.equal(stateHash(w),hash);
 }finally{a.dispose();geo.dispose();mat.dispose();}
});

test('period details follow the correct grid and opening',()=>{
 const w=startCampaign('paestum-273');
 assert.deepEqual([38,51,53].map(y=>templeOrder(w,{y})),[[6,13],[6,14],[9,18]]);
 assert.equal(masonryOf(startCampaign('tarraco-218')),'rampart');
 assert.equal(campaignPainting('carthage-122','carthage',44)===CITY_MEDIA['scene-carthage-122'],true);
});
