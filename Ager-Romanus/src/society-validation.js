import {civilYearDays} from './civil-calendar.js';
import {legalPopulations,populationRights} from './legal-population.js';
// Strict validation for the persisted JSON substate. No simulation imports.
const int=(n,min=0,max=1000000000000)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
// A vote can wait a few days past its date: the augurs may forbid the assembly for three days, and none meets on a feast.
const ELECTION_GRACE=8;
const requireState=(ok,why)=>{if(!ok)throw new Error('Invalid society: '+why);};
const text=(x,max=240)=>typeof x==='string'&&x.length>0&&x.length<=max;
const id=x=>text(x,80)&&/^[a-zA-Z0-9_.:-]+$/.test(x);
function record(o,required,optional=''){
 const req=required.split(' ').filter(Boolean),allowed=[...req,...optional.split(' ').filter(Boolean)];
 requireState(o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>allowed.includes(k))&&req.every(k=>Object.hasOwn(o,k)),'record fields '+required);
}
function list(a,max,min=0){requireState(Array.isArray(a)&&a.length>=min&&a.length<=max,'collection bound');}
function unique(a,key){requireState(new Set(a.map(x=>x[key])).size===a.length,'duplicate '+key);}
function jsonTree(root){
 let count=0;const seen=new Set();
 function walk(x,depth){
  requireState(++count<=100000&&depth<=14,'JSON size/depth');
  if(x===null||typeof x==='boolean'||typeof x==='string'){if(typeof x==='string')requireState(x.length<=2000,'string bound');return;}
  if(typeof x==='number'){requireState(Number.isSafeInteger(x),'integer JSON');return;}
  requireState(typeof x==='object'&&!seen.has(x),'plain acyclic JSON');seen.add(x);
  requireState(Object.getOwnPropertySymbols(x).length===0,'symbol keys');
  requireState(Array.isArray(x)?Object.getPrototypeOf(x)===Array.prototype:[Object.prototype,null].includes(Object.getPrototypeOf(x)),'prototype');
  const ds=Object.getOwnPropertyDescriptors(x);
  if(Array.isArray(x))requireState(Object.keys(x).length===x.length,'dense array');
  for(const [k,d] of Object.entries(ds)){
   requireState(!['__proto__','prototype','constructor'].includes(k)&&!d.get&&!d.set,'unsafe key/accessor');
   if(Array.isArray(x)&&k==='length')continue;requireState(d.enumerable,'non-JSON property');walk(d.value,depth+1);
  }
  seen.delete(x);
 }
 walk(root,0);
}
export function validateSocietyState(w,defs){
 const s=w.society;jsonTree(s);
 record(s,'version player primaryOffice lastDay nextGroup nextMemory actors groups offices aggregate memories elections tenures disputes nextDispute observations enquiries nextEnquiry relations religion ledger dailyLaborDelta nextObservation loans nextLoan');
 requireState(s.version===1&&int(s.lastDay,0,w.day)&&int(s.dailyLaborDelta,-10000,10000),'version/clock/labor');
 for(const key of ['nextGroup','nextMemory','nextDispute','nextEnquiry','nextObservation','nextLoan'])requireState(int(s[key],0,1000000000),'sequence');
 list(s.groups,128,4);list(s.actors,128,1);list(s.offices,32,1);list(s.aggregate,4,4);list(s.memories,160);list(s.elections,40);list(s.tenures,w.estates.length,w.estates.length);list(s.disputes,256);list(s.observations,128);list(s.enquiries,32);list(s.relations,w.neighbors.length,w.neighbors.length);list(s.loans,128);
 for(const a of [s.groups,s.actors,s.offices,s.memories,s.disputes,s.observations,s.enquiries,s.loans])unique(a,'id');
 unique(s.tenures,'estate');unique(s.relations,'neighbor');unique(s.aggregate,'id');
 const group=id=>s.groups.find(g=>g.id===id),actor=id=>s.actors.find(a=>a.id===id),estate=id=>w.estates.find(e=>e.id===id),neighbor=id=>w.neighbors.find(n=>n.id===id),office=id=>s.offices.find(o=>o.id===id);
 for(const g of s.groups){
  record(g,'id cohort name count wealth debt inventory food health tenure networks patron',w.options.contractRevision==='contracts-v1'?'legalStatus hungryMonths lastMarket'+(legalPopulations(w)?' legalCondition citizenship controller':''):'');
  if(legalPopulations(w)){requireState(g.legalStatus===undefined,'legacy legal label in new register');requireState(['freeborn','freed','enslaved'].includes(g.legalCondition)&&['roman','latin','local','peregrine','none'].includes(g.citizenship),'condition/citizenship');requireState(g.legalCondition==='enslaved'?g.citizenship==='none'&&group(g.controller)&&group(g.controller).legalCondition!=='enslaved'&&g.debt===0:g.controller===null&&g.citizenship!=='none','dependent account');}
  if(g.legalStatus!==undefined)requireState(['citizen','resident','freed'].includes(g.legalStatus),'legal status');
  if(g.hungryMonths!==undefined)requireState(int(g.hungryMonths),'hunger duration');
  if(g.lastMarket!==undefined){record(g.lastMarket,'day need purchased consumed borrowed access');for(const v of Object.values(g.lastMarket))requireState(int(v),'food market ledger');requireState(g.lastMarket.day<=w.day&&g.lastMarket.access===(g.lastMarket.need?Math.floor(g.lastMarket.consumed*100/g.lastMarket.need):100)&&g.lastMarket.consumed<=g.lastMarket.need&&g.lastMarket.purchased<=g.lastMarket.consumed,'food market bounds');}
  requireState(id(g.id)&&text(g.name,120)&&w.cohorts.some(c=>c.id===g.cohort)&&int(g.count,0,1000000),'group identity/count');
  for(const key of ['wealth','debt','inventory'])requireState(int(g[key]),'group stock');
  requireState(int(g.food,0,100)&&int(g.health,0,100)&&['landless','tenant','owner'].includes(g.tenure),'group indices/tenure');
  list(g.networks,4);requireState(new Set(g.networks).size===g.networks.length&&(g.patron===null||actor(g.patron)),'group network/patron');
 }
 for(const a of s.actors){
  record(a,'id name kind cohort legitimacy appeal group patronage memories eligible platform');
  requireState(a.platform===null||['tenants','owners','civic'].includes(a.platform),'actor platform');
  requireState(id(a.id)&&text(a.name,120)&&['candidate','elite','priest','sanctuary'].includes(a.kind)&&group(a.group)?.cohort===a.cohort&&typeof a.eligible==='boolean'&&int(a.legitimacy,0,100),'actor identity');
  record(a.appeal,'people landowners priests');record(a.patronage,'people landowners priests');
  for(const v of [...Object.values(a.appeal),...Object.values(a.patronage)])requireState(int(v,0,100),'actor political dimensions');
  list(a.memories,32);for(const n of a.memories)requireState(int(n,0,s.nextMemory-1),'actor memory reference');
 }
 requireState(actor(s.player)&&office(s.primaryOffice)&&s.offices.length===defs.length,'player/office reference');
 for(const o of s.offices){
  record(o,'id name capabilities termDays holder termStart nextElection');
  const d=defs.find(d=>d.id===o.id);
  if(legalPopulations(w))requireState(actor(o.holder)&&populationRights(w,group(actor(o.holder).group)).office,'office holder legal eligibility');
  requireState(d&&o.name===d.name&&o.termDays===d.termDays&&JSON.stringify(o.capabilities)===JSON.stringify(d.capabilities),'office definition mismatch');
  requireState(new Set(o.capabilities).size===o.capabilities.length&&actor(o.holder)&&int(o.termStart,0,w.day)&&int(o.nextElection,o.termStart+1)&&o.nextElection===o.termStart+(o.termDays===360&&w.settlement?.realm?civilYearDays(o.termStart,w.startYearBCE):o.termDays)&&o.nextElection>s.lastDay-ELECTION_GRACE,'office term/holder');
 }
 for(const c of w.cohorts){
  const snapshot=s.aggregate.find(a=>a.id===c.id),gs=s.groups.filter(g=>g.cohort===c.id);record(snapshot,'id count wealth debt inventory food health');
  requireState(gs.length>0,'empty stratum');
  for(const key of ['count','wealth','debt','inventory']){
   requireState(int(snapshot[key])&&gs.reduce((n,g)=>n+g[key],0)===snapshot[key],'group/snapshot totals '+key);
   requireState(int(c[key]),'root aggregate '+key);
  }
  for(const key of ['food','health'])requireState(int(snapshot[key],0,100)&&int(c[key],0,100),'aggregate index');
 }
 for(const m of s.memories){record(m,'id day kind text parties');requireState(int(m.id,0,s.nextMemory-1)&&int(m.day,0,w.day)&&id(m.kind)&&text(m.text,1000),'memory');list(m.parties,8);requireState(m.parties.every(x=>text(x,80)),'memory parties');}
 for(const e of s.elections){
  record(e,'day office winner ballots');requireState(int(e.day,1,w.day)&&office(e.office)&&actor(e.winner),'election');list(e.ballots,128,1);unique(e.ballots,'actor');
  for(const b of e.ballots){record(b,'actor votes factions');record(b.factions,'people landowners priests');requireState(actor(b.actor)&&int(b.votes,0,10000)&&Object.values(b.factions).every(n=>int(n,0,10000)),'ballot');}
 }
 for(const t of s.tenures){
  record(t,'estate owner tenant rent arrears expires nextRent');
  requireState(estate(t.estate)&&group(t.owner)&&estate(t.estate).owner===group(t.owner).cohort&&(t.tenant===null||group(t.tenant)&&t.tenant!==t.owner),'title ownership');
  requireState(int(t.rent,0,10000)&&int(t.arrears)&&int(t.expires)&&int(t.nextRent),'lease terms');
 }
 for(const l of s.loans){record(l,'id lender borrower estate principal interest nextDue missed status');requireState(id(l.id)&&group(l.lender)&&group(l.borrower)&&l.lender!==l.borrower&&estate(l.estate)&&int(l.principal)&&int(l.interest,0,10)&&int(l.nextDue)&&int(l.missed)&&['active','paid','unsecured'].includes(l.status),'loan');if(l.status==='active')requireState(s.tenures.find(t=>t.estate===l.estate).owner===l.borrower,'collateral title');}
 for(const d of s.disputes){record(d,'id kind estate claimant respondent amount status day','loan');requireState(id(d.id)&&['rent','debt'].includes(d.kind)&&estate(d.estate)&&group(d.claimant)&&group(d.respondent)&&d.claimant!==d.respondent&&int(d.amount)&&int(d.day,0,w.day)&&['open','mediated','evicted','foreclosed','settled'].includes(d.status),'dispute');if(d.kind==='debt')requireState(s.loans.some(l=>l.id===d.loan),'dispute loan reference');else requireState(d.loan===undefined,'rent cannot forge loan');}
 for(const o of s.observations){record(o,'id neighbor subject estimate source confidence observedDay receivedDay');requireState(int(o.id,0,s.nextObservation-1)&&neighbor(o.neighbor)&&['grain','price','population'].includes(o.subject)&&int(o.estimate)&&['hearsay','merchant','scout'].includes(o.source)&&int(o.confidence,0,100)&&int(o.observedDay,0,w.day)&&int(o.receivedDay,o.observedDay,w.day),'observation');}
 for(const e of s.enquiries){record(e,'id neighbor source subject sent due');requireState(int(e.id,0,s.nextEnquiry-1)&&neighbor(e.neighbor)&&['merchant','scout'].includes(e.source)&&['grain','price','population'].includes(e.subject)&&int(e.sent,0,w.day)&&int(e.due,e.sent+1)&&e.due>s.lastDay,'enquiry');}
 for(const r of s.relations){
  record(r,'neighbor trust commerce ritual boundary memories');requireState(neighbor(r.neighbor)&&['trust','commerce','ritual','boundary'].every(k=>int(r[k],0,100)),'relationship');list(r.memories,32);
  for(const m of r.memories){
   if(m.kind==='agreement'){record(m,'day kind policy amount');requireState(['commerce','sanctuary','boundary'].includes(m.policy)&&int(m.amount,20,10000),'agreement memory');}
   else {record(m,'day kind network grain');requireState(m.kind==='visit'&&int(m.grain),'visit memory');}
   requireState(int(m.day,0,w.day),'relationship memory day');
  }
 }
 record(s.ledger,'charity ritualFood ritualMoney visitorGrain visitorMoney rent purchases interest fees');for(const n of Object.values(s.ledger))requireState(int(n,0,Number.MAX_SAFE_INTEGER),'ledger');
 const r=s.religion;record(r,'networks calendar workUntil workLost lastRitual visitors observables','activeWork');
 requireState(int(r.workUntil)&&int(r.workLost)&&int(r.lastRitual,-360,w.day)&&(r.activeWork===undefined||int(r.activeWork,0,1000)),'religious work');list(r.networks,4,4);unique(r.networks,'id');list(r.calendar,4,4);unique(r.calendar,'network');list(r.visitors,128);list(r.observables,24);
 for(const n of r.networks){
  record(n,'id kind name leader members food money days work visitors');requireState(n.id===n.kind&&['domestic','civic','sanctuary','association'].includes(n.kind)&&text(n.name,120)&&actor(n.leader),'religious network');list(n.members,128);requireState(new Set(n.members).size===n.members.length&&n.members.every(id=>group(id)),'network members');
  requireState(int(n.food,1,1000)&&int(n.money,1,1000)&&int(n.days,1,7)&&int(n.work,1,100)&&int(n.visitors,0,20),'ritual costs');
 }
 for(const g of s.groups)requireState(g.networks.every(id=>r.networks.some(n=>n.id===id&&n.members.includes(g.id)))&&r.networks.filter(n=>n.members.includes(g.id)).every(n=>g.networks.includes(n.id)),'network reciprocity');
 for(const c of r.calendar){record(c,'network day enabled source lastYear');requireState(r.networks.some(n=>n.id===c.network)&&int(c.day,1,360)&&typeof c.enabled==='boolean'&&['owned','public'].includes(c.source)&&int(c.lastYear,-1,Math.floor(w.day/360)),'calendar');}
 for(const v of r.visitors){record(v,'neighbor people arrived depart labor');requireState(neighbor(v.neighbor)&&int(v.people,1,20)&&int(v.arrived,0,w.day)&&int(v.depart,v.arrived+1)&&int(v.labor,0,v.people),'visitor');}
 for(const o of r.observables){record(o,'day source description interpretations');requireState(int(o.day,0,w.day)&&text(o.source)&&text(o.description),'observable');list(o.interpretations,4,2);requireState(o.interpretations.every(x=>text(x)),'interpretations');}
 return true;
}
