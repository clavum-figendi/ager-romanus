import {householdCore} from './residents.js';
import {sicilian} from './founding.js';
import {districtSize} from './district.js';
import {legalPopulations,populationRights} from './legal-population.js';
import {republicanGovernance,governanceOfficeEligible,serviceGroupLocked,civicDutyLabor,comitiaLabor} from './republican-governance.js';
import {newContracts} from './contracts.js';
import {keyedRandom,clamp,roll} from './kernel.js';
import {familyName,latinName} from './onomastics.js';
import {livingLabor,syncLiving} from './living.js';
import {createReligion,advanceReligion,executeReligious,validateReligious} from './society-religion.js';
import {initialObservations,advanceInformation,executeInformation,validateInformation,readObservations} from './society-information.js';
import {validateCredit,executeCredit,advanceCredit,resolveDebt} from './society-credit.js';
import {validateSocietyState} from './society-validation.js';
import {realmLabor,recordTenant} from './realm.js';
import {civilYearDays} from './civil-calendar.js';
import {appointed,review} from './civic-year.js';
import {houseRunner,houseAllied,houseElection,standing,comitial,sitsIn} from './house.js';
import {bridge} from './polity/decrees.js';
import {houseVotes} from './town-houses.js';
import {townOf,leadingHouses} from './towns.js';

