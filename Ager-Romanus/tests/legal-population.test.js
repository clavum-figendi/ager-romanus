import {householdFoodMarket} from '../src/society-food.js';
import {publishSociety,allocate} from '../src/society.js';
import {societyPanel} from '../src/society-ui.js';
import {provincialContent} from '../src/provincial-scenario.js';
import test from 'node:test';
import {startCampaign} from '../tools/start-campaign.mjs';
import {populationRights} from '../src/legal-population.js';
import {units} from '../src/polity/government.js';
import assert from 'node:assert/strict';
import {createWorld,advance,stateHash,saveWorld,loadWorld,exportReplay,playReplay,command} from '../src/sim.js';
import {executeSocietyCommand,officeEligible,validateSociety} from '../src/society.js';
const fresh=()=>createWorld(240,{contractRevision:'contracts-v1',populationRevision:'legal-populations-v1'});
test('opt-in population partitions existing residents and stocks by independent condition and citizenship',()=>{
 const w=fresh(),gs=w.society.groups;
 assert.equal(w.population,480);assert.equal(gs.reduce((n,g)=>n+g.count,0),480);
 assert.ok(gs.some(g=>g.legalCondition==='enslaved'));
 assert.ok(gs.every(g=>!Object.hasOwn(g,'legalStatus')),'new registers must not retain contradictory one-axis legacy labels');
 assert.ok(gs.some(g=>g.legalCondition==='freed'&&g.citizenship==='peregrine'));
 assert.ok(gs.some(g=>g.legalCondition==='freed'&&g.citizenship==='roman'));
 assert.equal(validateSociety(w),true);
});
test('released contracts-v1 identity remains exact',()=>{
 const w=createWorld(240,{contractRevision:'contracts-v1'});assert.equal(stateHash(w),'e29a0ec7f1de0af5');advance(w,90);assert.equal(stateHash(w),'336ffcfec3628680');
});

test('condition controls office, contracts and merge, not wealth',()=>{
 const w=fresh(),g=w.society.groups.find(g=>g.legalCondition==='enslaved'),freed=w.society.groups.find(g=>g.legalCondition==='freed');
 const actor=w.society.actors.find(a=>a.group===freed.id);assert.equal(officeEligible(w,actor),false);
 assert.equal(executeSocietyCommand(w,{type:'society.landSale',estate:0,buyer:g.id,offer:100}).code,'LEGAL_CONDITION');
 assert.equal(executeSocietyCommand(w,{type:'society.lease',estate:0,tenant:g.id,rent:8,days:30}).code,'LEGAL_CONDITION');
 assert.equal(executeSocietyCommand(w,{type:'society.split',group:g.id,count:10,name:'Dependent households'}).ok,true);
 const child=w.society.groups.at(-1);assert.equal(child.controller,g.controller);
 assert.equal(executeSocietyCommand(w,{type:'society.merge',from:child.id,into:g.id}).ok,true);
 assert.equal(executeSocietyCommand(w,{type:'society.merge',from:g.id,into:'g0'}).ok,false);
});
test('dependent food consumes finite provisions without creating debt; persistence preserves revision',()=>{
 const w=fresh();advance(w,90);const g=w.society.groups.find(g=>g.legalCondition==='enslaved');
 assert.equal(g.debt,0);assert.equal(g.lastMarket.borrowed,0);assert.ok(g.lastMarket.consumed>0);
 assert.equal(stateHash(loadWorld(saveWorld(w))),stateHash(w));assert.equal(validateSociety(w),true);
});

