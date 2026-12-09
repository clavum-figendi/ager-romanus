import {keyedRandom,clamp} from './kernel.js';
const SOURCES={hearsay:{confidence:35,error:35},merchant:{confidence:60,error:20},scout:{confidence:90,error:5}};
const fail=(code,message)=>({ok:false,code,message});
export function observe(w,neighbor,subject,source,day,id){
 const spec=SOURCES[source],offset=keyedRandom(w.seed,'observation',id,neighbor.id,subject,day)%(spec.error*2+1)-spec.error;
 return {id,neighbor:neighbor.id,subject,estimate:Math.max(0,Math.floor(neighbor[subject]*(100+offset)/100)),source,confidence:spec.confidence,observedDay:day,receivedDay:day};
}
export function initialObservations(w){return w.neighbors.map((n,i)=>observe(w,n,'price','hearsay',w.day,i));}
export function validateInformation(w,c){
 const n=w.neighbors.find(n=>n.id===c.neighbor);
 if(!Number.isSafeInteger(c.neighbor)||!n)return fail('NEIGHBOR','Choose an existing neighboring community.');
 if(c.type==='society.negotiate'){
  if(!w.authority.trade||!w.authority.spend)return fail('AUTHORITY','An official agreement needs trade and spending powers.');
  if(!['commerce','sanctuary','boundary'].includes(c.policy)||!Number.isSafeInteger(c.amount)||c.amount<20||c.amount>10000)return fail('POLICY','Choose a policy and a whole budget between 20 and 10000.');
  return w.treasury<c.amount?fail('FUNDS','The agreement exceeds the public budget.'):{ok:true};
 }
 if(!['merchant','scout'].includes(c.source)||!['grain','price','population'].includes(c.subject))return fail('INFORMATION','Choose a merchant or scout and a recognized subject.');
 if(w.society.enquiries.length>=32||w.society.enquiries.some(e=>e.neighbor===c.neighbor&&e.subject===c.subject))return fail('PENDING','An enquiry is already pending or the network is at capacity.');
 const payer=w.society.groups.find(g=>g.id===w.society.actors.find(a=>a.id===w.society.player).group),fee=c.source==='merchant'?12:25;
 return payer.wealth<fee?fail('FUNDS','Your family cannot pay the information service.'):{ok:true};
}
export function executeInformation(w,c,ctx,remember){
 const n=w.neighbors.find(n=>n.id===c.neighbor),s=w.society,r=s.relations.find(r=>r.neighbor===c.neighbor);
 if(c.type==='society.negotiate'){
  w.treasury-=c.amount;n.wealth+=c.amount;
  const gain=Math.min(15,Math.floor(c.amount/20));
  if(c.policy==='commerce'){r.commerce=clamp(r.commerce+gain,0,100);r.boundary=clamp(r.boundary-2,0,100);}
  if(c.policy==='sanctuary'){r.ritual=clamp(r.ritual+gain,0,100);r.commerce=clamp(r.commerce-1,0,100);}
  if(c.policy==='boundary'){r.boundary=clamp(r.boundary+gain,0,100);r.commerce=clamp(r.commerce-3,0,100);}
  r.trust=clamp(r.trust+Math.floor(gain/2),0,100);n.trust=r.trust;
  r.memories.push({day:w.day,kind:'agreement',policy:c.policy,amount:c.amount});if(r.memories.length>32)r.memories.shift();
  remember(w,'agreement',c.policy+' agreement with '+n.name,[String(n.id)]);
  ctx.report?.('region','Regional agreement',c.policy+' strengthens one relationship while another interest bears a cost.');return;
 }
 const payer=s.groups.find(g=>g.id===s.actors.find(a=>a.id===s.player).group),fee=c.source==='merchant'?12:25;
 payer.wealth-=fee;s.groups.find(g=>g.cohort===2).wealth+=fee;s.ledger.fees+=fee;
 const delay=c.source==='merchant'?Math.max(2,Math.ceil(n.distance/6)):Math.max(3,Math.ceil(n.distance/3)+2);
 s.enquiries.push({id:s.nextEnquiry++,neighbor:c.neighbor,source:c.source,subject:c.subject,sent:w.day,due:w.day+delay});
 remember(w,'enquiry',c.source+' enquiry sent to '+n.name,[payer.id]);
}
export function advanceInformation(w,day,ctx,remember){
 const s=w.society;
 for(const e of s.enquiries.filter(e=>e.due<=day)){
  const n=w.neighbors.find(n=>n.id===e.neighbor);
  const observation=observe(w,n,e.subject,e.source,day,s.nextObservation++);
  s.observations=s.observations.filter(o=>!(o.neighbor===e.neighbor&&o.subject===e.subject));s.observations.push(observation);
  if(s.observations.length>128)s.observations.shift();
  remember(w,'information',e.source+' reports '+e.subject+' from '+n.name,[String(n.id)]);
  ctx.report?.('region','An enquiry returns',n.name+': estimated '+e.subject+' '+observation.estimate+'; source '+e.source+', confidence '+observation.confidence+'%.');
 }
 s.enquiries=s.enquiries.filter(e=>e.due>day);
 for(const r of s.relations){const n=w.neighbors.find(n=>n.id===r.neighbor);r.trust=n.trust;}
}
export function readObservations(w){return w.society.observations.map(o=>({...o,age:Math.max(0,w.day-o.observedDay),confidence:Math.max(10,o.confidence-Math.floor(Math.max(0,w.day-o.observedDay)/15)*3)}));}
