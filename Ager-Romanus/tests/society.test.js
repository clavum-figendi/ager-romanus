import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld} from '../src/sim.js';
import * as society from '../src/society.js';

const fresh=(seed=240,scenario={})=>{const w=createWorld(seed); w.society=society.createSociety(w,scenario);return w;};
const day=(w,n,ctx={})=>{w.day=n;society.advanceSociety(w,ctx);};
const act=(w,type,fields={})=>society.executeSocietyCommand(w,{type:'society.'+type,...fields});

test('persistent distinct actors and data-defined offices enforce real capabilities and annual succession',()=>{
 const w=fresh();
 assert.ok(w.society.actors.length>=6);
 assert.equal(new Set(w.society.actors.map(a=>a.name)).size,w.society.actors.length);
 assert.ok(w.society.actors.some(a=>a.kind==='priest'));
 assert.equal(w.authority.tax,true);
 const rival=w.society.actors.find(a=>a.id==='fabia');
 rival.legitimacy=100;
 rival.patronage={people:100,landowners:100,priests:100};
 const player=w.society.actors.find(a=>a.id===w.society.player);
 player.legitimacy=0;
 for(const f of w.factions) f.support=0;
 day(w,360);
 const office=w.society.offices.find(o=>o.id===w.society.primaryOffice);
 assert.notEqual(office.holder,w.society.player);
 assert.equal(w.authority.tax,false);
 assert.equal(society.validateSocietyCommand(w,{type:'society.charity',source:'public',group:w.society.groups[0].id,quantity:1}).code,'AUTHORITY');
 assert.ok(w.society.memories.some(m=>m.kind==='election'));
 assert.equal(society.validateSociety(w),true);
});

test('custom office capabilities and term days are authoritative, never a universal score',()=>{
 const w=createWorld(11);
 w.content={offices:{steward:{id:'steward',name:'Sanctuary steward',capabilities:['ritual','spend'],termDays:45}}};
 w.society=society.createSociety(w,{office:'steward'});
 assert.equal(w.authority.ritual,true);
 assert.equal(w.authority.tax,false);
 assert.equal(w.society.offices[0].nextElection,45);
 const before=w.society.actors.map(a=>a.appeal.people);
 assert.equal(act(w,'platform',{candidate:w.society.player,policy:'tenants'}).ok,true);
 assert.notDeepEqual(w.society.actors.map(a=>a.appeal.people),before);
 const a=w.society.actors.find(a=>a.id===w.society.player);
 assert.ok(a.appeal.people>a.appeal.landowners);
 day(w,45);
 assert.equal(w.society.offices[0].nextElection,90);
});

const totals=w=>Object.fromEntries(['count','wealth','debt','inventory'].map(k=>[k,w.society.groups.reduce((n,g)=>n+g[k],0)]));

test('split and merge preserve every person, coin, debt and inventory without duplicating goods',()=>{
 const w=fresh(),before=totals(w),g=w.society.groups[1];
 const f=g.food,h=g.health;
 assert.equal(act(w,'split',{group:g.id,count:40,name:'Sanctuary tenants'}).ok,true);
 const child=w.society.groups.at(-1);
 assert.equal(child.count,40);assert.equal(child.food,f);assert.equal(child.health,h);
 assert.deepEqual(totals(w),before);
 assert.equal(act(w,'merge',{from:child.id,into:g.id}).ok,true);
 assert.deepEqual(totals(w),before);
 assert.equal(w.society.groups.length,4);
 assert.equal(society.validateSociety(w),true);
});

test('core monthly changes reconcile by weighted stock allocation and distinct debt outcomes persist',()=>{
 const w=fresh();
 act(w,'split',{group:'g1',count:50,name:'Secure tenants'});
 const a=w.society.groups.find(g=>g.id==='g1'),b=w.society.groups.at(-1);
 a.wealth-=100;b.wealth+=100;
 // Same root total: disaggregation is authoritative for differences within a stratum.
 w.cohorts[1].wealth+=91;w.cohorts[1].debt+=17;w.cohorts[1].inventory+=23;w.cohorts[1].count-=3;
 day(w,1);
 assert.equal(a.wealth,961);assert.equal(b.wealth,630);
 for(const k of ['count','wealth','debt','inventory'])assert.equal(w.society.groups.filter(g=>g.cohort===1).reduce((n,g)=>n+g[k],0),w.cohorts[1][k]);
 assert.equal(society.validateSociety(w),true);
});

