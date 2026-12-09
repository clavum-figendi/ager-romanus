import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,command,validateWorld,saveWorld,loadWorld,exportReplay,playReplay,stateHash} from '../src/sim.js';
import {frontierContent} from '../src/frontier-cities.js';
import {DEFAULT_CONTENT} from '../src/content.js';
import {provincialContent} from '../src/provincial-scenario.js';
import {exportWorld,loadWorldPackage} from '../src/portable.js';
import {officeEligible} from '../src/society.js';
import {societyPanel,commandFromFields} from '../src/society-ui.js';
import {governancePanel} from '../src/republican-governance-ui.js';
import {constructionAllocation} from '../src/construction-labor.js';
import {GOVERNANCE_REVISION,RECORDED_CONSULS,plannedDilectus} from '../src/republican-governance.js';
const options={contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:GOVERNANCE_REVISION};
const fresh=(extra={})=>createWorld(240,{...options,...extra});
const act=(w,c)=>assert.deepEqual(command(w,c),{ok:true});
const persistent=w=>{assert.equal(validateWorld(w),true);assert.equal(stateHash(loadWorld(saveWorld(w))),stateHash(w));assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));};
const pending=()=>{const w=fresh();act(w,{type:'society.platform',candidate:'aelia',policy:'owners'});advance(w,540);assert.equal(w.authority.levy,true);return w;};

test('absence preserves released contracts state hashes, save and replay',()=>{
 const w=createWorld(240,{contractRevision:'contracts-v1'});assert.equal(stateHash(w),'e29a0ec7f1de0af5');advance(w,90);assert.equal(stateHash(w),'336ffcfec3628680');persistent(w);
 assert.equal(Object.hasOwn(w,'governance'),false);assert.equal(governancePanel(w),'');assert.equal(command(w,{type:'governance.readiness'}).code,'REVISION');
 assert.throws(()=>createWorld(1,{governanceRevision:GOVERNANCE_REVISION}));assert.throws(()=>fresh({governanceRevision:'future'}));
});

test('readiness reserves shared labour, spends finite stores once, ends and persists',()=>{
 const w=fresh(),before={grain:w.grain,treasury:w.treasury,labor:w.labor,inventory:w.cohorts.reduce((n,c)=>n+c.inventory,0)},allocation=constructionAllocation(w).remaining;
 const ui=commandFromFields('readiness',{});assert.deepEqual(ui,{type:'governance.readiness'});act(w,ui);
 assert.equal(w.grain,before.grain-24);assert.equal(w.treasury,before.treasury-40);assert.equal(w.labor,before.labor-6);assert.equal(constructionAllocation(w).remaining,allocation-6);
 assert.equal(w.cohorts.reduce((n,c)=>n+c.inventory,0),before.inventory+24);persistent(w);
 const hash=stateHash(w);assert.equal(command(w,ui).code,'READINESS');assert.equal(stateHash(w),hash);
 advance(w,29);assert.equal(w.governance.readinessUntil,30);persistent(w);advance(w,1);assert.equal(w.governance.readinessUntil>w.day,false);persistent(w);
});

test('dilectus dispatch tracks origin workers, finite contribution, service consumption and eventual return',()=>{
 const w=pending(),exempt=loadWorld(saveWorld(w)),before={grain:w.grain,labor:w.labor,exported:w.stats.grainExported};
 act(w,{type:'levy',accept:true});act(exempt,{type:'levy',accept:false});
 const c=w.governance.cohorts.at(-1);assert.equal(c.status,'away');assert.equal(c.members.reduce((n,m)=>n+m.count,0),c.count);assert.equal(w.activeLevy,c.count);
 assert.equal(w.grain,before.grain-200);assert.equal(w.stats.grainExported,before.exported+200);assert.equal(w.labor,before.labor-c.count);assert.ok(exempt.labor>w.labor);
 assert.ok(c.members.every(m=>w.society.groups.find(g=>g.id===m.group).legalCondition==='freeborn'));
 persistent(w);persistent(exempt);
 assert.equal(command(w,{type:'society.split',group:c.members[0].group,count:1,name:'Separate'}).code,'SERVICE');
 advance(w,90);assert.equal(c.remaining,100);persistent(w);
 const loaded=loadWorld(saveWorld(w));advance(loaded,90);advance(w,90);assert.equal(c.status,'returned');assert.equal(c.remaining,0);assert.equal(c.returned,c.returns);assert.equal(w.activeLevy,0);assert.equal(stateHash(loaded),stateHash(w));persistent(w);
});