// All dates, thresholds, preferences and costs here are simulation assumptions,
// not a reconstruction of one historical municipal constitution.
const CAPABILITIES=['construct','spend','tax','trade','ritual','levy','adjudicate','lease'];
const FALLBACK_OFFICES={
 duumvir:{id:'duumvir',name:'Colonial magistrate',capabilities:['construct','spend','tax','trade','ritual','levy'],termDays:360}
};
const EXTENSIVE=['count','wealth','debt','inventory'];
const PLATFORMS={tenants:{people:15,landowners:-15,priests:0},owners:{people:-10,landowners:12,priests:-3},civic:{people:2,landowners:-3,priests:10}};
const clone=x=>JSON.parse(JSON.stringify(x));
const integer=(x,min=0,max=1000000000)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const failure=(code,message)=>({ok:false,code,message});
const sum=(a,key)=>a.reduce((n,x)=>n+x[key],0);
const actor=(w,id)=>w.society.actors.find(a=>a.id===id);
const group=(w,id)=>w.society.groups.find(g=>g.id===id);
const memory=(w,kind,text,parties=[])=>{
 const s=w.society;const m={id:s.nextMemory++,day:w.day,kind,text,parties:[...parties]};s.memories.push(m);
 for(const a of s.actors)if(parties.includes(a.id)||parties.includes(a.group)){
  a.memories.push(m.id);if(a.memories.length>32)a.memories.shift();
 }
 if(s.memories.length>160)s.memories.shift();
};
function report(ctx,category,title,text,severity='info'){ctx.report?.(category,title,text,severity);}
function refreshSociety(w,ctx){
 // The core refresh owns demographic totals and already includes dailyLaborDelta.
 if(ctx.refresh){ctx.refresh();return;}
 // Standalone society hooks may run without a core context.
 syncLiving(w);w.baseLabor=w.living?livingLabor(w):Math.floor(w.population*55/100);
 const builders=w.map.tiles.filter(t=>t.building&&t.building.progress<100).length*6;
 w.labor=Math.max(0,w.baseLabor-builders-w.activeLevy-civicDutyLabor(w)-comitiaLabor(w)-realmLabor(w)-(w.festivalUntil>w.day?12:0)+w.society.dailyLaborDelta);
}
// The six-key root compatibility record. Legal registries also recognize explicit expanded
// capabilities without extending that record.
const ROOT_POWERS=CAPABILITIES.slice(0,6);
function powers(w){
 // Where the town has a constitution its record says what you may do.
 if(w.constitution&&w.settlement?.realm?.house&&w.people)return bridge(w);
 const held=Object.fromEntries(ROOT_POWERS.map(cap=>[cap,false]));
 for(const office of w.society.offices)if(sitsIn(w,office,w.society.player)&&(!legalPopulations(w)||officeEligible(w,actor(w,w.society.player))))
  for(const cap of office.capabilities)if(Object.hasOwn(held,cap))held[cap]=true;
 return held;
}
const authority=w=>Object.assign(w.authority,powers(w));
function legalPower(w,cap){
 if(w.constitution)return w.authority[cap==='lease'?'trade':'spend'];
 if(w.society.offices.some(o=>sitsIn(w,o,w.society.player)&&o.capabilities.includes(cap)&&(!legalPopulations(w)||officeEligible(w,actor(w,w.society.player)))))return true;
 return cap==='lease'?w.authority.trade&&w.authority.construct:w.authority.tax&&w.authority.construct;
}
function officesFor(w,selected){
 const raw=w.content?.offices;
 const defs=raw?(Array.isArray(raw)?raw:Object.entries(raw).map(([id,d])=>({id,...d}))):Object.values(FALLBACK_OFFICES);
 if(!defs.length||defs.length>32)throw new Error('Society office definitions are empty or too large');
 const primary=selected??w.content?.scenarios?.[w.options?.scenario||'colony']?.office??w.society?.primaryOffice??defs[0].id;
 // Definitions are not live offices: other scenarios must not grant jurisdiction.
 return defs.filter(d=>d.id===primary).map(d=>{
  if(typeof d.id!=='string'||!Array.isArray(d.capabilities)||d.capabilities.some(c=>!CAPABILITIES.includes(c))||!integer(d.termDays,1,36000))throw new Error('Invalid society office definition');
  return {id:d.id,name:d.name??d.id,capabilities:[...d.capabilities],termDays:d.termDays};
 });
}
export function createSociety(w,scenario={}){
 const defs=officesFor(w,scenario.office),primary=scenario.office??defs[0]?.id;
 if(!defs.some(d=>d.id===primary))throw new Error('Unknown society scenario office');
 const actors=[
  {id:'aelia',name:'Marcus Aelius Secundus',kind:'candidate',cohort:3,legitimacy:65,appeal:{people:45,landowners:70,priests:50}},
  {id:'fabia',name:'Quintus Fabius Primus',kind:'candidate',cohort:3,legitimacy:55,appeal:{people:70,landowners:35,priests:55}},
  {id:'junius',name:'Lucius Junius',kind:'candidate',cohort:0,legitimacy:45,appeal:{people:80,landowners:20,priests:35}},
  {id:'terentia',name:'Publius Terentius',kind:'elite',cohort:3,legitimacy:60,appeal:{people:30,landowners:85,priests:60}},
  {id:'valeria',name:'Valeria Sacra',kind:'priest',cohort:2,legitimacy:70,appeal:{people:50,landowners:55,priests:90}},
  {id:'marcius',name:'Gaius Marcius',kind:'sanctuary',cohort:1,legitimacy:55,appeal:{people:65,landowners:40,priests:75}}
 ].map(a=>({...a,platform:null,group:'g'+a.cohort,patronage:{people:0,landowners:0,priests:0},memories:[],eligible:true}));
 // Each town has its own rival houses (towns.js).
 const houses=townOf(w.options?.scenario)?.houses&&leadingHouses(w);if(houses)['fabia','junius','terentia'].forEach((id,i)=>{actors.find(a=>a.id===id).name=houses[i][0];});
 // Under a constitution your own house, the priestess and the keeper of the sanctuary have names of the place as well, and others in each campaign.
 if(w.options?.constitutionRevision&&!sicilian(w)){const taken=new Set(actors.slice(1,4).map(a=>a.name.split(' ')[1])),place=w.geography?.placeId??'';
  for(const id of ['aelia','valeria','marcius'])for(let t=0;;t++){const draw=(key,n)=>key==='italic'?1:roll(w,`society-${id}-${key}-${place}`,t,n),family=familyName(place,draw);if(taken.has(family)&&t<20)continue;taken.add(family);actors.find(a=>a.id===id).name=latinName(place,w.startYearBCE,draw,{sex:id==='valeria'?'f':'m',family});break;}}
 const groups=w.cohorts.map(c=>({id:'g'+c.id,cohort:c.id,name:c.name,count:c.count,wealth:c.wealth,debt:c.debt,inventory:c.inventory,food:c.food,health:c.health,tenure:c.id===1?'tenant':w.estates.some(e=>e.owner===c.id)?'owner':'landless',networks:['domestic',c.id===2?'association':'civic'],patron:null}));
 const s={version:1,player:'aelia',primaryOffice:primary,lastDay:w.day,nextGroup:4,nextMemory:0,actors,groups,
  offices:defs.map(d=>({...d,holder:d.id===primary?'aelia':d.id==='priest'?'valeria':'terentia',termStart:w.day,nextElection:w.day+termOf(w,d,w.day)})),
  aggregate:clone(w.cohorts.map(c=>Object.fromEntries(['id',...EXTENSIVE,'food','health'].map(k=>[k,c[k]])))),
  memories:[],elections:[],loans:[],nextLoan:0,tenures:w.estates.map(e=>({estate:e.id,owner:'g'+e.owner,tenant:null,rent:0,arrears:0,expires:0,nextRent:0})),disputes:[],nextDispute:0,observations:initialObservations(w),nextObservation:w.neighbors.length,enquiries:[],nextEnquiry:0,
  relations:(w.neighbors??[]).map(n=>({neighbor:n.id,trust:n.trust,commerce:50,ritual:40,boundary:50,memories:[]})),
  religion:createReligion(groups,w.day),dailyLaborDelta:0,
  ledger:{charity:0,ritualFood:0,ritualMoney:0,visitorGrain:0,visitorMoney:0,rent:0,purchases:0,interest:0,fees:0},
 };
 // No existing goods or people are created; these are ownership/detail views.
 const previous=w.society;w.society=s;authority(w);if(previous!==undefined)w.society=previous;else delete w.society;
 return s;
}
export function allocate(total,weights){
 if(total===0&&!weights.length)return [];
 if(!integer(total)||!weights.length||weights.some(v=>!Number.isSafeInteger(v)||v<0))throw new Error('Invalid allocation');
 const x=householdCore(),ptr=x.ledger_data(weights.length);
 new Float64Array(x.memory.buffer,ptr,weights.length).set(weights);
 x.apportion(total);
 return Array.from(new Float64Array(x.memory.buffer,ptr,weights.length));
}
// The ledger owns all four cohort totals and the order in which changes
// are applied. Keep the serialized records detached from its scratch space.
function ledger(w,apply){
 const s=w.society,groups=s.groups,legal=legalPopulations(w);
 const x=householdCore(),size=24+groups.length*8,ptr=x.ledger_data(size);
 let a=new Float64Array(x.memory.buffer,ptr,size);
 if(apply)for(const c of w.cohorts){
  const old=s.aggregate[c.id]?.id===c.id?s.aggregate[c.id]:s.aggregate.find(v=>v.id===c.id);
  if(!old)throw new Error('Missing society aggregate');
  const i=c.id*6;
  a[i]=c.count-old.count;a[i+1]=c.wealth-old.wealth;
  a[i+2]=c.debt-old.debt;a[i+3]=c.inventory-old.inventory;
  a[i+4]=c.food-old.food;a[i+5]=c.health-old.health;
 }
 let i=24;
 for(const g of groups){
  a[i++]=g.count;a[i++]=g.wealth;a[i++]=g.debt;a[i++]=g.inventory;
  a[i++]=g.food;a[i++]=g.health;a[i++]=g.cohort;a[i++]=legal&&g.legalCondition==='enslaved'?1:0;
 }
 if(!x.reconcile_groups(apply))throw new Error('Missing society aggregate or invalid allocation');
 if(a.buffer!==x.memory.buffer)a=new Float64Array(x.memory.buffer,ptr,size);
 if(apply){
  i=24;
  for(const g of groups){
   g.count=a[i++];g.wealth=a[i++];g.debt=a[i++];g.inventory=a[i++];g.food=a[i++];g.health=a[i++];i+=2;
  }
 }
 return a;
}
function publish(w,a){
 const snapshot=[];
 let population=0;
 for(const c of w.cohorts){
  const id=c.id,i=6*id;
  c.count=a[i];c.wealth=a[i+1];c.debt=a[i+2];c.inventory=a[i+3];c.food=a[i+4];c.health=a[i+5];
  population+=c.count;
  snapshot.push({id,count:c.count,wealth:c.wealth,debt:c.debt,inventory:c.inventory,food:c.food,health:c.health});
 }
 w.population=population;
 w.society.aggregate=snapshot;
}
export function publishSociety(w){publish(w,ledger(w,false));}
export function reconcileSociety(w){
 const s=w.society;
 if(newContracts(w))for(const g of s.groups){if(!legalPopulations(w))g.legalStatus??=sicilian(w)?'resident':'citizen';g.hungryMonths??=0;}
 publish(w,ledger(w,true));
}
const reconcile=reconcileSociety;
// Flush pending aggregate flows before changing a named owner's money.
export function changeGroupWealth(w,id,delta){
 reconcileSociety(w);const g=group(w,id);
 if(!g||!Number.isSafeInteger(delta)||g.wealth+delta<0)throw new Error('Invalid owner payment');
 g.wealth+=delta;w.cohorts[g.cohort].wealth+=delta;w.society.aggregate[g.cohort].wealth+=delta;
}
// A world is its own projection when reconciling would change nothing: groups carry their defaults, every
// cohort and its published aggregate already equal its groups' tally, and the powers match the offices.
function settled(w,granted=false){
 const s=w.society,held=granted?w.authority:powers(w);
 if(newContracts(w)&&s.groups.some(g=>g.hungryMonths==null||!legalPopulations(w)&&g.legalStatus==null))return false;
 const totals=ledger(w,false);
 return w.population===sum(w.cohorts,'count')&&ROOT_POWERS.every(cap=>w.authority[cap]===held[cap])&&w.cohorts.every(c=>{
  const old=s.aggregate.find(x=>x.id===c.id),i=6*c.id;
  return old&&s.groups.some(g=>g.cohort===c.id)&&['count','wealth','debt','inventory','food','health'].every((k,j)=>c[k]===totals[i+j]&&old[k]===totals[i+j]);
 });
}
/** The town as it stands once every group has its share of what the day has brought: the next order or the next day settles it for good.
 * `granted` keeps the powers that stand in the world: a governed town has decided whose an order is before it is weighed here. */
