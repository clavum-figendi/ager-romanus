import { latest } from './civic-year.js';
import {expiryTerms} from './civic-costs.js';
import {institutionalProfile} from './republican-governance.js';
// Persistent members of the simulated population. The economic actors remain
// groups. Rounds at the scales divide their actual consumption among homes.
export function beginRoll(w){
 w.civic.roll={next:1,homes:[],pleas:[],notes:[],market:[],vital:[]};
 syncHomes(w);
}
import {engineOf} from './engine.js';
import bytes from './wasm/households.js';
import {builtTiles} from './built.js';
import {keyedRandom} from './kernel.js';
import {NATIVE,familyName,homeName,inPublic,singleNames,slaveName,tongueName} from './onomastics.js';
// Only transfer households on changes to the population or a distribution.
// A snapshot is invalidated by turnover and never retained by saves or clones.
const balanced = new WeakMap();
let engine;
export const householdCore = () => engine ??= engineOf(bytes, 'households');
function census(w, mode, extra, stratum=0, births=0, deaths=0) {
  householdCore();
  const r=w.civic.roll, groups=w.society.groups.slice(), ids=new Map(groups.map((g,i)=>[g.id,i]));
  let size=5+extra.length;
  for(const h of r.homes){
    // A merged group has already left the census. Its remaining residents
    // still belong to their cohort and may move to another group.
    if(!ids.has(h.group)){
      ids.set(h.group,groups.length);
      groups.push({id:h.group,count:0,cohort:h.stratum});
    }
    size+=4+3*h.people.length;
  }
  size+=groups.length*2;
  const ptr=engine.buffer(size), input=new Int32Array(engine.memory.buffer,ptr,size);
  input.set([r.next,w.day,w.seed,groups.length,r.homes.length]);
  let i=5;
  for(const g of groups){input[i++]=g.cohort;input[i++]=g.count;}
  for(const h of r.homes){
    input[i++]=h.id;input[i++]=ids.get(h.group);input[i++]=h.tile??-1;input[i++]=h.people.length;
    for(const p of h.people){input[i++]=p[0];input[i++]=p[1];input[i++]=p[2]??0;}
  }
  input.set(extra,i);
  const offset=engine.census(mode,stratum,births,deaths);
  const out=new Int32Array(engine.memory.buffer,offset);
  if(mode===2)return out;
  i=3;
  const person=()=>{const id=out[i++]>>>0,since=out[i++];return out[i++]?[id,since,1]:[id,since];};
  r.next=out[0]>>>0;
  const homes=new Array(out[1]);
  for(let j=0;j<homes.length;j++){
    const id=out[i++]>>>0,g=groups[out[i++]],tile=out[i++],people=new Array(out[i++]);
    for(let k=0;k<people.length;k++)people[k]=person();
    homes[j]={id,group:g.id,stratum:g.cohort,people,tile:tile<0?null:tile};
  }
  r.homes=homes;
  for(let j=0;j<out[2];j++)r.vital.push({day:w.day,home:out[i++]>>>0,name:identity(w,person()).name,born:!!out[i++]});
}
export function familyChanges(w,stratum,births,deaths){
  const r=w.civic?.roll;
  if(!r||!(births||deaths))return;
  census(w,1,[],stratum,births,deaths);
  r.vital=r.vital.filter(v=>w.day-v.day<720);
}
/** Since civic-v3 a grown man, where the house has one, answers for it at the scales and before the council. */
export const reformed=w=>latest(w.options.civicRevision);
const head=(w,h)=>{
 const grown=h.people.filter(p=>!minor(w,p));
 const p=(reformed(w)&&grown.find(p=>p[0]%2))||grown[0]||h.people[0];
 return {...identity(w,p),name:calledIn(w,p,h)+' · '+p[0]};
};
/** Days after a ruling on which a household recalls it. The quarterly disputes are recalled once. */
export const recalls=(w,kind)=>reformed(w)&&kind.startsWith('household-')?[360]:[360,720];
export const minor=(w,p)=>p[2]===1&&w.day-p[1]<15*360;
export function syncHomes(w){
  const r=w.civic?.roll;
  if(!r)return;
  const groups=w.society.groups, known=balanced.get(r.homes);
  if(known&&known.length===groups.length){
    let i=0;
    while(i<groups.length&&known[i].id===groups[i].id&&known[i].count===groups[i].count)i++;
    if(i===groups.length)return;
  }
  const dwellings=[];
  for(const t of builtTiles(w))if(t.building.type==='housing'&&t.building.progress===100)dwellings.push(t.id);
  census(w,0,dwellings);
  balanced.set(r.homes,groups.map(g=>({id:g.id,count:g.count})));
}
const latin=[['Aelia','Livia','Tertia','Quarta','Vibia','Fausta','Prima','Secunda','Marcia','Gaia','Tullia'],['Dama','Felix','Lucius','Titus','Sextus','Gaius','Publius','Quintus','Marcus','Aulus','Statius']];
const greek=[['Thais','Daphne','Myrto','Philista','Niko','Kleio'],['Dion','Agathon','Menon','Hermon','Glaukon','Damon']];
/** What somebody is called, without the number by which the roll tells two of the same name apart. */
export const givenName=name=>name.replace(/ · \d+$/,'');
const GREEK=/corinth|sinope|agyr|paestum|copia|buthrotum/,placeOf=w=>w.geography?.placeId??'';
const draws=(w,id,what='resident')=>(key,n)=>keyedRandom(w.seed??0,what,placeOf(w),key,id)%n;
/** Whether a resident has one name, as Greeks have: all of a Greek city under a governor, and some of the towns where Greeks were at home. */
const single=(w,id)=>institutionalProfile(w)==='provincial-city'||GREEK.test(w.options.scenario)&&id%3>0;
/** Who a resident is, by the number on the roll. The name is what he is called at home; the few of the short lists are those of towns without a constitution. */
export function identity(w,[id,since,born]){
 const female=id%2===0,sex=female?'f':'m';let name;
 if(w.constitution){
  const list=single(w,id)&&singleNames('greek',placeOf(w),sex);
  name=list?list[draws(w,id)('name',list.length)]:homeName(placeOf(w),draws(w,id),sex);
 }else{const names=(GREEK.test(w.options.scenario)&&id%3?greek:latin)[+!female];name=names[(id*37+(w.seed>>>0))%names.length];}
 return {id,since,female,born:!!born,name:name+' · '+id};
}
/** The family name of a house on the roll, or an empty string where its people have none. */
export const familyIn=(w,h)=>!w.constitution||institutionalProfile(w)==='provincial-city'||groupOf(w,h)?.legalCondition==='enslaved'?'':familyName(placeOf(w),draws(w,h.id,'house-of'));
const groupOf=(w,h)=>w.society.groups.find(g=>g.id===h.group);
/** What is spoken in his house: Greek in a Greek city, the tongue of the earlier inhabitants among those without citizenship, and Latin otherwise. */
export const tongueAt=(w,h)=>!w.constitution?'latin':institutionalProfile(w)==='provincial-city'?'greek':groupOf(w,h)?.citizenship==='peregrine'?NATIVE[placeOf(w)]??'latin':'latin';
/** What a resident answers to outside his house: his own name with the family’s; a freedman’s third name; one name only for a slave, a Greek or a foreigner. */
export function calledIn(w,p,h){
 const {name,female}=identity(w,p),plain=givenName(name),sex=female?'f':'m',g=groupOf(w,h),draw=draws(w,p[0]);
 if(!w.constitution||single(w,p[0]))return plain;
 if(g?.legalCondition==='enslaved')return slaveName(w.startYearBCE,draw,sex);
 if(g?.citizenship==='peregrine')return tongueName(NATIVE[placeOf(w)]??'oscan',placeOf(w),draw,sex);
 const full=inPublic(plain,familyIn(w,h),sex);return g?.legalCondition==='freed'&&full.split(' ').length<3?full+' '+slaveName(0,draw,sex):full;
}
export function weigh(w,meals){
 const r=w.civic?.roll;
 if(!r)return;
 syncHomes(w);
 const rows=[],byGroup=new Map();
 for(const m of meals)if(m.need){
   rows.push(w.society.groups.findIndex(g=>g.id===m.g.id),m.fed,m.borrowed);
   byGroup.set(m.g.id,m);
 }
 const out=census(w,2,rows);
 r.market=[];
 for(let i=1;i<out[0];i+=4){
   const h=r.homes[out[i]],{cut,limited}=byGroup.get(h.group),need=h.people.length*3,fed=out[i+2];
   r.market.push({id:h.id,group:h.group,day:w.day,need,fed,loan:out[i+3],
    name:calledIn(w,h.people[out[i+1]],h)+' · '+h.people[out[i+1]][0],why:fed===need?'':cut?'No cart or market within reach':limited?'No saleable grain above seed':'Household cash and credit exhausted'});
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
 if(w.constitution)return givenName(p.name)+' speaks for '+['the poorer families','the owners of land','those who keep the rites'][p.faction]+'.'+(l&&l.answer!=='No reply'?' The last time they came, the answer was: “'+l.answer+'”.':'');
 return givenName(p.name)+' of house '+p.home+' speaks for the '+w.factions[p.faction].name[0].toLowerCase()+w.factions[p.faction].name.slice(1)+'. '+(l?'Last time you recorded “'+l.answer+'”. ':'')+'The delegation recalls your reply for '+(recalls(w,d.kind).length>1?'two years':'a year')+'.'+(['harvest','woodland'].includes(d.kind)?' Rescinding the policy before review costs 1 support instead.':'');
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
  ctx.report('politics',(reformed(w)?givenName(p.name)+' of house '+p.home:p.name)+' remembers the hearing',p.title+' · '+p.answer+'. '+(reversed?'You reversed the order. ':'')+f.name+' support '+before+' → '+f.support+'.');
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
