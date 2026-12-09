import {clamp,keyedRandom} from './kernel.js';
import {newContracts} from './contracts.js';

const getGroup=(w,id)=>w.society.groups.find(g=>g.id===id);
const playerGroup=w=>getGroup(w,w.society.actors.find(a=>a.id===w.society.player).group);
const network=(w,id)=>w.society.religion.networks.find(n=>n.id===id);
const fail=(code,message)=>({ok:false,code,message});
export function createReligion(groups,day){
 const networks=[
  {id:'domestic',kind:'domestic',name:'Household observances',leader:'aelia',members:groups.map(g=>g.id),food:12,money:8,days:1,work:4,visitors:0},
  {id:'civic',kind:'civic',name:'Civic gathering',leader:'valeria',members:groups.map(g=>g.id),food:120,money:100,days:3,work:12,visitors:3},
  {id:'sanctuary',kind:'sanctuary',name:'Local sanctuary',leader:'marcius',members:['g0','g1','g3'],food:60,money:40,days:2,work:8,visitors:6},
  {id:'association',kind:'association',name:'Artisan burial and dining association',leader:'terentia',members:['g1','g2'],food:30,money:20,days:1,work:5,visitors:1}
 ];
 for(const g of groups)g.networks=networks.filter(n=>n.members.includes(g.id)).map(n=>n.id);
 return {networks,calendar:networks.map((n,i)=>({network:n.id,day:[12,90,180,270][i],enabled:false,source:i===1?'public':'owned',lastYear:-1})),workUntil:day,workLost:0,lastRitual:-360,visitors:[],observables:[]};
}
function ownedGrain(w,g){
 return g.inventory+w.estates.filter(e=>w.society.tenures.find(t=>t.estate===e.id)?.owner===g.id).reduce((n,e)=>n+e.grain,0);
}
function withdraw(w,source,q){
 if(source==='public'){w.grain-=q;return;}
 const g=playerGroup(w),take=Math.min(q,g.inventory);g.inventory-=take;q-=take;
 for(const e of w.estates.filter(e=>w.society.tenures.find(t=>t.estate===e.id)?.owner===g.id)){
  const n=Math.min(q,e.grain);e.grain-=n;q-=n;if(!q)break;
 }
 if(q)throw new Error('Private grain overdraft');
}
export function validateReligious(w,c){
 if(!['public','owned'].includes(c.source))return fail('SOURCE','Choose public stores or the player family’s owned grain.');
 if(c.source==='public'&&!w.authority.spend)return fail('AUTHORITY','Your office cannot spend public resources.');
 const payer=playerGroup(w);
 if(c.type==='society.charity'){
  if(!getGroup(w,c.group)||!Number.isSafeInteger(c.quantity)||c.quantity<1||c.quantity>1000000000)return fail('GRAIN','Choose a real group and a bounded grain quantity.');
  if((c.source==='public'?w.grain:ownedGrain(w,payer))<c.quantity)return fail('GRAIN','The donor does not own enough grain.');
  return {ok:true};
 }
 const n=network(w,c.network);
 if(!n)return fail('NETWORK','Unknown religious network.');
 if(c.source==='public'&&!w.authority.ritual)return fail('AUTHORITY','Your office has no civic ritual powers.');
 if(c.type==='society.calendar')return typeof c.enabled==='boolean'?{ok:true}:fail('MALFORMED','Calendar enabled requires a boolean.');
 if(w.day-w.society.religion.lastRitual<7)return fail('CALENDAR','A community gathering was held in the last seven days.');
 if(!w.map.tiles.some(t=>t.owner==='sacred'&&t.building?.progress===100&&(t.building.condition??100)>=25)&&['civic','sanctuary'].includes(n.kind))return fail('SANCTUARY','The gathering needs a functioning sanctuary.');
 if((c.source==='public'?w.grain:ownedGrain(w,payer))<n.food||(c.source==='public'?w.treasury:payer.wealth)<n.money)return fail('RESOURCES','Ritual food and service payments must be covered before gathering.');
 return {ok:true};
}
function visitors(w,n,day,ctx){
 if(!n.visitors)return;
 const neighbors=w.neighbors.filter(x=>x.grain>0&&x.wealth>0).sort((a,b)=>a.id-b.id);
 if(!neighbors.length)return;
 const other=neighbors[keyedRandom(w.seed,'visitors',n.id,day)%neighbors.length],buyer=playerGroup(w);
 let quantity=Math.min(other.grain,n.visitors*4,Math.floor(buyer.wealth*100/Math.max(1,other.price)));
 let cost=Math.ceil(quantity*other.price/100);
 if(newContracts(w)){
  // Visiting delegations arrange a normal private import, not carried grain
  // conjured from a remote warehouse at the instant a ritual is commissioned.
  const trade=quantity>0?ctx.visitorTrade?.(other.id,quantity,buyer):null;
  quantity=trade?.quantity??0;cost=trade?.cost??0;
 }else{other.grain-=quantity;buyer.inventory+=quantity;buyer.wealth-=cost;other.wealth+=cost;}
 w.society.ledger.visitorGrain+=quantity;w.society.ledger.visitorMoney+=cost;
 const relation=w.society.relations.find(r=>r.neighbor===other.id);
 relation.ritual=clamp(relation.ritual+4,0,100);relation.commerce=clamp(relation.commerce+2,0,100);
 relation.memories.push({day,kind:'visit',network:n.id,grain:quantity});if(relation.memories.length>32)relation.memories.shift();
 w.society.religion.visitors.push({neighbor:other.id,people:n.visitors,arrived:day,depart:day+n.days,labor:Math.floor(n.visitors/2)});
 if(newContracts(w))ctx.report?.('region','Visitors arrange grain transport',other.name+' visitors contract '+quantity+' grain for '+cost+' coins including freight; private estate credit waits for convoy arrival. Temporary workers leave after the gathering.');
 else ctx.report?.('region','Visitors bring grain and labor',other.name+' visitors exchange '+quantity+' grain for '+cost+' coins; temporary workers leave after the gathering.');
}
function ritual(w,c,ctx,remember){
 const n=network(w,c.network),r=w.society.religion,payer=playerGroup(w);
 withdraw(w,c.source,n.food);
 if(c.source==='public'){w.treasury-=n.money;w.stats.grainLedger.festivals+=n.food;}else payer.wealth-=n.money;
 // Payments purchase real services, not a vanished universal favor currency.
 const service=w.society.groups.find(g=>g.cohort===2);service.wealth+=n.money;
 w.stats.consumed+=n.food;w.society.ledger.ritualFood+=n.food;w.society.ledger.ritualMoney+=n.money;
 r.lastRitual=w.day;r.workUntil=Math.max(r.workUntil,w.day+n.days);r.workLost+=n.work*n.days;r.activeWork=n.work;
 visitors(w,n,w.day,ctx);
 w.society.dailyLaborDelta=-n.work+r.visitors.reduce((n,v)=>n+v.labor,0);
 const priest=w.society.actors.find(a=>a.id===n.leader);priest.legitimacy=clamp(priest.legitimacy+2,0,100);
 remember(w,'ritual',n.name+': food consumed, services paid and work paused.',[n.leader]);
 ctx.report?.('religion',n.name,n.food+' grain consumed; '+n.money+' paid for services; '+n.work+' workers pause for '+n.days+' days.','significant');
}
export function executeReligious(w,c,ctx,remember){
 if(c.type==='society.calendar'){
  const entry=w.society.religion.calendar.find(x=>x.network===c.network);entry.enabled=c.enabled;entry.source=c.source;
  remember(w,'calendar',c.network+' calendar '+(c.enabled?'funded':'suspended'),[]);return;
 }
 if(c.type==='society.charity'){
  withdraw(w,c.source,c.quantity);getGroup(w,c.group).inventory+=c.quantity;
  if(c.source==='public')w.stats.grainLedger.releases+=c.quantity;
  w.society.ledger.charity+=c.quantity;
  remember(w,'charity',c.quantity+' existing grain transferred from '+c.source,[c.group]);
  ctx.report?.('religion','Charitable grain delivered',c.quantity+' grain now belongs to '+getGroup(w,c.group).name+'.');return;
 }
 ritual(w,c,ctx,remember);
}
export function advanceReligion(w,day,ctx,remember){
 const r=w.society.religion;
 r.visitors=r.visitors.filter(v=>v.depart>day);
 for(const entry of r.calendar){
  const year=Math.floor((day-1)/360),date=(day-1)%360+1;
  if(!entry.enabled||entry.day!==date||entry.lastYear===year)continue;
  entry.lastYear=year;
  const c={type:'society.ritual',network:entry.network,source:entry.source},valid=validateReligious(w,c);
  if(valid.ok)ritual(w,c,ctx,remember);
  else {remember(w,'ritualDeferred',entry.network+': '+valid.message,[]);ctx.report?.('religion','Gathering deferred',valid.message);}
 }
 if(day%120===0){
  const sign=['an unusual bird flight','a damaged offering vessel','distant thunder'][keyedRandom(w.seed,'observable',day)%3];
  const observation={day,source:'sanctuary attendant',description:sign,interpretations:['ordinary occurrence','possible prodigy requiring discussion']};
  r.observables.push(observation);if(r.observables.length>24)r.observables.shift();
  ctx.report?.('religion','An ambiguous report',sign+' is reported; witnesses disagree about its meaning. No supernatural outcome is inferred.');
 }
 w.society.dailyLaborDelta=(r.workUntil>day?-(r.activeWork??0):0)+r.visitors.reduce((n,v)=>n+v.labor,0);
}
