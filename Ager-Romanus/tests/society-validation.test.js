import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld} from '../src/sim.js';
import {createSociety,validateSociety,validateSocietyCommand,executeSocietyCommand,advanceSociety,readSociety} from '../src/society.js';
import {canonicalHash} from '../src/kernel.js';
const fresh=()=>{const w=createWorld(91);w.society=createSociety(w);return w;};
const command=(type,fields={})=>({type:'society.'+type,...fields});

test('society state rejects malformed, unbounded and forged subrecords',()=>{
 const changes=[
  s=>s.magic=1,
  s=>s.groups[0].wealth=-1,
  s=>s.groups[0].count=1.5,
  s=>s.groups[0].cohort=99,
  s=>s.groups[1].id=s.groups[0].id,
  s=>s.groups[0].inventory=Number.MAX_SAFE_INTEGER+1,
  s=>s.groups[0].networks.push('secret'),
  s=>s.actors[0].kind='god',
  s=>s.actors[0].group='missing',
  s=>s.actors[0].appeal.people=101,
  s=>s.offices[0].capabilities.push('tax'),
  s=>s.offices[0].termDays=1,
  s=>s.tenures[0].owner='absent',
  s=>s.observations[0].source='omniscient',
  s=>s.observations[0].trueValue=123,
  s=>s.observations[0].observedDay=999,
  s=>s.religion.networks[0].leader='absent',
  s=>s.religion.calendar[0].day=361,
  s=>s.relations[0].commerce=-1,
  s=>s.memories=Array.from({length:161},()=>({})),
  s=>s.ledger.charity=-1,
  s=>s.groups[0].surprise={},
 ];
 for(const [i,mutate] of changes.entries()){
  const w=fresh();mutate(w.society);
  assert.throws(()=>validateSociety(w),undefined,'mutation '+i+' must be rejected');
 }
});

test('malicious command shapes and values are rejected without executing getters or changing state',()=>{
 const w=fresh();let touched=false;
 const getter={};Object.defineProperty(getter,'type',{get(){touched=true;return 'society.split';},enumerable:true});
 const bad=[null,[],{},Object.create({type:'society.charity'}),getter,
  command('split',{group:'g0',count:NaN,name:'x'}),command('split',{group:'g0',count:250,name:'x'}),
  command('split',{group:'g0',count:2,name:'x'.repeat(81)}),command('split',{group:'g0',count:2,name:'x',extra:0}),
  command('charity',{source:'public',group:'g0',quantity:-3}),command('charity',{source:'owned',group:'g0',quantity:Infinity}),
  command('enquire',{neighbor:0,source:'omniscient',subject:'grain'}),
  command('credit',{lender:'g3',borrower:'g0',amount:10,interest:11,estate:0}),
  JSON.parse('{"type":"society.platform","candidate":"aelia","policy":"civic","__proto__":{}}'),
 ];
 const before=canonicalHash(w);
 for(const c of bad){assert.equal(validateSocietyCommand(w,c).ok,false);assert.equal(executeSocietyCommand(w,c).ok,false);}
 assert.equal(touched,false);assert.equal(canonicalHash(w),before);
});

test('validation and UI reads are pure even between legacy monthly changes and reconciliation',()=>{
 const w=fresh();w.cohorts[0].wealth+=11;
 const before=canonicalHash(w);
 assert.equal(validateSocietyCommand(w,command('charity',{source:'public',group:'g0',quantity:10})).ok,true);
 assert.equal(readSociety(w,{strict:true}).groups[0].wealth,w.cohorts[0].wealth);
 assert.equal(canonicalHash(w),before);
 // The dedicated validator accepts a legitimate pending legacy delta, not malformed substate.
 assert.equal(validateSociety(w),true);
});

test('pledged property cannot be sold, leased or split out of creditor reach',()=>{
 const w=fresh();
 assert.equal(executeSocietyCommand(w,command('credit',{lender:'g3',borrower:'g0',amount:200,interest:3,estate:0})).ok,true);
 const before=canonicalHash(w);
 for(const c of [command('landSale',{estate:0,buyer:'g2',offer:300}),command('lease',{estate:0,tenant:'g1',rent:20,days:90}),command('split',{group:'g0',count:20,name:'Evading families'})])assert.equal(executeSocietyCommand(w,c).ok,false);
 assert.equal(canonicalHash(w),before);
});