export function projection(w,granted=false){
 if(settled(w,granted))return w;
 const p={...w,authority:clone(w.authority),cohorts:clone(w.cohorts),society:clone(w.society)};reconcile(p);if(!granted)authority(p);return p;
}
const tenure=(w,id)=>w.society.tenures.find(t=>t.estate===id);
/** Splits a named household off a group and returns its id. */
export function splitTenantFamily(w,group,name,count){const id='g'+w.society.nextGroup;split(w,{group,name,count});return id;}
function split(w,c){
 const g=group(w,c.group),child={...clone(g),id:'g'+w.society.nextGroup++,name:c.name,count:c.count};
 for(const k of ['wealth','debt','inventory']){child[k]=Number(BigInt(g[k])*BigInt(c.count)/BigInt(g.count));g[k]-=child[k];}
 if(newContracts(w)){delete g.lastMarket;delete child.lastMarket;}
 g.count-=c.count;w.society.groups.push(child);
 for(const network of w.society.religion.networks)if(network.members.includes(g.id))network.members.push(child.id);
 memory(w,'groupSplit',g.name+' separates '+child.name,[g.id,child.id]);
}
function merge(w,c){
 const a=group(w,c.from),b=group(w,c.into),n=a.count+b.count;
 for(const k of ['food','health'])b[k]=n?Math.floor((a[k]*a.count+b[k]*b.count)/n):0;
 if(newContracts(w)){b.hungryMonths=n?Math.ceil((a.hungryMonths*a.count+b.hungryMonths*b.count)/n):0;delete b.lastMarket;}
 for(const k of EXTENSIVE)b[k]+=a[k];
 for(const t of w.society.tenures){if(t.owner===a.id)t.owner=b.id;if(t.tenant===a.id)t.tenant=b.id;}
 for(const t of w.society.disputes){if(t.claimant===a.id)t.claimant=b.id;if(t.respondent===a.id)t.respondent=b.id;}
 if(legalPopulations(w))for(const dependent of w.society.groups)if(dependent.controller===a.id)dependent.controller=b.id;
 for(const a1 of w.society.actors)if(a1.group===a.id)a1.group=b.id;
 for(const loan of w.society.loans){if(loan.lender===a.id)loan.lender=b.id;if(loan.borrower===a.id)loan.borrower=b.id;}
 for(const network of w.society.religion.networks)network.members=[...new Set(network.members.map(id=>id===a.id?b.id:id))];
 w.society.groups=w.society.groups.filter(g=>g.id!==a.id);memory(w,'groupMerge',a.name+' joins '+b.name,[a.id,b.id]);
}
function advanceTenures(w,d,ctx){
 for(const t of w.society.tenures){
  if(!t.tenant||d<t.nextRent)continue;
  if(d>t.expires){t.tenant=null;t.rent=0;continue;}
  const tenant=group(w,t.tenant),owner=group(w,t.owner),paid=Math.min(tenant.wealth,t.rent),unpaid=t.rent-paid;
  tenant.wealth-=paid;owner.wealth+=paid;w.society.ledger.rent+=paid;
  tenant.debt+=unpaid;t.arrears+=unpaid;t.nextRent+=30;recordTenant(w,t,'rent',paid,unpaid);
  if(t.arrears>=t.rent*3&&!w.society.disputes.some(x=>x.estate===t.estate&&x.status==='open')){
   const dispute={id:'dispute-'+w.society.nextDispute++,kind:'rent',estate:t.estate,claimant:t.owner,respondent:t.tenant,amount:t.arrears,status:'open',day:d};
   w.society.disputes.push(dispute);memory(w,'institutionConflict','Owner seeks eviction; tenants invoke customary tenure.',[t.owner,t.tenant]);
   report(ctx,'politics','A tenure dispute',tenant.name+' cannot meet the agreed rent. An adjudication can protect tenure or enforce title.','significant');
  }
 }
}
export function officeEligible(w,a){
 if(republicanGovernance(w))return governanceOfficeEligible(w,a);
 if(legalPopulations(w))return !!a&&!!populationRights(w,group(w,a.group))?.office;
 if(!newContracts(w))return true;
 const status=group(w,a.group)?.legalStatus??(sicilian(w)?'resident':'citizen');
 return sicilian(w)?status==='resident'||status==='citizen':status==='citizen';
}
const INCUMBENCY=25;
/** Days a vote may be put off before the presiding magistrate holds it regardless. */
export const AUSPICE_DAYS=3;
const AUSPICE_SIGNS=Object.freeze(['thunder was heard','lightning was seen in a clear sky','the sacred chickens would not feed','a man fell in a fit among the voters']);
/**
 * Percent chance that the dawn auspices forbid an assembly on a given day. No assembly may meet when Jupiter thunders
 * or lightens (Cicero, On Divination 2.42–43); the town's augurs are easier to satisfy when rites have been kept in
 * the last three months and when the town has a temple of Jupiter.
 */
