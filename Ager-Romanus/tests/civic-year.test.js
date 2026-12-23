import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { enlargedContent } from '../src/enlarged-content.js';
import { militaryPicture } from '../src/military-picture.js';

const content = enlargedContent(expandedContent(frontierContent(bundledContent())));
const RULES = { rules: 'living', contractRevision: 'contracts-v1', chronicleRevision: 'local-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' };
import {magistrates,colleagueOf} from '../src/house.js';
import {electionForecast} from '../src/society.js';
const town=(scenario='tarraco-218')=>sim.createWorld(11,{...RULES,scenario,content,civicRevision:'civic-v1'});
const roundtrip=w=>{
 const copy=sim.loadWorld(sim.saveWorld(w));assert.equal(sim.stateHash(w),sim.stateHash(copy));
 assert.equal(sim.stateHash(w),sim.stateHash(sim.playReplay(sim.exportReplay(w))));return copy;
};
test('an appointed prefect serves alone; an annual review replaces the ballot and replays',()=>{
 const w=town();assert.equal(colleagueOf(w),null);assert.equal(electionForecast(w),null);
 const office=w.society.offices[0];sim.advance(w,office.nextElection);
 assert.equal(w.society.elections.length,0);assert.equal(w.civic.review.day,w.day);
 assert.equal(w.authority.construct,w.civic.review.score>=60);
 assert.deepEqual(magistrates(w),[office.holder]);roundtrip(w);
 const old=sim.createWorld(11,{...RULES,scenario:'tarraco-218',content});
 assert.ok(colleagueOf(old));assert.ok(!old.civic);assert.ok(electionForecast(old));
 assert.throws(()=>sim.createWorld(11,{...RULES,scenario:'colony',content,civicRevision:'fake'}));
});
test('poor provisioning and unpaid accounts cause actual recall; recovery can restore office',()=>{
 const w=town(),office=w.society.offices[0];
 const year=(poor)=>{while(w.day<office.nextElection-1){w.grain=poor?0:9000; w.treasury=poor?0:6000;sim.advance(w,1);}sim.advance(w,1);};
 year(true);assert.equal(w.authority.tax,false);assert.equal(sim.command(w,{type:'tax',rate:5}).ok,false);
 year(false);assert.equal(w.authority.tax,true);assert.equal(w.society.elections.length,0);
});
import {mandates,promiseDeadline} from '../src/public-promise.js';
import * as civic from '../src/civic-year.js';
const answer=(stage,choice)=>({type:'civic.answer',stage,choice});
test('Ostia: send the grain, meet the second request once and carry the settlement across saves',()=>{
 const w=town('colony');assert.ok(!sim.command(w,answer(1,1)).ok);
 sim.advance(w,20);const q=w.grain,exp=w.stats.grainExported;
 assert.ok(sim.command(w,answer(1,1)).ok);
 assert.equal(w.grain,q-300);assert.equal(w.stats.grainExported,exp+300);
 const hash=sim.stateHash(w);assert.ok(!sim.command(w,answer(1,1)).ok);assert.equal(sim.stateHash(w),hash);
 const copy=roundtrip(w);sim.advance(copy,60);assert.ok(civic.hearing(copy).title.includes('Rome'));
 assert.ok(sim.command(copy,answer(2,2)).ok);roundtrip(copy);
 sim.advance(copy,promiseDeadline(copy)-copy.day);const end=copy.civic.legacy;
 assert.ok(end);assert.equal(end.day,1800);sim.advance(copy,20);assert.deepEqual(copy.civic.legacy,end);roundtrip(copy);
});
test('petitions lapse, hostile extra fields and altered decisions do not survive validation',()=>{
 const w=town('colony');sim.advance(w,20);
 assert.ok(!sim.command(w,{...answer(1,2),cost:0}).ok);
 const g=w.grain;w.grain=0;assert.ok(!sim.command(w,answer(1,1)).ok);w.grain=g;
 sim.advance(w,120);assert.ok(!sim.command(w,answer(2,1)).ok);roundtrip(w);
 w.civic.answers[0]=1;assert.throws(()=>sim.saveWorld(w));
});
test('every named campaign has a local case and both paths offer a distinct second hearing',()=>{
 const titles=new Set();for(const id of Object.keys(mandates)){
  const w=town(id);sim.advance(w,20);titles.add(civic.hearing(w).title);
  const copy=sim.loadWorld(sim.saveWorld(w));
  for(const [world,c] of [[w,1],[copy,2]]){assert.ok(sim.command(world,answer(1,c)).ok,id);sim.advance(world,60);}
  assert.notEqual(civic.hearing(w).title,civic.hearing(copy).title,id);
 }assert.equal(titles.size,Object.keys(mandates).length);
});
import {cityPicture} from '../src/military-picture.js';
import {battleScene} from '../src/encounter.js';
const order=formation=>({type:'civic.watch',formation});
test('watch formation persists, locks on contact and carries fatigue through reload',()=>{
 const w=town('colony');assert.ok(sim.command(w,order('reserve')).ok);roundtrip(w);
 const s=w.settlement.world;s.nextThreat=1;
 s.threats.push({id:0,kind:'brigands',from:0,strength:80,arrives:4,prepared:'muster',target:'town',site:0,sally:0});
 const before=sim.stateHash(w);assert.ok(!sim.command(w,order('line')).ok);assert.equal(before,sim.stateHash(w));
 const b=cityPicture(w,w.content.buildings).band;
 assert.equal(b.formation,'reserve');const frame=battleScene({...b,days:1},.9);
 assert.ok(frame.units.some(u=>u.side==='town'&&u.retreat));assert.equal(sim.stateHash(w),before);
 const copy=sim.loadWorld(sim.saveWorld(w));sim.advance(w,4);for(let i=0;i<4;i++)sim.advance(copy);
 assert.equal(sim.stateHash(w),sim.stateHash(copy));assert.ok(w.civic.watch.morale<60);
 const after=w.civic.watch.morale;assert.equal(w.civic.watch.last,'retreat');
 sim.advance(w,2);assert.equal(w.civic.watch.morale,after);sim.saveWorld(w);
});
test('a standing withdrawal can spare a sortie but cedes the encounter',()=>{
 const w=town('colony');assert.ok(sim.command(w,order('withdraw')).ok);
 const s=w.settlement.world;s.nextThreat=1;s.threats.push({id:0,kind:'brigands',from:0,strength:10,arrives:2,prepared:'muster',target:'town',site:0,sally:12});
 const b=cityPicture(w,w.content.buildings).band;assert.ok(b.defenders>0);assert.ok(battleScene(b,.25).units.some(u=>u.side==='town'&&u.retreat));
 const pop=w.cohorts[0].count;sim.advance(w,2);assert.equal(s.repelled,0);assert.equal(w.cohorts[0].count,pop);
 assert.equal(w.civic.watch.last,'withdraw');assert.ok(!sim.command(w,order('bad')).ok);
});
import {goalsPanel,goalsCard} from '../src/lessons-ui.js';
import {hearingPanel} from '../src/civic-ui.js';
import {societyPanel} from '../src/society-ui.js';
import {defenceWatch} from '../src/settlement-world-ui.js';
test('new registers surface active cases, commission marks and standing orders',()=>{
 const w=town();sim.advance(w,20);
 const office=societyPanel(w,{strict:false});assert.match(office,/Command review/);assert.doesNotMatch(office,/Race for two seats|the town votes|Adopt platform/);
 const progress={campaigns:{}};assert.match(goalsCard(w,{},progress),/The winter anchorage <b>30 d/);
 assert.match(hearingPanel(w),/data-hearing="1"/);assert.match(goalsCard(w,{},progress),/data-panel="council"/);
 // A case is heard at the council. The Goals page does not print it a second time.
 assert.doesNotMatch(goalsPanel(w,{},progress),/data-hearing|case-order/);assert.match(defenceWatch(w),/data-formation="reserve"/);
});
import {governancePanel} from '../src/republican-governance-ui.js';
test('Tarraco service register separates the local commission from Rome’s ballot',()=>{
 const w=town();const html=governancePanel(w);
 assert.ok(!html.includes('game’s own vote'));assert.ok(html.includes('command review'));
 assert.ok(html.includes('Comitia at Rome'));
});
test('recalled administration can be saved before recovery and has no contradictory local authority',()=>{
 const w=town();const end=w.society.offices[0].nextElection;
 while(w.day<end){w.stats.grainLedger.aid+=w.grain;w.stats.grainExported+=w.grain;w.grain=0;w.treasury=0;sim.advance(w);}
 assert.equal(w.authority.spend,false);assert.equal(w.society.elections.length,0);sim.loadWorld(sim.saveWorld(w));
});
import {pledgeOrder,pledgePanel} from '../src/mandates.js';
test('Tarraco promises keep electoral platforms out of the appointed commission',()=>{
 const w=town();assert.ok(sim.command(w,{type:'promise',choice:1}).ok);
 assert.equal(pledgeOrder(w,1),null);assert.ok(!pledgePanel(w,1800).includes('data-back-pledge'));
});
test('a hearing sharing public grain changes actual cohort inventory and goodwill and replays immediately',()=>{
 const w=town('colony');sim.advance(w,20);
 const total=()=>w.cohorts.reduce((n,c)=>n+c.inventory,0);
 const stock=w.grain,food=total(),support=w.factions.map(f=>f.support);
 assert.ok(sim.command(w,answer(1,2)).ok);
 assert.equal(w.grain,stock-160);assert.equal(total(),food+160);
 assert.equal(w.factions[0].support,support[0]+6);assert.equal(w.factions[1].support,support[1]-3);roundtrip(w);
});
import {exportWorld,loadWorldPackage} from '../src/portable.js';
test('authored worlds retain the promise, hearing and watch at their baseline without replaying them twice',()=>{
 const w=town();for(const c of [order('reserve'),{type:'promise',choice:1}])assert.ok(sim.command(w,c).ok);
 sim.advance(w,20);assert.ok(sim.command(w,answer(1,2)).ok);
 const next=loadWorldPackage(exportWorld(w));assert.deepEqual(next.journal,[]);assert.deepEqual(next.civic,w.civic);assert.deepEqual(next.promise,w.promise);
 assert.ok(!sim.command(next,answer(1,1)).ok);sim.advance(next,60);assert.ok(sim.command(next,answer(2,1)).ok);roundtrip(next);
 const copy=loadWorldPackage(exportWorld(next));assert.deepEqual(copy.civic.answers,[2,1]);roundtrip(copy);
 const bad=structuredClone(copy);bad.origin.state.civic.answers[0]=4;assert.throws(()=>sim.saveWorld(bad));
 const erased=structuredClone(w);erased.journal=[];assert.throws(()=>sim.saveWorld(erased));
});