test('repeating an unchanged platform cannot farm popularity or erase its political cost',()=>{
 const w=fresh(),c=command('platform',{candidate:'aelia',policy:'tenants'});
 assert.equal(executeSocietyCommand(w,c).ok,true);
 const before=canonicalHash(w);
 assert.equal(executeSocietyCommand(w,c).ok,false);assert.equal(canonicalHash(w),before);
 const a=w.society.actors.find(a=>a.id==='aelia'),legitimacy=a.legitimacy;
 executeSocietyCommand(w,command('platform',{candidate:'aelia',policy:'owners'}));
 assert.ok(a.legitimacy<legitimacy);assert.equal(validateSociety(w),true);
});

test('paid collateral cannot be foreclosed',()=>{
 const w=fresh();
 executeSocietyCommand(w,command('credit',{lender:'g3',borrower:'g0',amount:200,interest:0,estate:0}));
 w.cohorts[0].wealth=0;w.day=90;advanceSociety(w);
 const loan=w.society.loans[0],d=w.society.disputes.find(d=>d.kind==='debt');
 w.cohorts[0].wealth+=300;
 assert.equal(executeSocietyCommand(w,command('repay',{loan:loan.id,amount:loan.principal})).ok,true);
 const before=canonicalHash(w);
 assert.equal(executeSocietyCommand(w,command('resolveDispute',{dispute:d.id,choice:'foreclose'})).ok,false);
 assert.equal(canonicalHash(w),before);
 assert.equal(validateSociety(w),true);
});

test('merging compatible groups rebinds credit and religious membership without forgiving debt',()=>{
 const w=fresh();
 executeSocietyCommand(w,command('split',{group:'g0',count:20,name:'Client labourers'}));
 const child=w.society.groups.at(-1);
 executeSocietyCommand(w,command('credit',{lender:child.id,borrower:'g1',amount:10,interest:1,estate:1}));
 const debt=w.cohorts.reduce((n,c)=>n+c.debt,0);
 assert.equal(executeSocietyCommand(w,command('merge',{from:child.id,into:'g0'})).ok,true);
 assert.equal(w.society.loans[0].lender,'g0');
 assert.equal(w.cohorts.reduce((n,c)=>n+c.debt,0),debt);assert.equal(validateSociety(w),true);
});

test('new defaults retain bounded dispute history rather than invalidating a long campaign',()=>{
 const w=fresh();w.society.disputes=Array.from({length:256},(_,i)=>({id:'dispute-'+i,kind:'rent',estate:3,claimant:'g3',respondent:'g1',amount:10,status:'mediated',day:0}));w.society.nextDispute=256;
 assert.equal(validateSociety(w),true);
 executeSocietyCommand(w,command('lease',{estate:3,tenant:'g1',rent:30,days:360}));w.cohorts[1].wealth=0;w.day=90;advanceSociety(w);
 assert.ok(w.society.disputes.length<=256);assert.ok(w.society.disputes.some(d=>d.status==='open'));assert.equal(validateSociety(w),true);
});

test('serialized society advances deterministically with exact calendars regardless of hook batching',()=>{
 const a=fresh();
 executeSocietyCommand(a,command('calendar',{network:'civic',enabled:true,source:'public'}));
 executeSocietyCommand(a,command('enquire',{neighbor:0,source:'merchant',subject:'price'}));
 executeSocietyCommand(a,command('lease',{estate:3,tenant:'g1',rent:30,days:360}));
 const b=JSON.parse(JSON.stringify(a));
 for(let day=1;day<=720;day++){a.day=day;advanceSociety(a);validateSociety(a);}
 b.day=720;advanceSociety(b);validateSociety(b);
 assert.equal(canonicalHash(a),canonicalHash(b));
 assert.equal(a.society.elections.filter(e=>e.office===a.society.primaryOffice).length,2);
 assert.ok(a.society.memories.some(m=>m.kind==='ritual'&&m.day===90));
 assert.ok(a.society.memories.some(m=>m.kind==='election'&&m.day===360));
 const again=canonicalHash(b);advanceSociety(b);assert.equal(canonicalHash(b),again);
});