test('negotiated private land sales and public parcel purchases transfer money and title atomically',()=>{
 const w=fresh(),e=w.estates.find(e=>e.owner===0),t=w.society.tenures.find(t=>t.estate===e.id);
 const before=totals(w),treasury=w.treasury;
 assert.equal(act(w,'landSale',{estate:e.id,buyer:'g3',offer:1}).ok,false);
 assert.equal(t.owner,'g0');
 assert.equal(act(w,'landSale',{estate:e.id,buyer:'g3',offer:500}).ok,true);
 assert.equal(t.owner,'g3');assert.equal(e.owner,3);
 assert.deepEqual(totals(w),before);assert.equal(w.treasury,treasury);
 const tile=w.map.tiles.find(t=>t.owner==='private'&&!t.building&&t.terrain==='grass');
 const coin=w.treasury+w.cohorts.reduce((n,c)=>n+c.wealth,0);
 assert.equal(act(w,'purchaseLand',{tile:tile.id,offer:150}).ok,true);
 assert.equal(tile.owner,'public');
 assert.equal(w.treasury+w.cohorts.reduce((n,c)=>n+c.wealth,0),coin);
 const sacred=w.map.tiles.find(t=>t.owner==='sacred');
 const snapshot=JSON.stringify(w);
 assert.equal(act(w,'purchaseLand',{tile:sacred.id,offer:100000}).ok,false);
 assert.equal(JSON.stringify(w),snapshot);
});

test('leases charge real rents, defaults create enforceable disputes and different group outcomes',()=>{
 const w=fresh(),e=w.estates.find(e=>e.owner===3),tenant=w.society.groups.find(g=>g.id==='g1');
 const initial=totals(w);
 assert.equal(act(w,'lease',{estate:e.id,tenant:tenant.id,rent:30,days:360}).ok,true);
 day(w,30);
 assert.equal(tenant.wealth,1470);assert.equal(w.society.ledger.rent,30);
 assert.equal(totals(w).wealth,initial.wealth);
 // External root spending is reconciled without reviving the tenant's money.
 w.cohorts[1].wealth=0;
 day(w,120);
 const dispute=w.society.disputes.find(d=>d.kind==='rent'&&d.status==='open');
 assert.ok(dispute);assert.ok(tenant.debt>100);
 assert.equal(act(w,'resolveDispute',{dispute:dispute.id,choice:'mediate'}).ok,true);
 assert.equal(dispute.status,'mediated');
 assert.ok(w.society.memories.some(m=>m.kind==='institutionConflict'));
 assert.equal(society.validateSociety(w),true);
});

test('overlapping domestic civic sanctuary and association networks spend real ritual inputs on exact dates',()=>{
 const w=fresh(),reports=[];
 assert.deepEqual(w.society.religion.networks.map(n=>n.kind).sort(),['association','civic','domestic','sanctuary']);
 assert.ok(w.society.religion.networks.filter(n=>n.members.includes('g1')).length>=3);
 assert.notEqual(w.society.religion.networks.find(n=>n.kind==='civic').leader,w.society.religion.networks.find(n=>n.kind==='sanctuary').leader);
 assert.equal(act(w,'calendar',{network:'civic',enabled:true,source:'public'}).ok,true);
 const food=w.grain,money=w.treasury;
 day(w,89);assert.equal(w.grain,food);
 day(w,90,{report:(...args)=>reports.push(args)});
 assert.equal(w.grain,food-120);assert.equal(w.treasury,money-100);
 assert.equal(w.society.ledger.ritualFood,120);assert.equal(w.society.ledger.ritualMoney,100);
 assert.equal(w.stats.consumed,120);assert.equal(w.stats.grainLedger.festivals,120);
 assert.ok(w.society.religion.workUntil>90);assert.ok(w.society.religion.workLost>0);
 assert.ok(reports.some(r=>r[0]==='religion'));
 assert.ok(w.society.relations.some(r=>r.ritual>40));
 assert.ok(!JSON.stringify(w.society).includes('divineFavor'));
 assert.equal(society.validateSociety(w),true);
});

test('public and private charity transfer existing grain exactly once; visitors exchange finite goods and work',()=>{
 const w=fresh(),physical=()=>w.grain+w.estates.reduce((n,e)=>n+e.grain,0)+w.cohorts.reduce((n,c)=>n+c.inventory,0)+w.neighbors.reduce((n,c)=>n+c.grain,0);
 const start=physical();
 assert.equal(act(w,'charity',{source:'public',group:'g0',quantity:70}).ok,true);
 assert.equal(w.cohorts[0].inventory,70);assert.equal(w.society.ledger.charity,70);assert.equal(physical(),start);
 assert.equal(act(w,'charity',{source:'owned',group:'g1',quantity:30}).ok,true);
 assert.equal(physical(),start);assert.equal(w.cohorts[1].inventory,30);
 assert.equal(act(w,'ritual',{network:'sanctuary',source:'owned'}).ok,true);
 assert.equal(physical(),start-w.society.ledger.ritualFood);
 assert.ok(w.society.religion.visitors.length>0);
 assert.ok(w.society.ledger.visitorGrain>0);assert.ok(w.society.ledger.visitorMoney>0);
 assert.ok(w.society.dailyLaborDelta!==0);
 assert.equal(society.validateSociety(w),true);
});