export const auspiceRisk=w=>w.settlement?.realm?20-(w.day-w.society.religion.lastRitual<=90?10:0)-(w.settlement.realm.dedications.some(d=>d.god==='jupiter')?6:0):0;
const auspicesForbid=(w,office,d)=>d<office.nextElection+AUSPICE_DAYS&&keyedRandom(w.seed,'auspices',office.id,d)%100<auspiceRisk(w);
function postpone(w,office,d,ctx){
 const sign=AUSPICE_SIGNS[keyedRandom(w.seed,'auspice-sign',office.id,d)%AUSPICE_SIGNS.length];
 memory(w,'auspices',office.name+': vote put off, '+sign,[office.holder]);
 report(ctx,'religion','The auspices forbid the vote',`At dawn the augur announced that ${sign}. The comitia for ${office.name} are put off to another day.`,'significant');
}
/** Days a term of office lasts when it begins on a day: where the town keeps the civil calendar (a realm campaign) a year's office runs to the same civil date, so 355 days, or 377 or 378 when the pontiffs put in a month. */
export const termOf=(w,office,day)=>office.termDays===360&&w.settlement?.realm?civilYearDays(day,w.startYearBCE,!w.options.constitutionRevision):office.termDays;
// A forecast uses the same electorate and alliances, without revealing election-day luck.
function rankCandidates(w,office,poll){
 const s=w.society,h=office.id===s.primaryOffice?w.settlement?.realm?.house:null,runner=h?houseRunner(w):null;
 const candidates=s.actors.filter(a=>a.eligible&&officeEligible(w,a)&&(office.id==='priest'?a.kind==='priest'||a.kind==='sanctuary':a.kind==='candidate'||a.kind==='elite')&&(a.cohort===3||a.legitimacy>=40)&&(!h||(a.id===s.player?!!runner:!houseAllied(w,a.id))));
 const ballots=candidates.map(a=>{
  let votes=0;const factions={};
  for(const f of w.factions){
   const preference=(a.appeal[f.id]??40)+Math.floor((a.patronage[f.id]??0)/2)+Math.floor(a.legitimacy/3)+(a.id===s.player?Math.floor((f.support-50)/2):0);
   let weight=f.id==='landowners'?3:f.id==='people'?4:2;
   if(legalPopulations(w)){const gs=s.groups.filter(g=>f.id==='landowners'?g.cohort===3:f.id==='people'?g.cohort<2:g.cohort===2);const all=sum(gs,'count'),enfranchised=sum(gs.filter(g=>populationRights(w,g).ballot),'count');weight=all?Math.floor(weight*100*enfranchised/all):0;}
   factions[f.id]=legalPopulations(w)?Math.floor(Math.max(0,preference)*weight/100):Math.max(0,preference)*weight;votes+=factions[f.id];
  }
  // The sitting holder's name and clients are worth a margin wider than chance (settlement campaigns).
  // A man of the governing house who seeks to follow himself forfeits that margin; another of his house keeps it.
  const own=h&&a.id===s.player;
  votes+=(w.settlement&&a.id===office.holder&&!(own&&runner.id===h.last)?INCUMBENCY:0)+(own?standing(h,runner):0)+(h?houseVotes(w,a.id):0);
  // A governing house depends on the common vote. Falling below 60 support
  // costs clients even if landed patrons still favour the incumbent.
  if(own&&districtSize(w)&&w.options.difficulty!=='easy'){
   const support=w.factions.find(f=>f.id==='people').support;
   votes-=Math.min(votes,120,Math.max(0,60-support)*(w.options.difficulty==='hard'?6:4));
  }
  if(poll)votes+=keyedRandom(w.seed,'election',office.id,office.nextElection,a.id)%31;
  return {actor:a.id,votes,factions};
 }).sort((a,b)=>b.votes-a.votes||a.actor.localeCompare(b.actor));
 return ballots;
}
export function electionForecast(w){
 if(w.constitution||appointed(w))return null;
 const s=w.society,office=s?.offices.find(o=>o.id===s.primaryOffice);
 if(!office||!w.settlement?.realm?.house||w.options.information==='strict')return null;
 const ballots=rankCandidates(w,office,false);
 const own=ballots.find(b=>b.actor===s.player),rivals=ballots.filter(b=>b!==own);
 // The second strongest opponent must pass the player to take the last seat.
 const margin=own&&rivals[1]?own.votes-rivals[1].votes:null;
 const outlook=!own?'no eligible candidate':margin===null?'unopposed for a seat':margin>30?'favoured for a seat':margin< -30?'outside both seats':'too close to call';
 return {ballots,margin,outlook,rival:rivals[0]};
}
function election(w,office,ctx){
 const s=w.society,h=office.id===s.primaryOffice?w.settlement?.realm?.house:null,runner=h?houseRunner(w):null;
 const ballots=rankCandidates(w,office,true);
 if(ballots.length){
  const old=office.holder,served=sitsIn(w,office,s.player);office.holder=ballots[0].actor;
  s.elections.push({day:office.nextElection,office:office.id,winner:office.holder,ballots});if(s.elections.length>40)s.elections.shift();
  if(h)houseElection(w,office,served,runner,ctx);
  memory(w,'election',office.name+': '+old+' → '+office.holder,[old,office.holder]);
  report(ctx,'politics','Office transferred',actor(w,office.holder).name+' holds '+office.name+(h?'; the runner-up at the poll sits beside him as colleague.':'; civic powers follow the holder.'),'significant');
 }
 office.termStart=office.nextElection;office.nextElection+=termOf(w,office,office.termStart);authority(w);
}
export function advanceSociety(w,ctx={}){
 const s=w.society;if(!s)return;
 if(!integer(w.day,s.lastDay,1000000000))throw new Error('Society clock cannot move backward');
 reconcile(w);
 const target=w.day;
 try{
  for(let d=s.lastDay+1;d<=target;d++){
   w.day=d;advanceTenures(w,d,ctx);advanceCredit(w,d,ctx,memory);advanceReligion(w,d,ctx,memory);advanceInformation(w,d,ctx,memory);
   // The comitia never meet on a feast day the town keeps.
   for(const office of s.offices)if(d>=office.nextElection){
    // The one office of the older rules only marks the years; elections are held by polity/government.js.
    if(w.constitution){office.termStart=office.nextElection;office.nextElection+=termOf(w,office,office.termStart);continue;}
    if(appointed(w)){
     review(w,office,ctx);office.termStart=d;office.nextElection=d+termOf(w,office,d);authority(w);
    }else if(comitial(w,d)){
     if(auspicesForbid(w,office,d))postpone(w,office,d,ctx);else election(w,office,ctx);
    }
   }
  }
 }finally{w.day=target;}
 function trimDisputes(){
  while(s.disputes.length>256){
   const i=s.disputes.findIndex(d=>d.status!=='open');
   if(i<0)throw new Error('Too many simultaneous society disputes');
   s.disputes.splice(i,1);
  }
 }
 s.lastDay=w.day;trimDisputes();publishSociety(w);authority(w);refreshSociety(w,ctx);
}
const FIELDS={
 'society.platform':['candidate','policy'],
 'society.patronage':['candidate','faction','amount'],
 'society.credit':['lender','borrower','amount','interest','estate'],
 'society.repay':['loan','amount'],
 'society.enquire':['neighbor','source','subject'],
 'society.negotiate':['neighbor','policy','amount'],
 'society.charity':['source','group','quantity'],
 'society.ritual':['network','source'],
 'society.calendar':['network','enabled','source'],
 'society.split':['group','count','name'],
 'society.merge':['from','into'],
 'society.landSale':['estate','buyer','offer'],
 'society.purchaseLand':['tile','offer'],
 'society.lease':['estate','tenant','rent','days'],
 'society.resolveDispute':['dispute','choice']
};
function shape(c){
 if(!c||typeof c!=='object'||Array.isArray(c)||![Object.prototype,null].includes(Object.getPrototypeOf(c))||Object.getOwnPropertySymbols(c).length)return false;
 const ds=Object.getOwnPropertyDescriptors(c);
 if(Object.values(ds).some(d=>d.get||d.set||!d.enumerable)||!Object.hasOwn(ds,'type')||typeof ds.type.value!=='string'||!Object.hasOwn(FIELDS,ds.type.value))return false;
 if(Object.values(ds).some(d=>!['string','number','boolean'].includes(typeof d.value)||(typeof d.value==='number'&&!Number.isSafeInteger(d.value))))return false;
 const fields=FIELDS[c.type];return Object.keys(c).length===fields.length+1&&Object.keys(c).every(k=>k==='type'||fields.includes(k))&&fields.every(k=>Object.hasOwn(c,k));
}
export function validateSocietyCommand(w,c,ctx={}){
 if(!shape(c))return failure('MALFORMED','Unexpected society command shape.');
 if(!w.society)return failure('UNAVAILABLE','No society state.');
 if(c.type==='society.split'&&serviceGroupLocked(w,c.group)||c.type==='society.merge'&&(serviceGroupLocked(w,c.from)||serviceGroupLocked(w,c.into)))return failure('SERVICE','Men of these households are away on service. Wait until they are home.');
 // A messenger's business is weighed again when he arrives, by the powers that games begun before would have found.
 w=projection(w,!!w.constitution&&c.type!=='society.negotiate');
 if(legalPopulations(w)){
  const ids=c.type==='society.landSale'?[c.buyer,w.society.tenures.find(t=>t.estate===c.estate)?.owner]:c.type==='society.lease'?[c.tenant]:c.type==='society.credit'?[c.lender,c.borrower]:[];
  if(ids.some(id=>group(w,id)&&!populationRights(w,group(w,id)).contract))return failure('LEGAL_CONDITION','People held as slaves cannot own land, lease it or borrow. They can be given grain.');
  if(c.type==='society.patronage'&&!officeEligible(w,actor(w,c.candidate)))return failure('ELIGIBILITY','He cannot stand for office, so nobody can back him.');
 }
 if(c.type==='society.split'){
  const g=group(w,c.group);
  if(!g||!integer(c.count,1,g.count-1)||typeof c.name!=='string'||!c.name.trim()||c.name.length>80||w.society.groups.length>=128)return failure('GROUP','Choose some of the group, not all of them, and a name.');
  if(w.society.loans.some(l=>l.status!=='paid'&&(l.borrower===g.id||l.lender===g.id))||w.society.tenures.some(t=>t.tenant===g.id&&t.arrears>0))return failure('CREDIT','Its leases and debts must be settled first.');
  return {ok:true};
 }
 if(c.type==='society.merge'){
  const a=group(w,c.from),b=group(w,c.into);
  if(!a||!b||a===b||a.cohort!==b.cohort||a.tenure!==b.tenure||(newContracts(w)&&a.legalStatus!==b.legalStatus)||(legalPopulations(w)&&(a.legalCondition!==b.legalCondition||a.citizenship!==b.citizenship||a.controller!==b.controller))||a.patron!==b.patron||a.networks.join('|')!==b.networks.join('|'))return failure('GROUP','Only groups of the same standing can join.');
  if(w.society.loans.some(l=>(l.borrower===a.id&&l.lender===b.id)||(l.borrower===b.id&&l.lender===a.id)))return failure('CREDIT','One of them owes the other. That must be settled first.');
  if(w.society.tenures.some(t=>(t.owner===a.id&&t.tenant===b.id)||(t.owner===b.id&&t.tenant===a.id)))return failure('GROUP','One of them leases land from the other. That must end first.');
  if(w.society.disputes.some(d=>(d.claimant===a.id&&d.respondent===b.id)||(d.claimant===b.id&&d.respondent===a.id)))return failure('GROUP','There is a dispute between them. It must be settled first.');
  return {ok:true};
 }
 if(c.type==='society.landSale'){
  const t=tenure(w,c.estate),buyer=group(w,c.buyer),e=w.estates.find(e=>e.id===c.estate);
  if(!integer(c.estate)||!t||!buyer||buyer.id===t.owner||!integer(c.offer,1)||!e)return failure('PROPERTY','Choose who sells, who buys and a whole number of coins.');
  if(t.tenant===buyer.id)return failure('TENURE','The tenant cannot buy this land while he leases it.');
  const seller=group(w,t.owner),minimum=Math.max(20,e.area*12+Math.floor(e.grain/20)-Math.min(e.area*6,Math.floor(seller.debt/10)));
  if(c.offer<minimum)return failure('CONSENT','The owner refuses this price.');
  if(w.society.loans.some(l=>l.estate===c.estate&&l.status==='active'))return failure('CREDIT','This land is pledged for a debt and cannot be sold.');
  if(buyer.wealth<c.offer)return failure('FUNDS','The buyer does not have so many coins.');
  if(w.society.disputes.some(d=>d.estate===e.id&&d.status==='open'))return failure('DISPUTE','There is a dispute over this land. It must be settled first.');
  return {ok:true};
 }
 // No page gives this order: a governed town buys land by a decree on public land. It stays because journals and saves of
 // earlier campaigns hold it, and shared servers replay it.
 if(c.type==='society.purchaseLand'){
  const t=integer(c.tile)?w.map.tiles[c.tile]:undefined;
  if(!w.authority.spend||!w.authority.construct)return failure('AUTHORITY','Only an office that may build and spend for the town can buy land for it.');
  if(!integer(c.tile)||!t||t.owner!=='private'||t.building||t.terrain!=='grass'||t.estateId!==undefined||!integer(c.offer,120))return failure('OWNERSHIP','Only an empty private plot in the town is for sale.');
  return w.treasury<c.offer?failure('FUNDS','The treasury cannot pay so much.'):{ok:true};
 }
 if(c.type==='society.lease'){
  const t=tenure(w,c.estate),g=group(w,c.tenant);
  if(!legalPower(w,'lease'))return failure('AUTHORITY','Your office cannot register leases.');
  if(!integer(c.estate)||!t||!g||t.owner===g.id||t.tenant||!integer(c.rent,1,10000)||!integer(c.days,30,3600)||c.days%30)return failure('TENURE','Choose a farm that is not let, and whole months of 30 days.');
  const e=w.estates.find(e=>e.id===t.estate);
  if(w.society.loans.some(l=>l.estate===c.estate&&l.status==='active'))return failure('CREDIT','This land is pledged for a debt and cannot be let.');
  if(c.rent<e.area||c.rent>g.count*2+Math.floor(g.wealth/12))return failure('CONSENT','The owner wants more, or the tenant cannot pay so much.');
  return {ok:true};
 }
 if(c.type==='society.resolveDispute'){
  if(!legalPower(w,'adjudicate'))return failure('AUTHORITY','Your office does not judge between owners and tenants.');
  const d=w.society.disputes.find(d=>d.id===c.dispute&&d.status==='open');
  if(!d||(d.kind==='debt'?!['mediate','foreclose'].includes(c.choice):!['mediate','evict'].includes(c.choice)))return failure('DISPUTE','This dispute is closed, or the law does not allow that.');
  if(d.kind==='debt'){
   const loan=w.society.loans.find(l=>l.id===d.loan);
   if(!loan||loan.status!=='active'||loan.principal<=0||group(w,loan.borrower).debt<=0)return failure('CREDIT','Nothing is owed on this pledge any more.');
   if(c.choice==='foreclose'&&tenure(w,loan.estate).tenant===loan.lender)return failure('TENURE','The lender leases this land himself. That must end first.');
  }
  return {ok:true};
 }
 if(c.type==='society.platform'){
  if(!officeEligible(w,actor(w,w.society.player)))return failure('ELIGIBILITY','By law nobody of this household can stand for office here.');
  if(c.candidate!==w.society.player||!['tenants','owners','civic'].includes(c.policy))return failure('ELIGIBILITY','Only your candidate can adopt a recognized platform.');
  if(actor(w,c.candidate).platform===c.policy)return failure('POLICY','That platform is already adopted.');
  return {ok:true};
 }
 if(['society.credit','society.repay','society.patronage'].includes(c.type))return validateCredit(w,c);
 if(['society.enquire','society.negotiate'].includes(c.type))return validateInformation(w,c);
 if(['society.charity','society.ritual','society.calendar'].includes(c.type))return validateReligious(w,c);
 return failure('UNAVAILABLE','Unknown society command.');
}
export function executeSocietyCommand(w,c,ctx={}){
 const valid=validateSocietyCommand(w,c,ctx);if(!valid.ok)return valid;
 reconcile(w);
 switch(c.type){
 case 'society.credit':case 'society.repay':case 'society.patronage':executeCredit(w,c,memory);break;
 case 'society.enquire':case 'society.negotiate':executeInformation(w,c,ctx,memory);break;
 case 'society.charity':case 'society.ritual':case 'society.calendar':executeReligious(w,c,ctx,memory);break;
 case 'society.split':split(w,c);break;
 case 'society.merge':merge(w,c);break;
 case 'society.landSale':{
  const t=tenure(w,c.estate),buyer=group(w,c.buyer),seller=group(w,t.owner);
  buyer.wealth-=c.offer;seller.wealth+=c.offer;t.owner=buyer.id;
  w.estates.find(e=>e.id===c.estate).owner=buyer.cohort;buyer.tenure='owner';w.society.ledger.purchases+=c.offer;
  memory(w,'landSale','Negotiated title transfer for '+c.offer,[seller.id,buyer.id]);break;
 }
 case 'society.purchaseLand':{
  w.treasury-=c.offer;w.map.tiles[c.tile].owner='public';
  const seller=w.society.groups.find(g=>g.cohort===3);seller.wealth+=c.offer;w.society.ledger.purchases+=c.offer;
  memory(w,'publicPurchase','Public acquisition by consent, parcel '+c.tile,[seller.id]);break;
 }
 case 'society.lease':{
  const t=tenure(w,c.estate);Object.assign(t,{tenant:c.tenant,rent:c.rent,arrears:0,expires:w.day+c.days,nextRent:w.day+30});
  group(w,c.tenant).tenure='tenant';recordTenant(w,t,'lease',t.rent,0);memory(w,'lease','A registered private lease at '+c.rent+' per month',[t.owner,t.tenant]);break;
 }
 case 'society.resolveDispute':{
  const d=w.society.disputes.find(x=>x.id===c.dispute),t=tenure(w,d.estate);
  if(d.kind==='debt'){resolveDebt(w,d,c.choice,memory);break;}
  if(c.choice==='mediate'){
   const debtor=group(w,d.respondent),forgiven=Math.min(debtor.debt,t.arrears,Math.floor(t.arrears/2));
   debtor.debt-=forgiven;t.arrears-=forgiven;t.rent=Math.max(1,Math.floor(t.rent*3/4));d.status='mediated';recordTenant(w,t,'mediation',forgiven,t.rent);
   w.factions.find(f=>f.id==='people').support=clamp(w.factions.find(f=>f.id==='people').support+4,0,100);
   w.factions.find(f=>f.id==='landowners').support=clamp(w.factions.find(f=>f.id==='landowners').support-4,0,100);
  }else {recordTenant(w,t,'eviction',t.arrears,0);t.tenant=null;t.rent=0;d.status='evicted';}
  memory(w,'institutionConflict','Adjudication '+c.choice+' changes contractual rights.',[d.claimant,d.respondent]);break;
 }
 }
 if(c.type==='society.platform'){
  const a=actor(w,c.candidate),delta=PLATFORMS[c.policy],previous=a.platform===null?{}:PLATFORMS[a.platform];
  for(const f of Object.keys(delta))a.appeal[f]=clamp(a.appeal[f]-(previous[f]??0)+delta[f],0,100);
  if(a.platform!==null)a.legitimacy=Math.max(0,a.legitimacy-2);a.platform=c.policy;
  memory(w,'platform',a.name+' adopts '+c.policy,[a.id]);
 }
 publishSociety(w);authority(w);refreshSociety(w,ctx);return {ok:true};
}
export function validateSociety(w){return validateSocietyState(w,officesFor(w));}
export function readSociety(w,{strict=false}={}){
 const p=projection(w),s=p.society;
 const actors=strict?s.actors.map(a=>a.id===s.player?a:{id:a.id,name:a.name,kind:a.kind,cohort:a.cohort,eligible:a.eligible}):s.actors;
 const relations=strict?s.relations.map(r=>({neighbor:r.neighbor,trust:r.trust<35?'strained':r.trust>70?'close':'uncertain',commerce:r.commerce<35?'limited':r.commerce>70?'strong':'mixed',ritual:r.ritual<35?'limited':r.ritual>70?'strong':'mixed',boundary:r.boundary<35?'contested':r.boundary>70?'settled':'negotiable',memories:r.memories})):s.relations;
 return clone({version:1,strict,authority:{...p.authority,lease:legalPower(p,'lease'),adjudicate:legalPower(p,'adjudicate')},player:s.player,primaryOffice:s.primaryOffice,groups:s.groups,actors,offices:s.offices,memories:s.memories,elections:s.elections,loans:s.loans,tenures:s.tenures,disputes:s.disputes,religion:s.religion,relations,ledger:s.ledger,enquiries:s.enquiries,observations:readObservations(p),dailyLaborDelta:s.dailyLaborDelta});
}
