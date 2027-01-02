// Opt-in Republican civic administration. No battlefield or weapon simulation.
import {DICTATOR_YEARS,FASTI} from './fasti.js';
import {keyedRandom} from './kernel.js';
import {daysToRome} from './neighbourhood.js';
import {CENSUS_CLASSES,censusClass,romanCitizens} from './census.js';
import {openingDay,townOf} from './towns.js';
import {charterOf,sicilian} from './founding.js';
export const GOVERNANCE_REVISION='republican-governance-v1';
export const republicanGovernance=w=>w?.options?.governanceRevision===GOVERNANCE_REVISION;
export function validateGovernanceOptions(o){
 if(Object.hasOwn(o,'governanceRevision')&&(o.governanceRevision!==GOVERNANCE_REVISION||o.contractRevision!=='contracts-v1'||o.populationRevision!=='legal-populations-v1'))throw new Error('Republican governance requires contracts-v1 and legal-populations-v1');
}
export function institutionalProfile(w){
 if(sicilian(w))return 'provincial-city';
 // A Latin colony that has taken the citizenship under the Julian law is a municipium of Roman citizens.
 const town=townOf(w.options.scenario);if(town)return w.settlement?.realm?.municipium?'citizen-colony':town.profile;
 const charter=charterOf(w.options);if(charter&&(charter.profile==='latin-colony'||w.options.constitutionRevision))return charter.profile;
 if(w.options.scenario==='italian-allied-town')return 'italian-ally';
 if(w.options.scenario==='colony'||w.geography?.atlasId==='ostia-castrum')return 'citizen-colony';
 return 'appointed-commission';
}
export const GOVERNANCE_SOURCES=[
 {id:'polybius-civic',author:'Polybius',date:'second century BCE',label:'Histories 6.14–15, 6.19–21, 6.26, 6.39',url:'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Polybius/6*.html',claim:'Roman popular elections, consular recruitment, allied contingents and provisioning belong to distinct institutions.',limit:'An elite Greek account of the Roman constitution, idealizing its balance. Its military description is not an exact municipal constitution or a census of this settlement.'},
 {id:'livy-consuls',author:'Livy',date:'late first century BCE / early first century CE',label:'History of Rome 21.17, 21.63; 22.35; 27.7',url:'https://www.perseus.tufts.edu/hopper/text?doc=Liv.+22.35',claim:'Each year\'s consuls follow the Fasti Capitolini as tabulated by Broughton, Magistrates of the Roman Republic; Livy names those of 218–216 and 209 BCE in the surviving narrative, and the election for 216 describes a contested outcome.',limit:'A later Roman narrative shaped by elite moral and political judgments. Annual office-holder names are firmer than partisan accounts of motives.'},
 {id:'livy-allies',author:'Livy',date:'late first century BCE / early first century CE',label:'History of Rome 27.9–10',url:'https://www.perseus.tufts.edu/hopper/text?doc=Liv.+27.10',claim:'In 209 BCE twelve Latin colonies declared themselves unable to contribute; Fregellae and Cosa appear among the eighteen continuing support. Marcus Sextilius of Fregellae speaks for the eighteen.',limit:'Latin colonies are not interchangeable with every Italian ally. This episode supports differentiated obligations among the allies.'},
 {id:'cicero-sicily',author:'Cicero',date:'70 BCE',label:'Against Verres 2.2.120–125; 2.3.12–15',url:'https://www.perseus.tufts.edu/hopper/text?doc=Cic.+Ver.+2.2.120',claim:'Sicilian councils, local civic membership and differing community fiscal statuses appear under Roman provincial oversight.',limit:'A partisan prosecution. Halaesa’s council-membership dispute is evidence of local rules; Agyrium’s are inferred from it.'}
];
export {FASTI as RECORDED_CONSULS};
const consuls=(w,year)=>w.historyMode!=='counterfactual'&&FASTI[year];
export const datedLatinObligation=w=>republicanGovernance(w)&&w.options.scenario==='fregellae-209'&&w.historyMode==='chronology';
export const firstGovernanceDemandDay=w=>datedLatinObligation(w)?90:540;
export function governanceOfficeEligible(w,a){
 if(!a)return false;
 const g=w.society.groups.find(g=>g.id===a.group);if(!g||g.legalCondition!=='freeborn')return false;
 const profile=institutionalProfile(w);
 return ['italian-ally','latin-colony','provincial-city'].includes(profile)?g.citizenship==='local'||profile!=='provincial-city'&&g.citizenship==='latin':g.citizenship==='roman';
}
const eligibleGroups=w=>w.society.groups.filter(g=>g.legalCondition==='freeborn'&&(['italian-ally','latin-colony'].includes(institutionalProfile(w))?['local','latin'].includes(g.citizenship):g.citizenship==='roman'));
export const civicDutyLabor=w=>republicanGovernance(w)&&w.governance?.readinessUntil>w.day?6:0;
// Comitia centuriata at Rome. Roman citizens could vote only in person at Rome, so each year heads of
// household set out before the consular elections: most of the propertied, few of the poor. Patrons
// of the first class and the equites take a client with them (the deductio of a great man's escort).
// Latin colonists, allies and provincials have no vote in these assemblies.
const COMITIA_NOTICE=20;
export const COMITIA_COST=60,COMITIA_FAVOUR=120;
/** Under a constitution a town has the citizens the record gives it, so fewer of them make themselves felt. That candidates courted even small towns through their first men: Commentariolum petitionis 30. The figure is a game value. */
const TOWN_FAVOUR=40;
/** The weight in the centuries at which the consuls take notice of the town. */
export const comitiaFavour=w=>w.constitution?TOWN_FAVOUR:COMITIA_FAVOUR;
/** Citizens on the farms of a Roman colony: owners of large estates, men with a plot, tenants. They vote at Rome as the townsmen do. */
const COUNTRY='country',FARM_CLASSES=Object.freeze({estates:'prima',voters:'quinta',settlers:'quinta',tenants:'proletarii'});
const farmClass=Object.fromEntries(Object.entries(FARM_CLASSES).map(([k,id])=>[k,CENSUS_CLASSES.find(c=>c.id===id)]));
/** Farm households of citizens, by census class; none outside a citizen colony under a constitution. */
export const countryCitizens=w=>!w.constitution||institutionalProfile(w)!=='citizen-colony'?[]:Object.entries(farmClass).map(([kind,klass])=>({kind,klass,count:w.country.reduce((n,d)=>n+(d.households[kind]??0),0)})).filter(x=>x.count);
export const romeTravelDays=w=>w.options.constitutionRevision?wayDays(w):townOf(w.options.scenario)?.romeDays??(w.geography?.placeId==='ostia'?1:3);
/** A letter’s days to Rome in the sailing season. Every place has its own way; one without is an error, never a guess. */
const wayDays=w=>daysToRome(w,120);
/** Hands missing from the town while its voters are at Rome. Those from the farms are missed there, not here. */
export const comitiaLabor=w=>republicanGovernance(w)&&w.governance.comitia?.status==='away'?w.governance.comitia.members.reduce((n,m)=>n+(m.group===COUNTRY?0:m.count),0):0;
/** Day numbers of the first comitia whose notice falls on or after `day`: notice, departure, election (news day) and return. */
// The older rules used 1 March until 223. Governed openings use a May approximation below.
// Both use the Ides of March from 222 to 154 and 1 January from 153
// (Livy 22.1.4: Servilius enters office at Rome on the Ides of March 217; Per. 47 for the change of 153). The game
// year opens on 1 March, so a January entry falls in its
// eleventh month and names the consuls of the next year. Returns the game day on which the consuls of `year` enter.
// Before 222 the day was probably 1 May: the triumphs of the period fit it (C. Bennett, Ptolemaic Dynasty; Mommsen put the change between 233 and 217).
// Livy 8.20 names the Kalends of Quinctilis for the consuls of 329.
// News follows the completed civil day, 121 counting from 1 March.
export const consularEntry=(w,year)=>year===329?(w.startYearBCE-year)*360+121:year>222?(w.startYearBCE-year)*360+(w.options.constitutionRevision?61:1):year>153?(w.startYearBCE-year)*360+15:(w.startYearBCE-year-1)*360+301;
// Conventional Varronian dictator years. Do not summon a Roman
// electorate for a non-existent pair. Preserve earlier campaigns' journals.
const withoutPair = (w,y) => w.startYearBCE >= 328 && w.historyMode !== 'counterfactual' && DICTATOR_YEARS.includes(y);
/** The consular year whose consuls enter on `day`, if any. */
function consularYearOn(w,day){const g=w.startYearBCE-Math.floor(day/360);return [g,g-1].find(y=>!withoutPair(w,y)&&consularEntry(w,y)===day)??null;}
/** The consular year in office on `day` (the latest entry on or before it), or null before the first entry of the campaign. */
function consularYearAt(w,day){let y=w.startYearBCE+1;while(consularEntry(w,y-1)<=day)y--;if(withoutPair(w,y))y++;return consularEntry(w,y)<=day&&consularEntry(w,y)>openingDay(w)?y:null;}
/** How many consular entries the campaign has seen by `day` (at most the forty kept). */
function consularNews(w,day){const now=consularYearAt(w,day);if(now===null)return 0;let first=w.startYearBCE+1;while(consularEntry(w,first)<=openingDay(w))first--;const gaps=DICTATOR_YEARS.filter(y=>y<=first&&y>=now&&withoutPair(w,y)).length;return Math.min(40,first-now+1-gaps);}
export function comitiaCalendar(w,day){
 const travel=romeTravelDays(w);let year=w.startYearBCE;while(withoutPair(w,year)||consularEntry(w,year)<=day+travel+COMITIA_NOTICE)year--;
 const election=consularEntry(w,year);
 return {year,election,depart:election-travel-2,notice:election-travel-2-COMITIA_NOTICE,returns:election+travel+1};
}
function comitiaMembers(w,funded){
 const taken=new Map();let patrons=0,influence=0,clients=0;
 for(const g of w.society.groups){const c=censusClass(w,g);if(!c)continue;
  const q=Math.min(g.count,Math.floor(g.count*c.turnoutBp*(funded?15:10)/100000));if(!q)continue;
  taken.set(g.id,q);influence+=q*c.weight;if(c.id==='equites'||c.id==='prima')patrons+=q;}
 // Freed clients owe their patron attendance first; freeborn poor clients follow.
 const pool=w.society.groups.filter(g=>romanCitizens(g)&&g.cohort<3).sort((a,b)=>(b.legalCondition==='freed')-(a.legalCondition==='freed')||a.id.localeCompare(b.id));
 for(const g of pool){if(clients===patrons)break;const q=Math.min(patrons-clients,g.count-(taken.get(g.id)??0));if(q>0){taken.set(g.id,(taken.get(g.id)??0)+q);clients+=q;influence+=q;}}
 let country=0,room=0;
 for(const {klass:c,count} of countryCitizens(w)){
  const q=Math.min(count,Math.floor(count*c.turnoutBp*(funded?15:10)/100000));
  country+=q;influence+=q*c.weight;room+=count-q;if(c.id==='prima')patrons+=q;
 }
 const escorts=Math.min(patrons-clients,room);country+=escorts;clients+=escorts;influence+=escorts;
 const members=w.society.groups.filter(g=>taken.has(g.id)).map(g=>({group:g.id,count:taken.get(g.id)}));if(country)members.push({group:COUNTRY,count:country});
 return {members,count:members.reduce((n,m)=>n+m.count,0),clients,influence};
}
function advanceComitia(w,ctx){
 const g=w.governance,c=g.comitia;
 if(c?.status==='away'&&w.day===c.returns){c.status='returned';ctx.refresh();ctx.report('politics','Voters return from Rome',`${c.count} citizens are home from the comitia. ${c.influence>=comitiaFavour(w)?'The town\'s voters were seen and counted: the new consuls lighten its recruitment assessment.':'Their votes were lost among the centuries of Rome.'}`);return;}
 if(c?.status==='announced'&&w.day===c.depart){Object.assign(c,comitiaMembers(w,c.funded),{status:'away'});ctx.refresh();
  ctx.report('politics','Citizens set out for the comitia',`${c.count} heads of household walk to Rome to vote for the consuls, ${c.clients} of them clients escorting their patrons. Their work waits ${c.returns-c.depart} days.`,'significant');return;}
 const next=comitiaCalendar(w,w.day);
 // Citizens serving overseas (a garrison in Spain) cannot walk to Rome for the vote.
 if(w.day===next.notice&&(!c||c.status==='returned')&&townOf(w.options.scenario)?.italy!==false&&w.society.groups.some(romanCitizens)){
  g.comitia={year:next.year,notice:next.notice,depart:next.depart,election:next.election,returns:next.returns,status:'announced',funded:false,members:[],count:0,clients:0,influence:0};
  ctx.report('politics','Comitia called at Rome',`The consuls' elections will be held at Rome. Roman citizens who mean to vote must leave in ${COMITIA_NOTICE} days; the town may pay the journey of poorer voters.`,'significant');
 }
}
export const serviceGroupLocked=(w,id)=>republicanGovernance(w)&&w.governance.cohorts.some(c=>c.status==='away'&&c.members.some(m=>m.group===id));
function membersFor(w,count){
 let left=count;const members=[];
 for(const g of eligibleGroups(w)){const q=Math.min(left,Math.floor(g.count*55/100));if(q){members.push({group:g.id,count:q});left-=q;}if(!left)break;}
 return {members,left};
}
export function plannedDilectus(w){
 const demand=w.governance.romeDemandBp*(w.logistics?.strategic.militaryDemandBp??10000)/10000;
 const target=Math.min(w.baseLabor,Math.max(12,Math.floor(w.baseLabor*demand/50000)));
 const capacity=eligibleGroups(w).reduce((n,g)=>n+Math.floor(g.count*55/100),0);
 return Math.min(target,capacity);
}
export function governanceLevyIssue(w,accept){
 if(!republicanGovernance(w))return null;
 if(!w.authority.levy)return {ok:false,code:'AUTHORITY',message:'Recruitment is administered by an office with the relevant civic jurisdiction.'};
 if(accept&&w.activeLevy)return {ok:false,code:'SERVICE',message:'The current service cohort completes its recorded absence before another departure.'};
 if(accept&&!plannedDilectus(w))return {ok:false,code:'ELIGIBILITY',message:'The service register has no eligible freeborn contingent available.'};
 return null;
}
function appendCohort(w,count,provisions,depart,returns){
 const {members,left}=membersFor(w,count);if(left)throw new Error('Service contingent exceeds eligible household register');
 const g=w.governance;
 g.cohorts.push({id:'service-'+g.nextCohort++,status:'away',depart,returns,returned:null,count,members,provisions,remaining:provisions});
 if(g.cohorts.length>40)g.cohorts.shift();
}
export function initializeGovernance(w){
 if(!republicanGovernance(w))return;
 w.governance={version:1,institution:institutionalProfile(w),readinessUntil:0,nextCohort:0,cohorts:[],romeDemandBp:10000,rome:[],lastRomeYear:null,comitia:null};
 if(w.activeLevy&&w.options.constitutionRevision)w.activeLevy=Math.min(w.activeLevy,eligibleGroups(w).reduce((n,g)=>n+Math.floor(g.count*55/100),0));
 if(w.activeLevy){const e=w.queue.find(e=>e.type==='returnLevy');appendCohort(w,w.activeLevy,0,w.day,e.day);}
}
export function departDilectus(w,ctx){
 const count=plannedDilectus(w);appendCohort(w,count,200,w.day,w.day+180);
 w.activeLevy=count;w.stats.levied+=count;w.grain-=200;w.stats.grainLedger.aid+=200;w.stats.grainExported+=200;
 ctx.schedule(w.day+180,0,'returnLevy');
 ctx.report('politics','A service cohort departs',`${count} registered workers leave on dilectus with a 200-grain contribution. Their households retain their civic accounts; their labor returns in 180 game days.`, 'urgent');
}
/** Rome lets half the men go home early: each household gets its share back, and the register keeps those who stay. */
export function halveService(w){
 for(const c of w.governance.cohorts)if(c.status==='away'){
  c.members=c.members.map(m=>({group:m.group,count:Math.ceil(m.count/2)}));c.count=c.members.reduce((n,m)=>n+m.count,0);
 }
 w.activeLevy=w.governance.cohorts.reduce((n,c)=>c.status==='away'?n+c.count:n,0);
}
export function returnDilectus(w,ctx){
 for(const c of w.governance.cohorts)if(c.status==='away'&&c.returns<=w.day){c.status='returned';c.returned=w.day;c.remaining=0;}
 w.activeLevy=w.governance.cohorts.filter(c=>c.status==='away').reduce((n,c)=>n+c.count,0);
 ctx.refresh();ctx.report('politics','Service cohort returns','The registered contingent resumes local work. Its finite departing contribution has been used during the abstract service period.');
}
export function advanceGovernance(w,ctx){
 if(!republicanGovernance(w))return;
 const g=w.governance;
 for(const c of g.cohorts)if(c.status==='away')c.remaining=c.provisions-Math.floor(c.provisions*Math.min(w.day-c.depart,c.returns-c.depart)/(c.returns-c.depart));
 advanceComitia(w,ctx);
 // The consuls enter office on the day of their year (consularEntry); the town's vote is cast that day.
 const year=consularYearOn(w,w.day);if(year===null)return;
 const recorded=consuls(w,year);
 const choice=keyedRandom(w.seed,'consular-administration',year)%2;
 const names=recorded?[...recorded]:[];
 const kind=recorded?'recorded-result':w.historyMode==='counterfactual'?'counterfactual-play':'grounded-play';
 // Local demand is explicitly authored in every mode, even when names are recorded.
 const influence=g.comitia?.election===w.day?g.comitia.influence:0;
 g.romeDemandBp=(choice?12000:10000)-(influence>=comitiaFavour(w)?1000:0);g.lastRomeYear=year;
 g.rome.push({year,day:w.day,kind,names,demandBp:g.romeDemandBp,influence});if(g.rome.length>40)g.rome.shift();
 ctx.report('politics','New consuls at Rome',`${names.length?`${names.join(' and ')} take${names.length>1?'':'s'} office`:'The new consuls take office'}${choice?' and press the towns hard for men':''}. The town\'s recruitment assessment stands at ${g.romeDemandBp/100}% of its base.`,'significant');
}
export function governanceSyntax(c,w){
 const keys=Object.keys(c??{}).length;
 return ['governance.readiness','governance.comitia'].includes(c?.type)&&(keys===1||keys===2&&!!w?.constitution&&c.type==='governance.comitia'&&c.fund==='family');
}
export function validateGovernanceCommand(w,c){
 if(!governanceSyntax(c,w))return {ok:false,code:'MALFORMED',message:'Choose a recognized civic administration action.'};
 if(!republicanGovernance(w))return {ok:false,code:'REVISION',message:'This campaign retains its original administration rules.'};
 if(c.type==='governance.comitia'){
  if(w.governance.comitia?.status!=='announced')return {ok:false,code:'COMITIA',message:'No comitia at Rome has been called.'};
  if(w.governance.comitia.funded)return {ok:false,code:'COMITIA',message:'The town already pays this journey.'};
  if(!w.authority.spend)return {ok:false,code:'AUTHORITY',message:'Paying voters\' journeys requires spending powers.'};
  if(w.treasury<COMITIA_COST)return {ok:false,code:'RESOURCES',message:`The journey costs ${COMITIA_COST} coins.`};
  return {ok:true};
 }
 if(!w.authority.construct||!w.authority.spend)return {ok:false,code:'AUTHORITY',message:'Readiness funding requires civic works and spending powers.'};
 if(w.governance.readinessUntil>w.day)return {ok:false,code:'READINESS',message:'The funded civic readiness period is already running.'};
 if(w.treasury<40||w.grain<24||w.labor<6)return {ok:false,code:'RESOURCES',message:'A civic readiness period needs 40 coins, 24 grain and six local workers.'};
 return {ok:true};
}
export function executeGovernanceCommand(w,c,ctx){
 const r=validateGovernanceCommand(w,c);if(!r.ok)return r;
 if(c.type==='governance.comitia'){w.treasury-=COMITIA_COST;w.governance.comitia.funded=true;ctx.report('politics',c.fund==='family'?'Your house pays the journey to Rome':'The town pays the journey to Rome',`${COMITIA_COST} coins feed and lodge poorer citizens on the road: half as many again will vote.`);return {ok:true};}
 w.treasury-=40;ctx.releaseGrain(24);w.governance.readinessUntil=w.day+30;ctx.refresh();
 ctx.report('administration','Civic readiness funded','Six workers maintain the civic register, inspect public stores and coordinate local watch duties for thirty days. Forty coins fund administration; 24 existing public grain reach household stores. This is an abstract civic service, with no battlefield orders.');
 return {ok:true};
}
export function validateGovernance(w,check){
 if(!republicanGovernance(w)){check(!Object.hasOwn(w,'governance'),'governance revision');return;}
 const g=w.governance;
 const record=(v,keys)=>check(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(' ')===keys.split(' ').sort().join(' '),'governance record');
 const integer=(n,min=0,max=1000000000)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
 record(g,'version institution readinessUntil nextCohort cohorts romeDemandBp rome lastRomeYear comitia');
 check(g.version===1&&g.institution===institutionalProfile(w)&&integer(g.readinessUntil,0,w.day+30)&&integer(g.nextCohort),'governance identity');
 check(Array.isArray(g.cohorts)&&g.cohorts.length===Math.min(40,g.nextCohort)&&Array.isArray(g.rome)&&g.rome.length===consularNews(w,w.day),'governance bounds');
 const ids=new Set();let away=0;
 for(const c of g.cohorts){
  record(c,'id status depart returns returned count members provisions remaining');
  check(typeof c.id==='string'&&/^service-\d+$/.test(c.id)&&integer(Number(c.id.slice(8)),0,g.nextCohort-1)&&!ids.has(c.id),'service identity');ids.add(c.id);
  check(integer(c.depart,0,w.day)&&c.returns===c.depart+180&&integer(c.count,1,1000000)&&[0,200].includes(c.provisions)&&integer(c.remaining,0,c.provisions),'service accounts');
  check(['away','returned'].includes(c.status)&&Array.isArray(c.members)&&c.members.length>0&&c.members.length<=128,'service status');
  const groups=new Set();let count=0;
  for(const m of c.members){record(m,'group count');check(typeof m.group==='string'&&/^g\d+$/.test(m.group)&&!groups.has(m.group)&&integer(m.count,1,1000000),'service member');groups.add(m.group);count+=m.count;
   if(c.status==='away'){const household=w.society.groups.find(h=>h.id===m.group);check(household&&eligibleGroups(w).some(h=>h.id===m.group)&&m.count<=household.count,'service household');}
  }
  check(count===c.count,'service count');
  if(c.status==='away'){away+=c.count;check(c.returned===null&&c.returns>w.day&&c.remaining===c.provisions-Math.floor(c.provisions*(w.day-c.depart)/180),'service timer');check(w.queue.filter(e=>e.type==='returnLevy'&&e.day===c.returns).length===1,'service return event');}
  else check(c.returned===c.returns&&c.returned<=w.day&&c.remaining===0,'returned service');
 }
 check(away===w.activeLevy&&g.cohorts.filter(c=>c.status==='away').length<=1,'tracked active service');
 let previous=-1;
 for(const r of g.rome){record(r,'year day kind names demandBp influence');check(integer(r.day,1,w.day)&&r.day>previous&&consularYearOn(w,r.day)===r.year,'consular calendar');previous=r.day;
  check(['recorded-result','grounded-play','counterfactual-play'].includes(r.kind)&&Array.isArray(r.names)&&r.names.length<=2&&r.names.every(n=>typeof n==='string'&&n.length<120)&&integer(r.influence),'consular record');
  const recorded=consuls(w,r.year);check(r.kind===(recorded?'recorded-result':w.historyMode==='counterfactual'?'counterfactual-play':'grounded-play'),'consular evidence mode');
  const choice=keyedRandom(w.seed,'consular-administration',r.year)%2;
  const expected=recorded||[];
  check(JSON.stringify(r.names)===JSON.stringify(expected)&&r.demandBp===(choice?12000:10000)-(r.influence>=comitiaFavour(w)?1000:0),'consular names and modeled demand');
 }
 const c=g.comitia;
 if(c!==null){
  record(c,'year notice depart election returns status funded members count clients influence');
  const cal=comitiaCalendar(w,c.notice);
  check(c.notice===cal.notice&&c.depart===cal.depart&&c.election===cal.election&&c.returns===cal.returns&&c.year===consularYearOn(w,c.election)&&typeof c.funded==='boolean','comitia calendar');
  check(c.status==='announced'?w.day>=c.notice&&w.day<c.depart&&!c.members.length&&!c.count&&!c.clients&&!c.influence:c.status==='away'?w.day>=c.depart&&w.day<c.returns:c.status==='returned'&&w.day>=c.returns,'comitia status');
  check(Array.isArray(c.members)&&c.members.length<=128&&integer(c.count)&&integer(c.clients,0,c.count)&&integer(c.influence,0,CENSUS_CLASSES[0].weight*c.count)&&c.members.reduce((n,m)=>n+m.count,0)===c.count,'comitia voters');
  // Households may merge or shrink while their voters are on the road; the roll keeps its departure record.
  const seen=new Set();for(const m of c.members){record(m,'group count');check(typeof m.group==='string'&&(/^g\d+$/.test(m.group)||!!w.constitution&&m.group===COUNTRY)&&!seen.has(m.group)&&integer(m.count,1,1000000),'comitia member');seen.add(m.group);}
 }
 const last=g.rome.at(-1);check(g.lastRomeYear===(last?.year??null)&&g.romeDemandBp===(last?.demandBp??10000),'consular current assessment');
 {const now=consularYearAt(w,w.day);check(now===null?g.rome.length===0:!!last&&last.year===now,'consular news coverage');}
}