test('Latin colonial civic eligibility and local contests remain separate from Rome and provincial jurisdiction',()=>{
 const content=frontierContent(DEFAULT_CONTENT);
 for(const scenario of ['cosa-218','fregellae-209']){
  const w=fresh({content,scenario});assert.equal(w.governance.institution,'latin-colony');assert.equal(w.society.groups.find(g=>g.id==='g1').citizenship,'latin');
  assert.equal(officeEligible(w,w.society.actors.find(a=>a.id==='junius')),true);assert.equal(officeEligible(w,w.society.actors.find(a=>a.id==='valeria')),false);
  assert.equal(w.society.offices.length,1);assert.equal(w.society.offices[0].id,scenario==='cosa-218'?'cosa-magistracy':'fregellae-magistracy');advance(w,360);assert.equal(w.society.elections.length,1);assert.ok(w.society.elections[0].ballots.length>1);persistent(w);
 }
 const w=fresh({content:provincialContent(),scenario:'sicily-agyrium'});advance(w,900);assert.equal(w.governance.institution,'provincial-city');assert.equal(w.activeLevy,0);assert.equal(w.authority.levy,false);assert.equal(w.authority.tax,false);assert.equal(w.decisions.some(d=>d.kind==='levy'),false);assert.equal(command(w,{type:'levy',accept:true}).ok,false);persistent(w);
});

test('local campaigning causally changes office authority and alternate-entry recruitment is checked',()=>{
 const winning=fresh(),losing=fresh();act(winning,{type:'society.platform',candidate:'aelia',policy:'owners'});act(losing,{type:'society.platform',candidate:'aelia',policy:'tenants'});advance(winning,540);advance(losing,540);
 assert.equal(winning.authority.levy,true);assert.equal(losing.authority.levy,false);const before=stateHash(losing),petition=losing.decisions.find(d=>d.kind==='levy');
 assert.equal(command(losing,{type:'governance.readiness'}).code,'AUTHORITY');assert.equal(command(losing,{type:'levy',accept:true}).ok,false);assert.equal(command(losing,{type:'decide',id:petition.id,choice:'accept'}).code,'AUTHORITY');assert.equal(stateHash(losing),before);
 act(winning,{type:'decide',id:winning.decisions.find(d=>d.kind==='levy').id,choice:'accept'});assert.ok(winning.activeLevy>0);persistent(winning);persistent(losing);
});

test('recorded consul names differ explicitly from grounded play and annual news has strategic effects',()=>{
 const content=frontierContent(DEFAULT_CONTENT),historical=fresh({content,scenario:'cosa-218',historyMode:'chronology'}),grounded=fresh({content,scenario:'cosa-218'});
 advance(historical,15);advance(grounded,15);assert.deepEqual(historical.governance.rome[0].names,RECORDED_CONSULS[218]);assert.equal(historical.governance.rome[0].kind,'recorded-result');assert.equal(grounded.governance.rome[0].kind,'recorded-result');assert.deepEqual(grounded.governance.rome[0].names,historical.governance.rome[0].names);assert.equal(historical.governance.romeDemandBp,historical.governance.rome[0].demandBp);
 advance(historical,720);assert.deepEqual(historical.governance.rome.at(-1).names,RECORDED_CONSULS[216]);persistent(historical);persistent(grounded);
 const daily=fresh(),batch=fresh();for(let i=0;i<95;i++)advance(daily,1);advance(batch,95);assert.equal(stateHash(daily),stateHash(batch));persistent(batch);
});

test('authored origins persist administration without rewriting old options',()=>{
 const w=fresh();act(w,{type:'governance.readiness'});advance(w,15);const authored=loadWorldPackage(exportWorld(w,'Civic administration fixture'));persistent(authored);advance(authored,40);persistent(authored);
});