test('merchant and scout enquiries arrive with latency, age confidence and sources without leaking hidden truth',()=>{
 const w=fresh(),n=w.neighbors[0],view=society.readSociety(w,{strict:true});
 assert.ok(view.observations.some(o=>o.neighbor===n.id&&o.source==='hearsay'));
 assert.equal(view.neighbors,undefined);assert.equal(view.trueState,undefined);
 const before=w.cohorts[3].wealth;
 assert.equal(act(w,'enquire',{neighbor:n.id,source:'scout',subject:'grain'}).ok,true);
 assert.ok(w.cohorts[3].wealth<before);
 const pending=w.society.enquiries.at(-1),due=pending.due;
 assert.ok(due>w.day);assert.equal(pending.value,undefined);
 day(w,due-1);assert.equal(w.society.observations.some(o=>o.subject==='grain'),false);
 n.grain=12345;day(w,due);
 const observed=society.readSociety(w,{strict:true}).observations.find(o=>o.subject==='grain');
 assert.equal(observed.source,'scout');assert.equal(observed.age,0);assert.ok(observed.confidence>=80);assert.ok(observed.estimate>0);assert.equal(observed.trueValue,undefined);
 n.grain=987654;day(w,due+45);
 const old=society.readSociety(w,{strict:true}).observations.find(o=>o.subject==='grain');
 assert.equal(old.estimate,observed.estimate);assert.equal(old.age,45);assert.ok(old.confidence<observed.confidence);
 const serialized=JSON.stringify(society.readSociety(w,{strict:true}));assert.ok(!serialized.includes('987654'));
 const copy=society.readSociety(w);copy.groups[0].wealth=0;assert.notEqual(w.society.groups[0].wealth,0);
});

test('regional policy preserves multidimensional conflicting interests and durable memories',()=>{
 const w=fresh(),r=w.society.relations[0],n=w.neighbors[0],coin=w.treasury+n.wealth;
 assert.equal(act(w,'negotiate',{neighbor:0,policy:'commerce',amount:100}).ok,true);
 assert.equal(w.treasury+n.wealth,coin);assert.ok(r.commerce>50);assert.ok(r.boundary<50);
 assert.equal(act(w,'negotiate',{neighbor:0,policy:'sanctuary',amount:60}).ok,true);
 assert.ok(r.ritual>40);assert.equal(r.memories.length,2);
 day(w,180);assert.equal(r.memories.length,2);
 assert.ok(w.society.religion.observables.length>0);
 assert.deepEqual(w.society.religion.observables[0].interpretations,['ordinary occurrence','possible prodigy requiring discussion']);
 assert.equal(society.validateSociety(w),true);
});

test('patronage spends private money, shapes different faction ballots and leaves persistent actor memories',()=>{
 const w=fresh(),a=w.society.actors.find(a=>a.id==='aelia'),coins=totals(w).wealth,before=a.patronage.people;
 assert.equal(act(w,'patronage',{candidate:'aelia',faction:'people',amount:80}).ok,true);
 assert.equal(totals(w).wealth,coins);assert.ok(a.patronage.people>before);
 assert.ok(a.memories.length>0);
 const without=fresh(),rival=without.society.actors.find(a=>a.id==='fabia');
 // Eligibility is not bought by a single popularity value.
 rival.eligible=false;rival.legitimacy=100;rival.patronage={people:100,landowners:100,priests:100};
 day(without,360);assert.notEqual(without.society.elections[0].winner,'fabia');
});

test('credit advances existing wealth, interest is a debt claim, and foreclosure concentrates existing land only after adjudication',()=>{
 const w=fresh(),debtor=w.society.groups.find(g=>g.id==='g0'),lender=w.society.groups.find(g=>g.id==='g3'),coins=totals(w).wealth,e=w.estates.find(e=>e.owner===0);
 assert.equal(act(w,'credit',{lender:lender.id,borrower:debtor.id,amount:200,interest:5,estate:e.id}).ok,true);
 assert.equal(totals(w).wealth,coins);assert.equal(debtor.wealth,800);assert.equal(debtor.debt,200);
 w.cohorts[0].wealth=0;day(w,90);
 const loan=w.society.loans.at(-1),dispute=w.society.disputes.find(d=>d.kind==='debt'&&d.status==='open');
 assert.ok(loan.principal>200);assert.ok(dispute);
 const stock=w.estates.reduce((n,e)=>n+e.grain,0),people=w.population,claimBefore=loan.principal;
 assert.equal(act(w,'resolveDispute',{dispute:dispute.id,choice:'foreclose'}).ok,true);
 assert.equal(w.society.tenures.find(t=>t.estate===e.id).owner,lender.id);assert.equal(e.owner,lender.cohort);
 assert.ok(w.society.groups.find(g=>g.id==='g0').debt<claimBefore);
 assert.equal(w.estates.reduce((n,e)=>n+e.grain,0),stock);assert.equal(w.population,people);
 assert.equal(society.validateSociety(w),true);
});

export {fresh,day,act};
