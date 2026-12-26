// Optional civic orders. Decisions and patrols are read back from the journal,
// so loading a campaign does not invent new timers or issue another payment.
import {rememberHearing} from './residents.js';
import {foodSummary} from './food-summary.js';
import {docketCase,DOCKET,sittingToday} from './docket.js';
import { notYours } from './polity/state.js';

const option=(name,coins,food,people,council)=>({name,coins,food,people,council});
const grain={
 title:'Grain behind locked doors', site:'granary',
 opening:'Carters say a dealer has shut his store. His steward insists the sacks are seed grain.',
 first:[option('Share grain while the scales are checked',0,180,6,-2),option('Seal the bins and pay for an inventory',60,0,-2,5)],
 return:['The ration bought time. Two porters now swear a false weight was used.','The inventory shows a short measure. The dealer blames his hired hands.'],
 second:[option('Try the dealer in public',90,0,7,-6),option('Accept restitution without a trial',0,0,-5,5)]
};
const camp={
 title:'Families at the gate',site:'camp',
 opening:'Families displaced by the fighting are asking for shelter. The landowners want guards on the stores.',
 first:[option('Pitch tents and share bread',0,160,6,-3),option('Hire guards for the warehouses',65,0,-3,6)],
 return:['The encampment has outgrown its water supply. A steward offers work on his estate.','The guards turned people away. The families now ask to work for their keep.'],
 second:[option('Pay the families to repair the roads',110,0,7,-4),option('Let the estates hire them',0,0,-3,4)]
};
const lots={
 title:'A disputed boundary',site:'survey',
 opening:'Two families have been assigned the same strip of land. The surveyor asks for time to check his line.',
 first:[option('Pay for a new survey',80,0,5,-2),option('Uphold the first title',0,0,-4,5)],
 return:['The old markers lie beneath a ditch. The second family has already planted its crop.','The excluded family brings witnesses to the forum.'],
 second:[option('Compensate the excluded family',100,0,6,-4),option('Confirm the recorded title',0,0,-4,4)]
};
const triggers=[
 [camp,/^War is declared on Carthage$|^Defeat at the Trebia$|^Hannibal at the gates$|^A town for the exiles$|^Hannibal is over the Alps$|^The Aequi take up arms$|^The Boii attack/],
 [lots,/^More settlers than the law allows$|^The size of the lots$|^Boundary stones for the colony$|^A colony at Carthage$|^A colony on the ruins|^A colony beyond the Alps$|^Three hundred families|^New citizen colonies on the coast$|^Colonia Iulia Felix$/],
 [grain,/^Grain is dear in Italy$|^Cheap grain at Rome$|^Free grain at Rome$/]
];
const NEWS=Object.freeze({camp,survey:lots,granary:grain});
/** A dispute of the streets by its site, for towns where they come to somebody's door (polity/matters.js). */
export const dispute=site=>NEWS[site]??DOCKET[site];
/** The dispute that news of the day, or the day's sitting, brings up in a governed town. */
export function disputeToday(w){
 const story=triggers.find(([x,re])=>!w.civic.roll.pleas.some(p=>p.kind==='street-'+x.site)&&w.events.some(e=>e.day===w.day&&re.test(e.title)))?.[0];
 return story?{site:story.site,home:-1}:sittingToday(w);
}
export function canvasser(w){
 const society=w.society,office=society?.offices?.[0];
 if(!office||society.primaryOffice==='tarraco-prefect'||office.nextElection-w.day>60)return null;
 return society.actors.find(a=>a.kind==='candidate'&&a.eligible&&a.id!==society.player);
}
export function streetCase(w){
 if(!w?.civic)return null;
 const orders=w.journal.filter(e=>e.command.type==='civic.case');
 for(const [story,re] of triggers){
  const previous=orders.filter(e=>e.command.site===story.site);
  if(previous.length>1)continue;
  const first=previous[0];
  if(first){
   if(w.day>=first.day+60)continue;
   return {...story,stage:2,due:first.day+60,wait:Math.max(0,first.day+12-w.day),
    text:story.return[first.command.choice-1],options:story.second};
  }
  const news=w.events.find(e=>w.day-e.day<45&&re.test(e.title));
  const shortage=story===grain&&w.day>=60&&w.day<180&&(foodSummary(w)<98||w.grain<w.population*6);
  if(news||shortage)return {...story,stage:1,due:news?news.day+45:180,wait:0,
    text:(news?news.title+'. ':'')+story.opening,options:story.first};
 }
 return docketCase(w,orders);
}
export function caseIssue(w,c){
 const h=streetCase(w);
 if(!h||h.wait||h.site!==c.site||h.stage!==c.stage)return 'The case is not before the council.';
 if(!w.authority.spend)return notYours(w,'justice')??'Only the magistrate can settle this case.';
 const o=h.options[c.choice-1];
 return w.grain<o.food?'Insufficient public grain.':w.treasury<o.coins?'Insufficient coin.':'';
}
export function decideCase(w,c,report,release){
 const h=streetCase(w),o=h.options[c.choice-1];
 rememberHearing(w,h.kind??'street-'+h.site,h.title,o);
 w.treasury-=o.coins;
 if(o.food)release(w,o.food,'releases');
 for(const f of w.factions){
  const delta=f.id==='people'?o.people:f.id==='landowners'?o.council:0;
  f.support=Math.max(0,Math.min(100,f.support+delta));
 }
 report(w,'politics',h.title,o.name+'. '+(h.stage===1?'The council returns in twelve days.':'The factions will remember this at the next vote.'),'significant');
}
export const streetOrder=(w,type)=>w?.civic?w.journal?.findLast(e=>e.day>w.day-60&&e.command.type===type):null;
export function patrolPath(map,from,to){
 if(from===to||!map.tiles[from]?.road||!map.tiles[to]?.road)return [];
 const queue=[from],prev=new Map([[from,null]]);
 for(const id of queue){
  const t=map.tiles[id];
  if(id===to){
   const path=[];
   for(let i=to;i!==null;i=prev.get(i))path.push(i);
   return path.length<=25?path.reverse():[];
  }
  for(const d of [-map.width,-1,1,map.width]){
   const n=map.tiles[id+d];
   if(n?.road&&Math.abs(n.x-t.x)+Math.abs(n.y-t.y)===1&&!prev.has(n.id)){
    prev.set(n.id,id);queue.push(n.id);
   }
  }
 }
 return [];
}
/** The night crew that walks a route, in a governed town: there one order posts every crew. */
export const walkers=w=>w?.constitution?w.queue.findLast(e=>e.type==='quarter'&&e.day>w.day&&e.data.to!==undefined)??null:null;
export function patrol(w){
 const c=w?.constitution?walkers(w)?.data:streetOrder(w,'civic.patrol')?.command;
 return c?patrolPath(w.map,c.tile,c.to):[];
}
export function gateIssue(w,c){
 if(!w.authority.levy||!w.authority.spend)return notYours(w,'alarm')??'Only the magistrate may post the watch.';
 if(w.settlement.world.threats.some(t=>t.arrives-w.day<=4))return 'The watch is in contact.';
 if(c.type==='civic.patrol'){
  if(w.constitution)return 'One order posts every night crew here.';
  if(!patrolPath(w.map,c.tile,c.to).length)return 'Choose two different points joined by up to 24 street steps.';
  return w.treasury<48?'A patrol costs 48 coins.':'';
 }
 if(!!streetOrder(w,'civic.gates')?.command.barred===c.barred)return 'That order is already in effect.';
 return c.barred&&w.treasury<60?'An extra gate watch costs 60 coins.':'';
}
export function streetMarks(w){
 const active=type=>w.events?.some(e=>w.day-e.day<30&&e.title===type);
 // Under a constitution a dispute is settled at the desk, by whoever judges; elsewhere by your own order.
 const judgment=w.constitution?w.desk.cases.filter(c=>c.kind==='street'&&c.outcome?.option&&w.day-c.outcome.day<120).map(c=>({command:{site:c.data.site,stage:c.data.stage,choice:c.outcome.option==='first'?1:2}})):w.civic?(w.journal??[]).filter(e=>e.command.type==='civic.case'&&w.day-e.day<120):[];
 return {flood:!!active('Low ground floods'),camp:judgment.some(e=>e.command.site==='camp'&&e.command.stage===1&&e.command.choice===1),
  survey:judgment.some(e=>e.command.site==='survey'),bins:judgment.some(e=>e.command.site==='granary'),barred:!!streetOrder(w,'civic.gates')?.command.barred};
}