test('rehashed malformed service records and mode-forged consular names are rejected',()=>{
 const w=pending();act(w,{type:'levy',accept:true});
 for(const mutate of [v=>v.governance.cohorts[0].members[0].count++,v=>v.governance.cohorts[0].members[0].group='missing',v=>v.governance.cohorts[0].remaining++,v=>v.governance.cohorts[0].extra=true,v=>v.governance.cohorts[0].returns++,v=>v.governance.rome[0].kind='grounded-play']){
  const v=structuredClone(w);mutate(v);assert.throws(()=>validateWorld(v));assert.throws(()=>loadWorld(JSON.stringify({format:'ager-romanus-save',version:v.version,checksum:stateHash(v),state:v})));
 }
 const recorded=fresh({content:frontierContent(DEFAULT_CONTENT),scenario:'cosa-218',historyMode:'chronology'});advance(recorded,15);recorded.governance.rome[0].names[0]='Fictional claimant';assert.throws(()=>validateWorld(recorded));
});

test('dedicated register uses escaped read-only observations and existing validated form boundary',()=>{
 const w=fresh(),before=stateHash(w),html=societyPanel(w);assert.equal(stateHash(w),before);
 for(const text of ['Service, the watch and the vote at Rome','data-society-command="readiness"','Consular elections at Rome','Polybius','second century BCE','balancing assumptions'])assert.ok(html.includes(text),text);
 const v=structuredClone(w);v.society.groups[0].name='<img src=x onerror=bad()>';assert.ok(!governancePanel(v).includes('<img'));assert.throws(()=>commandFromFields('readiness',{extra:'bad'}));
});

test('Fregellae chronology administers the attested supporting colony’s obligation without fixing the player response',()=>{
 const content=frontierContent(DEFAULT_CONTENT),w=fresh({content,scenario:'fregellae-209',historyMode:'chronology'}),grounded=fresh({content,scenario:'fregellae-209'});
 advance(w,90);advance(grounded,90);const d=w.decisions.find(d=>d.kind==='levy');assert.ok(d);assert.match(d.text,/eighteen Latin colonies continuing support/);assert.match(d.text,/Marcus Sextilius/);assert.equal(grounded.decisions.some(d=>d.kind==='levy'),false);
 assert.equal(w.governance.rome[0].kind,'recorded-result');assert.deepEqual(w.governance.rome[0].names,RECORDED_CONSULS[209]);const exempt=loadWorld(saveWorld(w));
 act(w,{type:'decide',id:d.id,choice:'accept'});act(exempt,{type:'decide',id:d.id,choice:'refuse'});assert.ok(w.activeLevy>0);assert.equal(exempt.activeLevy,0);persistent(w);persistent(exempt);
 advance(w,180);assert.equal(w.governance.cohorts[0].status,'returned');persistent(w);
});

test('consular administration affects the actual accepted contingent while scarcity keeps commands atomic',()=>{
 const w=pending(),normal=plannedDilectus({...w,governance:{...w.governance,romeDemandBp:10000}}),actual=plannedDilectus(w);assert.equal(w.governance.romeDemandBp,12000);assert.ok(actual>normal);
 const poor=loadWorld(saveWorld(w));act(poor,{type:'release',quantity:poor.grain});const hash=stateHash(poor);assert.equal(command(poor,{type:'levy',accept:true}).code,'GRAIN');assert.equal(stateHash(poor),hash);assert.equal(command(poor,{type:'governance.readiness'}).code,'RESOURCES');assert.equal(stateHash(poor),hash);persistent(poor);
 act(w,{type:'levy',accept:true});assert.equal(w.activeLevy,actual);persistent(w);
});

test('pre-existing emergency service is registered once and returns without inventing departure provisions',()=>{
 const w=fresh({scenario:'wartime-218'});assert.equal(w.activeLevy,48);assert.equal(w.governance.cohorts[0].provisions,0);persistent(w);advance(w,180);assert.equal(w.activeLevy,0);assert.equal(w.governance.cohorts[0].status,'returned');persistent(w);
});

test('three Living years preserve each civic jurisdiction through daily service, save and replay',()=>{
 const content=frontierContent(provincialContent());
 for(const scenario of ['colony','cosa-218','fregellae-209','sicily-agyrium','wartime-218']){
  const w=fresh({content,scenario,rules:'living',historyMode:'chronology'});
  for(let i=0;i<1080;i++){
   if(w.levyDue>w.day&&w.authority.levy&&w.grain>=200&&!w.activeLevy)act(w,{type:'levy',accept:true});
   advance(w,1);if(w.day%90===0)assert.equal(validateWorld(w),true);
  }
  persistent(w);if(scenario==='sicily-agyrium')assert.equal(w.governance.cohorts.length,0);
 }
});
