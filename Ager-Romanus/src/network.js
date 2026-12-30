import {withOwnedParcels} from './built.js';
import {authority,runRegion} from './region-engine.js';
// Node-only regional authority, run by server.js (npm run server): the game itself never loads either file.
//  Content is declarative; clients never submit state.
import {deflateRawSync} from 'node:zlib';
import {commodityBalance} from './logistics.js';
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {createWorld,advance,command,stateHash,validateWorld,loadWorld,saveWorld} from './sim.js';
import {VERSION,CONTENT_HASH,getContent} from './content.js';
import {planRoute,edgeAvailable} from './transport-graph.js';


export const NETWORK_COMPATIBILITY = Object.freeze({protocol:1,version:VERSION,contentHash:CONTENT_HASH});
const copy=x=>JSON.parse(JSON.stringify(x));
// Authority records are validated JSON. Detach every object, including
// repeated references, without retaining a serialized copy per seat.
function detached(value){
 if(value===null||typeof value!=='object')return value===0?0:value;
 if(Array.isArray(value)){
  const out=new Array(value.length);
  for(let i=0;i<out.length;i++)out[i]=detached(value[i]??null);
  return out;
 }
 const out={};
 for(const k in value){
  if(!Object.hasOwn(value,k)||value[k]===undefined)continue;
  if(k==='__proto__')return copy(value);
  out[k]=detached(value[k]);
 }
 return out;
}
const integer=(v,min=0,max=1000000000)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const failure=(code,message)=>({ok:false,code,message});
const digest=x=>createHash('sha256').update(x).digest('hex');
const verifiedSnapshots=new Set();
function rememberSnapshot(checksum){verifiedSnapshots.delete(checksum);verifiedSnapshots.add(checksum);if(verifiedSnapshots.size>32)verifiedSnapshots.delete(verifiedSnapshots.values().next().value);}
const nameOK=x=>typeof x==='string'&&/^[\p{L}\p{N} ._-]{1,40}$/u.test(x)&&!!x.trim();
function safe(x,depth=0,budget={n:2000000}){
 if(--budget.n<0||depth>28)return false;
 if(x===null||typeof x==='boolean')return true;
 if(typeof x==='number')return Number.isSafeInteger(x);
 if(typeof x==='string')return x.length<=16000000;
 if(Array.isArray(x))return x.length<=100000&&x.every(v=>safe(v,depth+1,budget));
 return !!x&&typeof x==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(x))&&Object.entries(x).every(([k,v])=>!['__proto__','constructor','prototype'].includes(k)&&safe(v,depth+1,budget));
}
const shape=(x,fields)=>safe(x)&&x&&!Array.isArray(x)&&typeof x==='object'&&Object.keys(x).length===fields.length&&fields.every(k=>Object.hasOwn(x,k));
const requireState=(ok,msg)=>{if(!ok)throw new Error('Invalid regional save: '+msg);};
const roots=['grain','timber','stone','iron','ore','tools'];
const stock=(w,k)=>roots.includes(k)?w[k]:w.inventory[k];
function move(w,k,q){
 if(roots.includes(k))w[k]+=q;else w.inventory[k]+=q;
 if(k==='grain'){if(q<0){w.stats.grainLedger.aid-=q;w.stats.grainExported-=q;}else{w.stats.grainLedger.imports+=q;w.stats.imported+=q;}}
 else if(w.logistics?.ledger[k])w.logistics.ledger[k][q>=0?'boundaryIn':'boundaryOut']+=Math.abs(q);
}
const mapHashes=new WeakMap();
function mapHash(map){if(!mapHashes.has(map))mapHashes.set(map,digest(JSON.stringify(map)).slice(0,16));return mapHashes.get(map);}
function canonical(s){const {journal,checkpoints,origin,...rest}=s;return {...rest,origin:{...origin,content:origin.content.hash},administrations:s.administrations.map(a=>{const {tokenHash,city,...fields}=a;const {journal:commands,content,map,...world}=city;return {...fields,occupied:!!tokenHash,city:{...world,mapHash:mapHash(map)}};})};}
// Authority creates every record in a fixed field order; snapshots preserve it.
// Hash the normalized envelope with native SHA-256 rather than sorting/rehashing
// repeated immutable content and map trees for every daily replay event.
const canonicalHash=s=>digest(JSON.stringify(canonical(s))).slice(0,16);
const conditionsFor=w=>({weather:w.weather,harvestForecast:w.harvestForecast,disruptionUntil:w.disruptionUntil,strategic:copy(w.logistics.strategic)});
function checkpoint(s){
 const {journal,checkpoints,origin,...state}=s;
 const redacted={...state,origin:{...origin,content:origin.content.hash},administrations:s.administrations.map(a=>{const {tokenHash,city,...fields}=a;const {content,journal,...world}=city;return {...fields,occupied:!!tokenHash,city:{...world,commandCount:journal.length}};})};
 return deflateRawSync(JSON.stringify(redacted),{level:6}).toString('base64');
}
function validateRegion(s){
 requireState(shape(s,['protocol','version','contentHash','format','regionVersion','day','paused','speed','host','administrations','routes','contracts','nextContract','sharedNeighbors','initialSharedGrain','freightSpent','conditions','origin','journal','checkpoints']),'unexpected state fields');
 requireState(s.protocol===1&&s.version===VERSION&&s.format==='ager-romanus-region'&&s.regionVersion===2,'unsupported version');
 requireState(integer(s.day)&&typeof s.paused==='boolean'&&[1,2,4,8].includes(s.speed)&&s.host===0,'clock');
 requireState(Array.isArray(s.administrations)&&integer(s.administrations.length,2,8),'administrations');
 const hashes=new Set(),first=s.administrations[0].city;
 for(const [id,a]of s.administrations.entries()){
  requireState(shape(a,['id','name','tokenHash','city','connected','routine'])&&a.id===id&&nameOK(a.name),'administration identity');
  requireState(a.tokenHash===null||typeof a.tokenHash==='string'&&/^[a-f0-9]{64}$/.test(a.tokenHash)&&!hashes.has(a.tokenHash),'credential');if(a.tokenHash)hashes.add(a.tokenHash);
  requireState(typeof a.connected==='boolean'&&(!a.connected||!!a.tokenHash)&&shape(a.routine,['ration','conserve'])&&Object.values(a.routine).every(v=>typeof v==='boolean'),'standing routine');
  requireState(!Object.hasOwn(a.city.options,'evidenceProfile')&&!Object.hasOwn(a.city.options,'contractRevision'),'network evidence profiles/contract revisions are unsupported');
  validateWorld(a.city);requireState(a.city.journal.length<=10000&&a.city.day===s.day&&a.city.seed===first.seed&&stateHash(a.city.options)===stateHash(first.options)&&getContent(a.city).hash===s.contentHash,'city scenario/clock/content');
  requireState(stateHash(a.city.neighbors)===stateHash(s.sharedNeighbors),'duplicated NPC aliases differ');
 }
 requireState(integer(s.initialSharedGrain,0,Number.MAX_SAFE_INTEGER)&&shape(s.conditions,['weather','harvestForecast','disruptionUntil','strategic'])&&['fair','dry','rain','storm'].includes(s.conditions.weather)&&integer(s.conditions.harvestForecast,0,200)&&integer(s.conditions.disruptionUntil),'conditions');
 requireState(shape(s.origin,['seed','slots','options','content'])&&s.origin.slots===s.administrations.length&&s.origin.seed===first.seed&&s.origin.content.hash===s.contentHash,'provenance');
 requireState(!Object.hasOwn(s.origin.options,'evidenceProfile')&&!Object.hasOwn(s.origin.options,'contractRevision'),'network evidence profiles/contract revisions are unsupported');
 const initial=createWorld(s.origin.seed,{...s.origin.options,content:s.origin.content});requireState(s.initialSharedGrain===initial.neighbors.reduce((n,x)=>n+x.grain,0),'initial shared stock');
 const pairs=[];for(let a=0;a<s.administrations.length;a++)for(let b=a+1;b<s.administrations.length;b++)pairs.push([a,b]);
 requireState(Array.isArray(s.routes)&&s.routes.length===pairs.length,'topology');
 for(const [id,r]of s.routes.entries())requireState(shape(r,['id','owner','endpoints','capacity','travelDays','type','closedUntil','seasonStart','seasonEnd'])&&r.id===id&&r.owner==='region'&&stateHash(r.endpoints)===stateHash(pairs[id])&&r.capacity===1000&&r.travelDays===6&&r.type==='road'&&integer(r.closedUntil)&&integer(r.seasonStart,0,359)&&integer(r.seasonEnd,0,359),'route');
 requireState(Array.isArray(s.contracts)&&s.contracts.length<=4096&&s.nextContract===s.contracts.length,'contracts');
 const used=Array(s.routes.length).fill(0);
 for(const [id,c]of s.contracts.entries()){
  requireState(shape(c,['id','seller','buyer','commodity','quantity','unitPrice','transitDays','route','window','transport','cost','created','expires','status','grainEscrow','goodsEscrow','coinEscrow','depart','arrival','path','node','leg','legArrival','remaining','reroutes','freightRate','freightCost']),'contract fields');
  requireState(c.id===`contract-${id}`&&integer(c.seller,0,s.administrations.length-1)&&integer(c.buyer,0,s.administrations.length-1)&&c.seller!==c.buyer&&s.administrations[c.seller].tokenHash&&s.administrations[c.buyer].tokenHash,'principals');
  requireState(Object.hasOwn(getContent(first).commodities,c.commodity)&&integer(c.quantity,1,1000)&&integer(c.unitPrice,1,10000)&&c.cost===Math.ceil(c.quantity*c.unitPrice/100)&&integer(c.transitDays,6,360)&&integer(c.route,0,s.routes.length-1)&&s.routes[c.route].endpoints.includes(c.seller)&&s.routes[c.route].endpoints.includes(c.buyer)&&integer(c.window,1,360)&&['seller','buyer'].includes(c.transport),'contract terms');
  requireState([0,10].includes(c.freightRate)&&integer(c.freightCost,0,1000000),'freight quote');
  requireState(integer(c.created,0,s.day)&&c.expires===c.created+c.window&&['proposed','transit','delivered','cancelled','expired'].includes(c.status),'chronology');
  const active=['proposed','transit'].includes(c.status);requireState(c.goodsEscrow===(active?c.quantity:0)&&c.grainEscrow===(c.commodity==='grain'?c.goodsEscrow:0)&&c.coinEscrow===(c.status==='transit'?c.cost:0),'escrow');
  requireState(Array.isArray(c.path)&&c.path.length<=8&&c.path.every(r=>integer(r,0,s.routes.length-1))&&integer(c.node,0,s.administrations.length-1)&&integer(c.leg,0,c.path.length)&&integer(c.remaining,0,360)&&integer(c.reroutes),'shipment path');
  if(['transit','delivered'].includes(c.status))requireState(integer(c.depart,c.created,s.day)&&c.depart<c.expires&&integer(c.arrival,c.depart+c.transitDays)&&(c.legArrival===null||integer(c.legArrival,c.depart))&& (c.status==='transit'?c.arrival>s.day:c.arrival<=s.day),'shipment timing');
  else requireState(c.depart===null&&c.arrival===null&&c.legArrival===null,'undispatched timing');
  requireState(c.status!=='proposed'||c.expires>s.day,'overdue proposal');requireState(c.status!=='expired'||c.expires<=s.day,'early expiry');
  if(c.status==='transit')for(const r of c.path.slice(c.leg))used[r]+=c.quantity;
 }
 requireState(used.every((q,id)=>q<=s.routes[id].capacity),'capacity');
 requireState(integer(s.freightSpent)&&s.freightSpent===s.contracts.reduce((n,c)=>n+c.freightCost,0),'freight ledger');
 requireState(Array.isArray(s.journal)&&s.journal.length<=50000&&Array.isArray(s.checkpoints)&&s.checkpoints.length<=8,'journal');
 let previous=0;for(const [seq,e]of s.journal.entries()){requireState(shape(e,['seq','day','type','slot','data','hash'])&&e.seq===seq&&integer(e.day,previous,s.day)&&['join','command','propose','accept','cancel','advance','clock','routine','disconnect','reconnect','routePolicy'].includes(e.type)&&integer(e.slot,0,s.administrations.length-1)&&typeof e.hash==='string'&&/^[a-f0-9]{16}$/.test(e.hash),'journal entry');previous=e.day;}
 for(const p of s.checkpoints)requireState(shape(p,['day','seq','hash','snapshot'])&&typeof p.snapshot==='string'&&p.snapshot.length<=2000000&&/^[A-Za-z0-9+/]*={0,2}$/.test(p.snapshot)&&integer(p.day,0,s.day)&&integer(p.seq,0,s.journal.length-1)&&s.journal[p.seq].hash===p.hash&&s.journal[p.seq].day===p.day,'checkpoint');
 if(s.journal.length)requireState(s.journal.at(-1).hash===canonicalHash(s),'authority journal final hash');
}
export class CampaignServer{
 #state;#heartbeats=new Map();#authorityHash=null;
 constructor({seed=240,slots=2,options={}}={}){
  if(Object.hasOwn(options,'contractRevision'))throw new Error('Network contract revisions are unsupported; omit contractRevision for released rules');
  if(Object.hasOwn(options,'evidenceProfile'))throw new Error('Network evidence profiles are unsupported; omit evidenceProfile for released rules');
  if(!integer(slots,2,8))throw new Error('Campaign requires 2..8 administration slots');
  const administrations=Array.from({length:slots},(_,id)=>({id,name:`Administration ${id+1}`,tokenHash:null,city:createWorld(seed,options),connected:false,routine:{ration:false,conserve:false}}));
  const sharedNeighbors=administrations[0].city.neighbors;for(const a of administrations)a.city.neighbors=sharedNeighbors;
  const routes=[];for(let a=0;a<slots;a++)for(let b=a+1;b<slots;b++)routes.push({id:routes.length,owner:'region',endpoints:[a,b],capacity:1000,travelDays:6,type:'road',closedUntil:0,seasonStart:0,seasonEnd:359});
  const city=administrations[0].city;
  this.#state={...NETWORK_COMPATIBILITY,contentHash:getContent(city).hash,format:'ager-romanus-region',regionVersion:2,day:city.day,paused:true,speed:1,host:0,administrations,routes,contracts:[],nextContract:0,sharedNeighbors,initialSharedGrain:sharedNeighbors.reduce((n,x)=>n+x.grain,0),freightSpent:0,conditions:conditionsFor(city),origin:{seed,slots,options:copy(city.options),content:getContent(city)},journal:[],checkpoints:[]};
  const encoded={...this.#state,administrations:administrations.map(a=>({...a,city:{...a.city,content:undefined}}))};
  if(Buffer.byteLength(JSON.stringify(encoded))>8000000)throw new Error('Initial region exceeds the 8 MB content/state budget; use fewer slots or a smaller local profile');
 }
 compatibility(){const s=this.#state,rules=s.administrations[0].city.options.rules;return {protocol:s.protocol,version:s.version,contentHash:s.contentHash,...(rules?{rules}:{})};}
 authorization(token){const id=this.#identity(token);return id<0?failure('UNAUTHORIZED','A valid session token is required'):{ok:true,own:{slot:id,host:id===this.#state.host}};}
 #compatible(x){if(x&&(Object.hasOwn(x,'evidenceProfile')||Object.hasOwn(x,'contractRevision')))return false;const expected=this.compatibility();return Object.entries(expected).every(([k,v])=>x?.[k]===v)&&x?.rules===expected.rules;}
 #identity(token){if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))return -1;const hash=Buffer.from(digest(token),'hex');return this.#state.administrations.findIndex(a=>a.tokenHash&&timingSafeEqual(Buffer.from(a.tokenHash,'hex'),hash));}
 #room(){return this.#state.journal.length<50000;}
 // Every successful mutation ends here synchronously. Cache only this exact
 // authoritative state; replay still verifies every recorded event hash.
 #record(type,slot,data,hash=canonicalHash(this.#state)){const s=this.#state;this.#authorityHash=hash;s.journal.push({seq:s.journal.length,day:s.day,type,slot,data:copy(data),hash});if(type==='advance'&&s.day%30===0){s.checkpoints.push({day:s.day,seq:s.journal.length-1,hash,snapshot:checkpoint(s)});if(s.checkpoints.length>8)s.checkpoints.shift();}}
 join(request){
  if(request&&Object.hasOwn(request,'contractRevision'))return failure('INCOMPATIBLE','Network contract revisions are unsupported');
  if(request&&Object.hasOwn(request,'evidenceProfile'))return failure('INCOMPATIBLE','Network evidence profiles are unsupported');
  if(!shape(request,['protocol','version','contentHash','name'])&&!shape(request,['protocol','version','contentHash','rules','name']))return failure('MALFORMED','Expected compatibility fields and a name');
  if(!this.#compatible(request))return failure('INCOMPATIBLE','Protocol or active content does not match');
  if(!nameOK(request.name))return failure('NAME','Use 1..40 letters, numbers, spaces, dots, hyphens or underscores');
  const slot=this.#state.administrations.find(a=>!a.tokenHash);if(!slot)return failure('FULL','All slots are occupied');if(!this.#room())return failure('LIMIT','Regional journal is full');
  const token=randomBytes(32).toString('hex');slot.tokenHash=digest(token);slot.name=request.name;slot.connected=true;this.#heartbeats.set(slot.id,Date.now());this.#record('join',slot.id,{name:request.name});
  return {ok:true,token,slot:slot.id,host:slot.id===0,...this.compatibility()};
 }
 view(token){
  const id=this.#identity(token);if(id<0)return failure('UNAUTHORIZED','A valid session token is required');const s=this.#state,result=detached({ok:true,...this.compatibility(),own:{slot:id,host:id===s.host,city:s.administrations[id].city,routine:s.administrations[id].routine},region:{day:s.day,paused:s.paused,speed:s.speed,host:s.host,conditions:s.conditions,administrations:s.administrations.map(a=>({id:a.id,name:a.name,occupied:!!a.tokenHash,connected:a.connected})),routes:s.routes,contracts:s.contracts}});
  const city=result.own.city;
  // Own administrative state is available; true NPC stocks/finances are not.
  // Observations are already delayed/noisy in the society information model.
  if(city.society)for(const n of city.neighbors){
   authority.clear_reports();
   for(const o of city.society.observations){
    if(o.neighbor!==n.id)continue;
    const field=o.subject==='grain'?0:o.subject==='price'?1:o.subject==='population'?2:-1;
    if(field>=0)authority.report(field,o.receivedDay,o.id,o.estimate);
   }
   n.grain=authority.known(0);
   n.price=authority.known(1);
   n.population=authority.known(2);
   n.trust=city.society.relations.find(r=>r.neighbor===n.id)?.trust??0;
   n.wealth=0;
   n.memories=[];
  }
  return result;
 }
 command(token,cmd){
  const id=this.#identity(token);if(id<0)return failure('UNAUTHORIZED','A valid session token is required');if(!safe(cmd))return failure('MALFORMED','Unsafe command');const w=this.#state.administrations[id].city;
  if(w.journal.length>=10000||!this.#room())return failure('LIMIT','Command history is full');const unchanged=cmd?.type==='tax'&&cmd.rate===w.taxRate||cmd?.type==='conserve'&&cmd.enabled===w.conserve,previousHash=unchanged?this.#state.journal.at(-1)?.hash:undefined;const result=command(w,cmd);if(result.ok){if(!['tax','ration','conserve'].includes(cmd.type))mapHashes.delete(w.map);this.#record('command',id,cmd,previousHash);}return result;
 }
 #graph(){const s=this.#state;return {nodes:s.administrations.map(a=>({id:`city-${a.id}`})),edges:s.routes.flatMap(r=>r.endpoints.map((from,i)=>({id:`r${r.id}-${i}`,from:`city-${from}`,to:`city-${r.endpoints[1-i]}`,type:r.type,days:r.travelDays,cost:10,capacity:r.capacity,open:r.closedUntil<=s.day,security:Math.max(0,10000+s.conditions.strategic.roadSecurityDelta),seasonStart:r.seasonStart,seasonEnd:r.seasonEnd}))) };}
 #used(exclude=null){const used={};for(const c of this.#state.contracts)if(c!==exclude&&c.status==='transit')for(let i=c.leg;i<c.path.length;i++){const r=c.path[i];used[`r${r}-0`]=(used[`r${r}-0`]||0)+c.quantity;used[`r${r}-1`]=(used[`r${r}-1`]||0)+c.quantity;}return used;}
 #plan(from,to,q,exclude=null){return planRoute(this.#graph(),`city-${from}`,`city-${to}`,{day:this.#state.day,quantity:q},this.#used(exclude));}
 propose(token,request){
  const seller=this.#identity(token),s=this.#state;if(seller<0)return failure('UNAUTHORIZED','A valid session token is required');
  const old=['buyer','quantity','unitPrice','transitDays','route'],full=[...old,'commodity','window','transport'];
  if(!shape(request,old)&&!shape(request,full))return failure('MALFORMED','Expected exact contract terms');
  const r={commodity:'grain',window:30,transport:'seller',...request};
  if(!integer(r.buyer,0,s.administrations.length-1)||r.buyer===seller||!s.administrations[r.buyer].tokenHash||!integer(r.quantity,1,10000)||!integer(r.unitPrice,1,10000)||!integer(r.transitDays,1,360)||!integer(r.route,0,s.routes.length-1)||!integer(r.window,1,360)||!['seller','buyer'].includes(r.transport)||!Object.hasOwn(getContent(s.administrations[seller].city).commodities,r.commodity))return failure('MALFORMED','Invalid contract terms');
  const route=s.routes[r.route],w=s.administrations[seller].city;
  const issue=authority.proposal(route.endpoints.includes(seller)&&route.endpoints.includes(r.buyer),
   r.transitDays,route.travelDays,r.quantity,route.capacity,w.authority.spend&&w.authority.trade,
   s.contracts.length,this.#room(),stock(w,r.commodity));
  if(issue===1)return failure('ROUTE','Route cannot carry this contract');
  if(issue===2)return failure('AUTHORITY','Office cannot commit goods');
  if(issue===3)return failure('LIMIT','Regional history is full');
  if(issue)return failure('STOCK','Seller lacks unreserved goods');
  const c={id:`contract-${s.nextContract++}`,seller,...copy(r),cost:authority.quote(r.quantity,r.unitPrice),created:s.day,expires:s.day+r.window,status:'proposed',grainEscrow:r.commodity==='grain'?r.quantity:0,goodsEscrow:r.quantity,coinEscrow:0,depart:null,arrival:null,path:[],node:seller,leg:0,legArrival:null,remaining:0,reroutes:0,freightRate:shape(request,full)?10:0,freightCost:0};
  move(w,r.commodity,-r.quantity);s.contracts.push(c);this.#record('propose',seller,request);return {ok:true,contract:copy(c)};
 }
 accept(token,request){
  const buyer=this.#identity(token),s=this.#state;if(buyer<0)return failure('UNAUTHORIZED','A valid session token is required');if(!shape(request,['id'])||typeof request.id!=='string')return failure('MALFORMED','Expected contract id');const c=s.contracts.find(c=>c.id===request.id);
  if(!c||c.buyer!==buyer)return failure('AUTHORITY','Only named buyer may accept');
  const w=s.administrations[buyer].city;
  const issue=authority.purchase(c.status==='proposed',c.expires,s.day,w.authority.spend&&w.authority.trade,
   w.treasury,c.cost,this.#room());
  if(issue===1)return failure('STATUS','Contract is not open');
  if(issue===2)return failure('AUTHORITY','Office cannot commit funds');
  if(issue===3)return failure('FUNDS','Buyer lacks agreed price');
  if(issue)return failure('LIMIT','Regional journal is full');
  // The nominated road is preferred. Automatic detours are allowed only when
  // it is unavailable, never to evade its occupied shared capacity.
  const edge=this.#graph().edges.find(e=>e.from===`city-${c.seller}`&&e.id.startsWith(`r${c.route}-`));
  if(edge.open&&edgeAvailable(edge,{day:s.day,quantity:c.quantity},{} )&&!edgeAvailable(edge,{day:s.day,quantity:c.quantity},this.#used()))return failure('CAPACITY','Shared route is committed');
  const path=this.#plan(c.seller,c.buyer,c.quantity);if(!path)return failure('ROUTE','No currently navigable path');if(path.days>c.transitDays)return failure('ROUTE','Available path misses agreed transit time');
  const payer=s.administrations[c.transport==='seller'?c.seller:c.buyer].city;
  const freight=authority.dispatch_funds(payer.treasury,c.cost,c.transport==='buyer',path.cost,c.freightRate);
  if(freight<0)return failure('FUNDS','The responsible principal lacks the quoted freight');
  w.treasury-=c.cost;payer.treasury-=freight;c.freightCost=freight;s.freightSpent+=freight;c.coinEscrow=c.cost;c.status='transit';c.depart=s.day;c.arrival=s.day+c.transitDays;c.path=path.edges.map(e=>Number(/^r(\d+)-/.exec(e)[1]));c.remaining=c.transitDays-path.days;c.legArrival=s.day+s.routes[c.path[0]].travelDays;
  this.#record('accept',buyer,request);return {ok:true,contract:copy(c)};
 }
 #refund(c,status){move(this.#state.administrations[c.seller].city,c.commodity,c.goodsEscrow);c.goodsEscrow=0;c.grainEscrow=0;c.status=status;}
 cancel(token,request){
  const id=this.#identity(token);if(id<0)return failure('UNAUTHORIZED','A valid session token is required');if(!shape(request,['id'])||typeof request.id!=='string')return failure('MALFORMED','Expected contract id');const c=this.#state.contracts.find(c=>c.id===request.id);
  const issue=authority.cancel_proposal(!!c&&(id===c.seller||id===c.buyer),c?.status==='proposed',this.#room());
  if(issue===1)return failure('AUTHORITY','Only principals may cancel');
  if(issue===2)return failure('STATUS','Only proposals may be cancelled');
  if(issue===3)return failure('LIMIT','Regional journal is full');
  this.#refund(c,'cancelled');this.#record('cancel',id,request);return {ok:true,contract:copy(c)};
 }
 routine(token,request){const id=this.#identity(token);if(id<0)return failure('UNAUTHORIZED','A valid session token is required');if(!shape(request,['ration','conserve'])||Object.values(request).some(v=>typeof v!=='boolean'))return failure('MALFORMED','Routine requires ration and conserve booleans');if(!this.#room())return failure('LIMIT','Regional journal is full');this.#state.administrations[id].routine=copy(request);this.#record('routine',id,request);return {ok:true};}
 disconnect(token,request={}){const id=this.#identity(token);if(id<0)return failure('UNAUTHORIZED','A valid session token is required');if(!shape(request,[]))return failure('MALFORMED','Expected empty presence payload');if(this.#state.administrations[id].connected){if(!this.#room())return failure('LIMIT','Regional journal is full');this.#state.administrations[id].connected=false;this.#record('disconnect',id,{});}this.#heartbeats.delete(id);return {ok:true};}
 heartbeat(token,request={}){const id=this.#identity(token);if(id<0)return failure('UNAUTHORIZED','A valid session token is required');if(!shape(request,[]))return failure('MALFORMED','Expected empty presence payload');if(!this.#state.administrations[id].connected)return failure('DISCONNECTED','Reconnect before sending heartbeat');this.#heartbeats.set(id,Date.now());return {ok:true,day:this.#state.day};}
 routePolicy(token,request){const id=this.#identity(token),s=this.#state;if(id<0)return failure('UNAUTHORIZED','A valid session token is required');if(id!==s.host)return failure('HOST_ONLY','Only host controls regional route restrictions');if(!shape(request,['route','closedUntil','seasonStart','seasonEnd'])||!integer(request.route,0,s.routes.length-1)||!integer(request.closedUntil,s.day,s.day+360)||!integer(request.seasonStart,0,359)||!integer(request.seasonEnd,0,359))return failure('MALFORMED','Invalid route policy');if(!this.#room())return failure('LIMIT','Regional journal is full');Object.assign(s.routes[request.route],{closedUntil:request.closedUntil,seasonStart:request.seasonStart,seasonEnd:request.seasonEnd});this.#record('routePolicy',id,request);return {ok:true};}
 audit(){
  const s=this.#state,keys=Object.keys(getContent(s.administrations[0].city).commodities).filter(k=>k!=='grain');
  const indices=new Map(keys.map((k,i)=>[k,i+1]));
  authority.audit_start(keys.length,s.initialSharedGrain,s.administrations.length);
  for(const {city:w} of s.administrations){
   authority.audit_balance(0,w.grain,0);
   for(const e of w.estates)authority.audit_balance(0,e.grain,0);
   for(const c of w.cohorts)authority.audit_balance(0,c.inventory,0);
   for(const t of w.shipments)if(t.status==='transit')authority.audit_balance(0,t.quantity,0);
   const v=w.stats;
   authority.audit_production(v.initialGrain,v.produced,v.regionalProduced,v.consumed,v.regionalConsumed,v.losses,v.grainExported);
   const balances=commodityBalance(w);
   for(const [k,id] of indices)authority.audit_balance(id,balances[k].actual,balances[k].expected);
  }
  for(const n of s.sharedNeighbors)authority.audit_balance(0,n.grain,0);
  for(const c of s.contracts){
   const grain=c.commodity==='grain';
   authority.audit_contract(grain?0:indices.get(c.commodity),c.quantity,grain?c.grainEscrow:c.goodsEscrow,
    c.coinEscrow,c.status==='proposed'||c.status==='transit');
  }
  const commodities={},out=new Float64Array(authority.memory.buffer,authority.audit_totals(0),5);
  const [grain,expected,grainEscrow,ok,coinEscrow]=out;
  let balanced=!!ok;
  for(const [k,id] of indices){
   authority.audit_totals(id);
   commodities[k]={actual:out[0],expected:out[1],escrow:out[2],balanced:!!out[3]};
   if(!out[3])balanced=false;
  }
  return {balanced,grain,expected,grainEscrow,coinEscrow,freightSpent:s.freightSpent,commodities};
 }
 advance(token,request){const id=this.#identity(token);if(id<0)return failure('UNAUTHORIZED','A valid session token is required');if(id!==0)return failure('HOST_ONLY','Only host controls clock');if(!shape(request,['days'])||!integer(request.days,1,360))return failure('MALFORMED','Advance requires 1..360 whole days');return this.#run(request.days);}
 #shipment(c){
  const s=this.#state;
  const next=()=>authority.transit(s.day,c.arrival,c.legArrival??-1,c.leg<c.path.length,c.node===c.buyer);
  let action=next();
  if(action===1){const r=s.routes[c.path[c.leg]];c.node=r.endpoints.find(n=>n!==c.node);c.path=c.path.slice(c.leg+1);c.leg=0;c.legArrival=null;action=next();}
  if(action===2){
   const path=this.#plan(c.node,c.buyer,c.quantity,c);
   if(path){const ids=path.edges.map(e=>Number(/^r(\d+)-/.exec(e)[1]));if(ids.length!==c.path.length-c.leg||ids.some((id,i)=>id!==c.path[c.leg+i]))c.reroutes++;c.path=[...c.path.slice(0,c.leg),...ids];c.legArrival=s.day+s.routes[c.path[c.leg]].travelDays;c.arrival=authority.arrival(s.day,c.arrival,path.days,c.remaining);}
   else{c.arrival=authority.arrival(s.day,c.arrival,-1,0);return;}
  }
  if(action===3){move(s.administrations[c.buyer].city,c.commodity,c.goodsEscrow);s.administrations[c.seller].city.treasury+=c.coinEscrow;c.goodsEscrow=0;c.grainEscrow=0;c.coinEscrow=0;c.status='delivered';c.arrival=s.day;}
 }
 #run(days){
  const s=this.#state;
  const result=runRegion(s,days,{
   city(i,regional){
    const a=s.administrations[i];
    if(a.tokenHash&&!a.connected)for(const type of ['ration','conserve']){
     if(a.city[type]!==a.routine[type]&&a.city.journal.length<10000)command(a.city,{type,enabled:a.routine[type]});
    }
    withOwnedParcels(a.city,()=>advance(a.city,1,{regionalEconomy:!!regional}));
    mapHashes.delete(a.city.map);
   },
   synchronize(day){
    s.day=day;s.conditions=conditionsFor(s.administrations[0].city);
    for(const {city} of s.administrations){
     city.weather=s.conditions.weather;city.harvestForecast=s.conditions.harvestForecast;
     city.disruptionUntil=Math.max(city.disruptionUntil,s.conditions.disruptionUntil);
    }
   },
   contract_count:()=>s.contracts.length,
   contract(i){
    const c=s.contracts[i];
    return c.status==='transit'?-1:c.status==='proposed'?c.expires:0;
   },
   refund:i=>this.#refund(s.contracts[i],'expired'),
   shipment:i=>this.#shipment(s.contracts[i]),
   record_day:()=>this.#record('advance',0,{days:1}),
  });
  if(result===1)return failure('WAITING','At least two administrations must join');
  if(result===2)return failure('LIMIT','Campaign history/day limit');
  return {ok:true,day:s.day};
 }
 reconnect(token,request){if(request&&Object.hasOwn(request,'evidenceProfile'))return failure('INCOMPATIBLE','Network evidence profiles are unsupported');if((!shape(request,['protocol','version','contentHash'])&&!shape(request,['protocol','version','contentHash','rules']))||!this.#compatible(request))return failure('INCOMPATIBLE','Protocol, rules or active content does not match');const id=this.#identity(token);if(id<0)return failure('UNAUTHORIZED','A valid session token is required');if(!this.#state.administrations[id].connected){if(!this.#room())return failure('LIMIT','Regional journal is full');this.#state.administrations[id].connected=true;this.#record('reconnect',id,{});}this.#heartbeats.set(id,Date.now());return this.view(token);}
 clock(token,request){const id=this.#identity(token);if(id<0)return failure('UNAUTHORIZED','A valid session token is required');if(id!==0)return failure('HOST_ONLY','Only host controls clock');if(!shape(request,['paused','speed'])||typeof request.paused!=='boolean'||![1,2,4,8].includes(request.speed))return failure('MALFORMED','Invalid clock policy');if(!this.#room())return failure('LIMIT','Regional journal is full');this.#state.paused=request.paused;this.#state.speed=request.speed;this.#record('clock',id,request);return {ok:true,day:this.#state.day,...request};}
 expirePresence(){for(const [id,last]of this.#heartbeats)if(Date.now()-last>30000&&this.#state.administrations[id].connected&&this.#room()){this.#state.administrations[id].connected=false;this.#record('disconnect',id,{});this.#heartbeats.delete(id);}}
 tick(){this.expirePresence();return this.#state.paused?{ok:true,day:this.#state.day}:this.#run(this.#state.speed);}
 save(token){const id=this.#identity(token);if(id<0)return failure('UNAUTHORIZED','A valid session token is required');if(id!==0)return failure('HOST_ONLY','Only host may export private state');validateRegion(this.#state);requireState(this.audit().balanced,'regional grain conservation');const state=copy(this.#state);for(const a of state.administrations)delete a.city.content;const checksum=digest(JSON.stringify(state)),save=JSON.stringify({format:'ager-romanus-region-save',checksum,state});requireState(Buffer.byteLength(save)<=16000000,'snapshot history exceeds 16 MB; export history before continuing');rememberSnapshot(checksum);return {ok:true,save};}
 static fromSave(text){
  requireState(typeof text==='string'&&Buffer.byteLength(text)<=16000000,'save exceeds 16 MB');const e=JSON.parse(text);requireState(shape(e,['format','checksum','state'])&&e.format==='ager-romanus-region-save'&&e.checksum===digest(JSON.stringify(e.state)),'envelope/checksum');requireState(Array.isArray(e.state?.administrations)&&e.state?.origin?.content,'shared content encoding');for(const a of e.state.administrations){requireState(a.city&&!Object.hasOwn(a.city,'content'),'duplicate content record');a.city.content=e.state.origin.content;}validateRegion(e.state);
  const c=new CampaignServer({seed:e.state.origin.seed,slots:e.state.origin.slots,options:{...e.state.origin.options,content:e.state.origin.content}});c.#state=e.state;c.#authorityHash=null;requireState(c.audit().balanced,'regional grain conservation');
  // An exact SHA-256 match to a fully validated snapshot exported by this
  // authority is already trusted state, not new evidence. Keep all structural,
  // world, chronology and physical audits above even on this bounded fast path.
  // Any changed byte (including historical hashes/checkpoints) requires the
  // complete origin replay; cold-process loads always take that path.
  if(!verifiedSnapshots.has(e.checksum)){
   const verified=CampaignServer.playReplay(JSON.stringify({format:'ager-romanus-region-replay',regionVersion:2,origin:e.state.origin,journal:e.state.journal,checkpoints:e.state.checkpoints,hash:c.hash()}));requireState(verified.hash()===c.hash()&&verified.#state.administrations.every((a,id)=>stateHash(a.city.journal)===stateHash(c.#state.administrations[id].city.journal)),'replay state/municipal journal');
  }
  rememberSnapshot(e.checksum);
  const shared=c.#state.sharedNeighbors;for(const a of c.#state.administrations){a.city=loadWorld(saveWorld(a.city));a.city.neighbors=shared;if(a.connected)c.#heartbeats.set(a.id,Date.now());}return c;
 }
 load(token,request){const id=this.#identity(token);if(id<0)return failure('UNAUTHORIZED','A valid session token is required');if(id!==0)return failure('HOST_ONLY','Only host may restore');if(!shape(request,['save'])||typeof request.save!=='string')return failure('MALFORMED','Expected regional save string');try{const c=CampaignServer.fromSave(request.save);if(c.#state.administrations[0].tokenHash!==digest(token))return failure('SESSION_MISMATCH','Restore other campaign with operator CLI');this.#state=c.#state;this.#authorityHash=c.#authorityHash;this.#heartbeats=c.#heartbeats;return {ok:true,day:this.#state.day};}catch(e){return failure('INVALID_SAVE',e.message);}}
 exportReplay(token){const id=this.#identity(token);if(id<0)return failure('UNAUTHORIZED','A valid session token is required');if(id!==0)return failure('HOST_ONLY','Only host may export regional private history');const s=this.#state;return {ok:true,replay:JSON.stringify({format:'ager-romanus-region-replay',regionVersion:2,origin:s.origin,journal:s.journal,checkpoints:s.checkpoints,hash:this.hash()})};}
 static playReplay(text){
  requireState(typeof text==='string'&&Buffer.byteLength(text)<=16000000,'replay size');const e=JSON.parse(text);requireState(shape(e,['format','regionVersion','origin','journal','checkpoints','hash'])&&e.format==='ager-romanus-region-replay'&&e.regionVersion===2&&Array.isArray(e.journal)&&e.journal.length<=50000,'replay envelope');
  requireState(shape(e.origin,['seed','slots','options','content']),'replay origin');const c=new CampaignServer({seed:e.origin.seed,slots:e.origin.slots,options:{...e.origin.options,content:e.origin.content}}),tokens=[];let days=0;
  for(const [seq,event]of e.journal.entries()){
   requireState(shape(event,['seq','day','type','slot','data','hash'])&&event.seq===seq&&integer(event.slot,0,e.origin.slots-1),'replay event');let result;
   if(event.type==='join'){result=c.join({...c.compatibility(),...event.data});if(result.ok)tokens[result.slot]=result.token;requireState(result.slot===event.slot,'join order');}
   else if(event.type==='advance'){days+=event.data.days;requireState(days<=36000,'replay work budget');result=c.advance(tokens[event.slot],event.data);}
   else if(event.type==='reconnect')result=c.reconnect(tokens[event.slot],c.compatibility());
   else if(['command','propose','accept','cancel','clock','routine','disconnect','routePolicy'].includes(event.type))result=c[event.type](tokens[event.slot],event.data);
   else requireState(false,'unknown replay event');
   requireState(result.ok&&c.#state.day===event.day&&c.hash()===event.hash,'replay event/hash mismatch');
  }
  requireState(c.hash()===e.hash&&stateHash(c.#state.checkpoints)===stateHash(e.checkpoints),'replay final/checkpoints');return c;
 }
 hash(){return this.#authorityHash??=canonicalHash(this.#state);}
}
