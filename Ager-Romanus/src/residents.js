import { latest } from './civic-year.js';
import {expiryTerms} from './civic-costs.js';
import {institutionalProfile} from './republican-governance.js';
// Persistent members of the simulated population. The economic actors remain
// groups. Rounds at the scales divide their actual consumption among homes.
export function beginRoll(w){
 w.civic.roll={next:1,homes:[],pleas:[],notes:[],market:[],vital:[]};
 syncHomes(w);
}
// Record turnover before the monthly census nets births against deaths.
// The cohort ledger supplies totals. The choice of individuals is illustrative.
function draw(w,stratum,index,salt,count){
 // Mix the month before taking a remainder. Using the day directly would
 // repeatedly select the same household in strata divisible by thirty.
 let n=Math.imul(w.day^w.seed,2654435761)^Math.imul(index+1,1597334677)^Math.imul(stratum+salt,2246822519);
 n=Math.imul(n^(n>>>16),3266489917);
 return ((n^(n>>>13))>>>0)%count;
}
export function familyChanges(w,stratum,births,deaths){
 const r=w.civic?.roll;
 if(!r||!(births||deaths))return;
 const homes=r.homes.filter(h=>h.stratum===stratum);
 const record=(h,p,born)=>r.vital.push({day:w.day,home:h.id,name:identity(w,p).name,born});
 for(let i=0;i<deaths;i++){
  const occupied=homes.filter(h=>h.people.length);
  if(!occupied.length)break;
  const h=occupied[draw(w,stratum,i,1,occupied.length)];
  const index=draw(w,stratum,i,6,h.people.length);
  record(h,h.people.splice(index,1)[0],false);
 }
 for(let i=0;i<births;i++){
  const open=homes.filter(h=>h.people.length&&h.people.length<6&&h.people.some(p=>!minor(w,p)));
  let h=open.length?open[draw(w,stratum,i,11,open.length)]:null;
  if(!h){
   const source=homes.find(t=>t.people.length>1);
   if(!source)break;
   h={...source,id:r.next++,people:[source.people.shift()]};
   homes.push(h);r.homes.push(h);
  }
  const baby=[r.next++,w.day,1];
  h.people.push(baby);record(h,baby,true);
 }
 r.homes=r.homes.filter(h=>h.people.length);
 r.vital=r.vital.filter(v=>w.day-v.day<720);
}
/** Since civic-v3 a grown man, where the house has one, answers for it at the scales and before the council. */
export const reformed=w=>latest(w.options.civicRevision);
const head=(w,h)=>{
 const grown=h.people.filter(p=>!minor(w,p));
 return identity(w,(reformed(w)&&grown.find(p=>p[0]%2))||grown[0]||h.people[0]);
};
/** Days after a ruling on which a household recalls it. The quarterly disputes are recalled once. */
export const recalls=(w,kind)=>reformed(w)&&kind.startsWith('household-')?[360]:[360,720];
export const minor=(w,p)=>p[2]===1&&w.day-p[1]<15*360;
export function syncHomes(w){
 const r=w.civic?.roll;
 if(!r)return;
 const gaps=new Map(w.society.groups.map(g=>[g.id,g.count]));
 for(const h of r.homes)gaps.set(h.group,(gaps.get(h.group)||0)-h.people.length);
 if(![...gaps.values()].some(Boolean))return;
 const pool=new Map();
 // Split and merge preserve residents within their original stratum.
 for(let i=r.homes.length-1;i>=0;i--){
  const h=r.homes[i];
  while(gaps.get(h.group)<0&&h.people.length){
   if(!pool.has(h.stratum))pool.set(h.stratum,[]);
   pool.get(h.stratum).push(h.people.pop());
   gaps.set(h.group,gaps.get(h.group)+1);
  }
 }
 r.homes=r.homes.filter(h=>h.people.length);
 const dwellings=w.map.tiles.filter(t=>t.building?.type==='housing'&&t.building.progress===100);
 for(const g of w.society.groups){
  let n=gaps.get(g.id);
  if(!n)continue;
  let h=r.homes.findLast(x=>x.group===g.id);
  while(n-->0){
   if(!h||h.people.length>=5){
    const id=r.next++;
    h={id,group:g.id,stratum:g.cohort,people:[],tile:dwellings[r.homes.length%dwellings.length]?.id??null};
    r.homes.push(h);
   }
   h.people.push(pool.get(g.cohort)?.pop()??[r.next++,w.day]);
  }
 }
}
const latin=[['Aelia','Livia','Tertia','Quarta','Vibia','Fausta','Prima','Secunda','Marcia','Gaia','Tullia'],['Dama','Felix','Lucius','Titus','Sextus','Gaius','Publius','Quintus','Marcus','Aulus','Statius']];
const greek=[['Thais','Daphne','Myrto','Philista','Niko','Kleio'],['Dion','Agathon','Menon','Hermon','Glaukon','Damon']];
/** A Greek city under a governor has Greek citizens. The names are common ones of Sicily, most of them borne by somebody in Cicero’s speeches against Verres. */
const sicilian=[['Philista','Nymphodora','Kleio','Aristoboule','Timo','Damarete','Lysis','Archippe','Zopyra','Megallis','Artemisia'],['Apollodoros','Sosippos','Philinos','Nymphodoros','Sostratos','Eubulidas','Artemidoros','Diokles','Herakleios','Philon','Dexon','Andron','Zosippos']];
export function identity(w,[id,since,born]){
 const bank=w.constitution&&institutionalProfile(w)==='provincial-city'?sicilian:/corinth|sinope|agyr|paestum/.test(w.options.scenario)&&id%3?greek:latin;
 const female=id%2===0;
 const names=bank[+!female],name=names[(id*37+(w.seed>>>0))%names.length];
 return {id,since,female,born:!!born,name:name+' · '+id};
}
export function weigh(w,meals){
 const r=w.civic?.roll;
 if(!r)return;
 syncHomes(w);
 r.market=[];
 for(const {g,need,fed,borrowed,limited,cut} of meals){
  if(!need)continue;
  const homes=r.homes.filter(h=>h.group===g.id);
  // A rotating start prevents the same last household always going hungry.
  const start=Math.floor(w.day/30)%homes.length;
  let left=fed%g.count,credit=borrowed,total=g.count;
  for(let i=0;i<homes.length;i++){
   const h=homes[(start+i)%homes.length],n=h.people.length;
   const extra=Math.min(n,left),q=Math.floor(fed/g.count)*n+extra;
   const loan=Math.ceil(credit*n/total);
   left-=extra;credit-=loan;total-=n;
   r.market.push({id:h.id,group:g.id,day:w.day,need:n*3,fed:q,loan,
    name:(reformed(w)?head(w,h):identity(w,h.people[0])).name,why:q===n*3?'':cut?'No cart or market within reach':limited?'No saleable grain above seed':'Household cash and credit exhausted'});
  }
 }
}
export function spokesman(w,d){
 const r=w.civic?.roll;
 if(!r)return;
 const last=r.pleas.findLast(p=>p.kind===d.kind);
 const faction=d.kind==='levy'?1:expiryTerms(d.kind)[0];
 const pool=r.homes.filter(h=>h.people.some(p=>!minor(w,p))&&h.stratum===[0,3,2][faction]&&w.society.groups.find(g=>g.id===h.group)?.legalCondition!=='enslaved');
 const key=Array.from(d.kind).reduce((s,c)=>s+c.charCodeAt(0),0);
 const affected=['debt','harvest'].includes(d.kind)&&r.market.find(m=>(m.fed<m.need||m.loan)&&pool.some(h=>h.id===m.id));
 const home=r.homes.find(h=>h.id===last?.home)??pool.find(h=>h.id===affected?.id)??pool[key%pool.length]??r.homes[0];
 if(!home)return;
 return {home:home.id,name:head(w,home).name,faction,last:last?.home===home.id?last:null};
}
export function testimony(w,d){
 const p=spokesman(w,d);
 if(!p)return '';
 const l=p.last;
 if(w.constitution)return p.name.replace(/ · \d+$/,'')+' speaks for '+['the poorer families','the owners of land','those who keep the rites'][p.faction]+'.'+(l&&l.answer!=='No reply'?' The last time they came, the answer was: “'+l.answer+'”.':'');
 return p.name.replace(/ · \d+$/,'')+' of house '+p.home+' speaks for the '+w.factions[p.faction].name[0].toLowerCase()+w.factions[p.faction].name.slice(1)+'. '+(l?'Last time you recorded “'+l.answer+'”. ':'')+'The delegation recalls your reply for '+(recalls(w,d.kind).length>1?'two years':'a year')+'.'+(['harvest','woodland'].includes(d.kind)?' Rescinding the policy before review costs 1 support instead.':'');
}
export function rememberHearing(w,kind,title,option){
 const choice=option?{id:1,label:option.name}:null;
 remember(w,{kind,title,choices:choice?[choice]:[]},choice?.id,option?Math.sign(option.people):undefined);
}
export function remember(w,d,choice,stance){
 const p=spokesman(w,d);
 if(!p)return;
 const option=d.choices.find(c=>c.id===choice);
 const mood=stance||(!option?-2:option===d.choices[0]?1:-1);
 w.civic.roll.pleas.push({kind:d.kind,title:d.title,name:p.name,home:p.home,faction:p.faction,answer:option?.label??'No reply',day:w.day,mood});
}
export function anniversaries(w,ctx){
 const r=w.civic?.roll;
 if(!r)return;
 for(const p of r.pleas){
  const elapsed=w.day-p.day;
  if(!recalls(w,p.kind).includes(elapsed))continue;
  const change=Math.sign(p.mood)*(elapsed===360?Math.abs(p.mood):1);
  // An endorsed policy can be withdrawn before its anniversary.
  const reversed=p.mood>0&&((p.kind==='harvest'&&!w.ration)||(p.kind==='woodland'&&!w.conserve));
  recallPlea(w,ctx,p,reversed?-1:change,reversed);
 }
 for(const note of r.notes){
  if(note.balance===0||note.due>w.day)continue;
  const paid=Math.min(note.balance,w.treasury);
  settleNote(w,ctx,note,paid,w.day===note.due?(note.balance>paid?-15:4):0,w.day===note.due||note.balance===paid);
 }
}
export function recallPlea(w,ctx,p,delta,reversed){
  const f=w.factions[p.faction];
  const before=f.support;
  f.support=Math.max(0,Math.min(100,before+delta));
  ctx.report('politics',(reformed(w)?p.name.replace(/ · \d+$/,'')+' of house '+p.home:p.name)+' remembers the hearing',p.title+' · '+p.answer+'. '+(reversed?'You reversed the order. ':'')+f.name+' support '+before+' → '+f.support+'.');
}
export function settleNote(w,ctx,note,paid,trust,report){
  const n=w.neighbors[note.neighbor];
  w.treasury-=paid;n.wealth+=paid;note.balance-=paid;w.stats.tradePaid+=paid;
  if(trust)n.trust=Math.max(0,Math.min(100,n.trust+trust));
  if(report)ctx.report('economy',note.balance?'Grain debt in arrears':'Grain debt settled',n.name+' received '+paid+' coins. Balance '+note.balance+'. Trust '+n.trust+'.','significant');
}
export function validateRoll(w,check,int,record){
 const r=w.civic.roll;
 record(r,'next homes pleas notes market vital');
 check(int(r.next,1)&&[r.homes,r.pleas,r.notes,r.market,r.vital].every(Array.isArray),'roll');
 const ids=new Set(),take=id=>{check(int(id,1,r.next-1)&&!ids.has(id),'duplicate resident');ids.add(id);};
 const counts=new Map(w.society.groups.map(g=>[g.id,g.count]));
 for(const h of r.homes){
  record(h,'id group stratum tile people');take(h.id);
  check(w.society.groups.some(g=>g.id===h.group&&g.cohort===h.stratum)&&(h.tile===null||int(h.tile,0,w.map.tiles.length-1))&&Array.isArray(h.people)&&int(h.people.length,1,6),'home');
  counts.set(h.group,counts.get(h.group)-h.people.length);
  for(const p of h.people){check(Array.isArray(p)&&(p.length===2||p.length===3&&p[2]===1)&&int(p[1],0,w.day),'arrival');take(p[0]);}
 }
 check([...counts.values()].every(n=>n===0),'resident count');
 const label=s=>typeof s==='string'&&s.length<=512;
 for(const v of r.vital){
  record(v,'day home name born');
  check(int(v.day,0,w.day)&&int(v.home,1,r.next-1)&&label(v.name)&&typeof v.born==='boolean','family record');
 }
 const seen=new Set();
 for(const m of r.market){
  record(m,'id group day need fed loan name why');
  check(!seen.has(m.id)&&int(m.id,1,r.next-1)&&int(m.day,0,w.day)&&int(m.need,1,18)&&int(m.fed,0,m.need)&&int(m.loan,0)&&[m.name,m.group,m.why].every(label),'market roll');
  seen.add(m.id);
 }
 for(const p of r.pleas){
  record(p,'kind title name home faction answer day mood');
  check([p.kind,p.title,p.name,p.answer].every(label)&&int(p.home,1,r.next-1)&&int(p.day,0,w.day)&&int(p.faction,0,2)&&[-2,-1,1].includes(p.mood),'petitioner');
 }
 for(const n of r.notes){
  record(n,'neighbor due amount balance');
  check(int(n.neighbor,0,3)&&int(n.amount,1)&&int(n.balance,0,n.amount)&&int(n.due,60,w.day+60),'grain debt');
 }
}