test('new register displays condition citizenship rights controller and sourced prototype context',()=>{
 const html=societyPanel(fresh());for(const text of ['Standing in law','held by','enslaved','peregrine','libertae','20%','Gaius','No sale'])assert.ok(html.includes(text),text);
});
test('opt-in replay and Sicily scenario preserve local rights without rewriting released options',()=>{
 const w=createWorld(240,{content:provincialContent(),scenario:'sicily-agyrium',rules:'living',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1'});
 assert.equal(w.society.groups.find(g=>g.legalCondition==='enslaved').count,70);
 assert.equal(w.society.groups[3].citizenship,'local');assert.equal(w.authority.levy,false);assert.equal(w.authority.tax,false);
 assert.ok(command(w,{type:'society.split',group:'g2',count:5,name:'Freed households'}).ok);
 advance(w,360);assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});

test('economic strata do not define condition and Latin tenants retain distinct citizenship',()=>{
 const w=fresh(),gs=w.society.groups;
 assert.equal(gs.find(g=>g.id==='g1').citizenship,'latin');
 assert.ok(gs.some(g=>g.legalCondition==='freed'&&g.cohort===0));
 assert.ok(gs.some(g=>g.legalCondition==='freed'&&g.cohort===3));
 const actor=w.society.actors.find(a=>a.id==='aelia');actor.group=gs.find(g=>g.cohort===3&&g.legalCondition==='freed').id;
 assert.equal(officeEligible(w,actor),false);
});

test('unknown revisions and forged dependent accounts or office holders are rejected',()=>{
 assert.throws(()=>createWorld(1,{populationRevision:'legal-populations-v1'}));
 assert.throws(()=>createWorld(1,{contractRevision:'contracts-v1',populationRevision:'future'}));
 const w=fresh(),g=w.society.groups.find(g=>g.legalCondition==='enslaved');g.controller='missing';assert.throws(()=>validateSociety(w));
 const v=fresh();v.society.offices[0].holder='valeria';assert.throws(()=>validateSociety(v));
});

test('dependent work transfers existing earnings unequally; no food stock means no fictitious provisions',()=>{
 const w=fresh();w.taxRate=0;for(const e of w.estates)e.grain=0;
 for(const g of w.society.groups)g.debt=0;publishSociety(w);
 const gs=w.society.groups,g=gs.find(g=>g.legalCondition==='enslaved');
 const before=gs.reduce((n,g)=>n+g.wealth,0),dependentBefore=g.wealth;
 const c0=gs.filter(g=>g.cohort===0),earned=w.cohorts.map(c=>Math.floor(c.count*[420,200,500,400][c.id]/100)),wage0=earned[0];
 // Allocation is deterministic largest-remainder, not an independent wage pool; the landed pay most of the labourers' wage.
 const retained=Math.floor(allocate(wage0,c0.map(x=>x.count))[c0.indexOf(g)]/5);
 const creditor=gs.find(x=>x.cohort===3),expectedWage=earned.reduce((n,x)=>n+x,0)-Math.min(creditor.wealth,Math.floor(wage0*70/100));
 householdFoodMarket(w,{markets:false,well:true,buyFood:()=>0,report:()=>{},context:{}});
 assert.equal(gs.reduce((n,g)=>n+g.wealth,0)-before,expectedWage-w.stats.householdImports);
 assert.equal(g.wealth-dependentBefore,retained);
 assert.equal(g.lastMarket.consumed,0);assert.equal(g.debt,0);
});
test('overlay conserves every starting stock and relief remains lawful for dependent people',()=>{
 const w=fresh(),old=createWorld(240,{contractRevision:'contracts-v1'});
 for(const key of ['count','wealth','debt','inventory'])assert.equal(w.society.groups.reduce((n,g)=>n+g[key],0),old.society.groups.reduce((n,g)=>n+g[key],0));
 const g=w.society.groups.find(g=>g.legalCondition==='enslaved'),grain=w.grain;
 assert.ok(command(w,{type:'society.charity',source:'public',group:g.id,quantity:20}).ok);
 assert.equal(w.grain,grain-20);assert.equal(g.inventory,20);assert.equal(g.count,55);
 assert.ok(w.society.memories.some(m=>m.kind==='legalPopulation'));
 assert.ok(w.events.some(e=>e.category==='population'&&e.title==='Legal population register opened'));
});

test('free peregrine and freed households can transact without purchasing civic eligibility',()=>{
 const w=fresh(),peregrine=w.society.groups.find(g=>g.citizenship==='peregrine'&&g.legalCondition==='freeborn'),freed=w.society.groups.find(g=>g.cohort===3&&g.legalCondition==='freed');
 assert.ok(command(w,{type:'society.lease',estate:0,tenant:peregrine.id,rent:8,days:30}).ok);
 assert.ok(command(w,{type:'society.landSale',estate:1,buyer:freed.id,offer:300}).ok);
 assert.equal(w.society.tenures.find(t=>t.estate===1).owner,freed.id);
 assert.equal(freed.legalCondition,'freed');assert.equal(freed.citizenship,'roman');
 assert.equal(command(w,{type:'society.sellPerson',group:peregrine.id,price:100}).ok,false);
 assert.equal(validateSociety(w),true);
});

test('fourth-century settlers share a civic roll across occupations and dependants are counted once',()=>{
 for(const [scenario,roll,count] of [['tarracina-329','roman',190],['fregellae-328','latin',248]]){
  const w=startCampaign(scenario,{seed:43}),groups=w.society.groups;
  assert.equal(groups.reduce((n,g)=>n+g.count,0),w.population);
  assert.equal(w.settlement.realm.house.citizenship,roll);
  assert.equal(groups.find(g=>g.id==='g1').citizenship,roll,'tenant farmers on the colonial roll');
  const enrolled=groups.filter(g=>populationRights(w,g).ballot);
  assert.equal(enrolled.reduce((n,g)=>n+g.count,0),count);
  assert.ok(enrolled.every(g=>g.citizenship===roll));
  assert.ok(groups.some(g=>g.legalCondition==='freeborn'&&!populationRights(w,g).ballot));
  assert.ok(groups.filter(g=>g.legalCondition==='freed').every(g=>!populationRights(w,g).office));
  assert.ok(units(w).slice(0,4).every(unit=>unit.men===Math.floor(count/16)));
  assert.equal(validateSociety(w),true);
 }
});
