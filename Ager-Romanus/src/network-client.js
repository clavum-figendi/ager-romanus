import {newClient,validRegion,validationRules} from './client-engine.js';
import {renderNetwork} from './panel-engine.js';
import {VERSION,CONTENT_HASH,getContent} from './content.js';
import {escapeHTML as e,number as n} from './view.js';
import {validateWorld} from './sim.js';
const compatibility={protocol:1,version:VERSION,contentHash:CONTENT_HASH};
const SESSION='ager-romanus.remote-session';
// Do not let the Wasm ABI coerce null, booleans or numeric strings.
const numeric=v=>typeof v==='number'?v:NaN;
const optional=v=>v===undefined?0:numeric(v);
export function validateClientView(view,expected=null){
 const invalid=()=>{throw new Error('Invalid server view');},int=(v,max=1000000000)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
 const r=view?.region,o=view?.own;
 if(!r||!o||typeof o.host!=='boolean'||typeof r.paused!=='boolean'||!validRegion(o.slot,r))invalid();
 const routine=o.routine;if(!routine||typeof routine!=='object'||Array.isArray(routine)||![Object.prototype,null].includes(Object.getPrototypeOf(routine))||Object.keys(routine).sort().join(' ')!=='conserve ration'||typeof routine.ration!=='boolean'||typeof routine.conserve!=='boolean')invalid();
 if(Object.hasOwn(o.city?.options??{},'contractRevision')||Object.hasOwn(view,'contractRevision'))invalid();
 if(Object.hasOwn(o.city?.options??{},'evidenceProfile')||Object.hasOwn(view,'evidenceProfile'))invalid();
 validateWorld(o.city);if(o.city.day!==r.day)invalid();
 if(view.rules!==o.city.options.rules)invalid();
 if(expected&&(Object.keys(expected).some(k=>view[k]!==expected[k])||view.rules!==expected.rules||o.city.contentHash!==expected.contentHash||o.city.version!==expected.version))invalid();
 for(const [i,a]of r.administrations.entries())if(a.id!==i||typeof a.name!=='string'||a.name.length>80||typeof a.occupied!=='boolean'||a.connected!==undefined&&typeof a.connected!=='boolean')invalid();
 const rules=validationRules(),seats=r.administrations.length;
 for(const route of r.routes){
  const ends=route.endpoints;
  if(!Array.isArray(ends)||ends.length!==2||!rules.route_record(
    numeric(route.id),numeric(ends[0]),numeric(ends[1]),seats,optional(route.capacity),
    optional(route.travelDays),optional(route.closedUntil),optional(route.seasonStart),optional(route.seasonEnd)))invalid();
 }
 for(const c of r.contracts){
  if(typeof c.id!=='string'||!/^contract-\d+$/.test(c.id)||!['proposed','transit','delivered','cancelled','expired'].includes(c.status))invalid();
  if(c.path!==undefined&&!Array.isArray(c.path))invalid();
  if(!rules.contract_record(seats,numeric(c.seller),numeric(c.buyer),numeric(c.quantity),
    numeric(c.cost),numeric(c.transitDays),optional(c.unitPrice),optional(c.route),optional(c.window),
    optional(c.goodsEscrow),optional(c.grainEscrow),optional(c.coinEscrow),optional(c.freightCost),
    optional(c.freightRate),optional(c.created),optional(c.expires),optional(c.reroutes),
    c.arrival===null?0:numeric(c.arrival),c.path?.length??0))invalid();
  if(c.commodity!==undefined&&!Object.hasOwn(getContent(o.city).commodities,c.commodity))invalid();
  if(c.transport!==undefined&&!['seller','buyer'].includes(c.transport))invalid();
  if(c.path&&!c.path.every(x=>int(x,27)))invalid();
 }
 if(r.conditions){
  const c=r.conditions,s=c.strategic;
  if(!['fair','dry','rain','storm'].includes(c.weather)||!s||!Array.isArray(s.applied)||s.applied.some(x=>typeof x!=='string'||x.length>80))invalid();
  if(!rules.conditions_record(numeric(c.harvestForecast),numeric(c.disruptionUntil),
    numeric(s.roadSecurityDelta),numeric(s.seaSecurityDelta),numeric(s.militaryDemandBp),
    numeric(s.externalSupplyBp),numeric(s.until)))invalid();
 }
 return view;
}
export class RemoteSession{
 #client;
 get generation(){return this.#client?.generation()??0;}
 get joining(){return !!this.#client?.joining();}
 constructor(world=null){this.url='';this.token='';this.view=null;this.compatibility={...compatibility};this.heartbeatTimer=null;if(world)this.setCompatibilityFromWorld(world);}
 setCompatibilityFromWorld(world){if(this.joining||this.token)throw new Error('Disconnect before changing selected content');validateWorld(world);if(Object.hasOwn(world.options,'contractRevision'))throw new Error('Network contract revisions are unsupported');if(Object.hasOwn(world.options,'evidenceProfile'))throw new Error('Network evidence profiles are unsupported');this.compatibility={protocol:1,version:world.version,contentHash:getContent(world).hash,...(world.options.rules?{rules:world.options.rules}:{})};return {...this.compatibility};}
 startHeartbeat(){clearInterval(this.heartbeatTimer);const generation=this.generation;this.heartbeatTimer=setInterval(()=>{if(this.#client?.heartbeat(generation)&&this.token)this.request('/heartbeat',{}).catch(()=>{});},10000);this.heartbeatTimer.unref?.();}
 async heartbeat(){return this.request('/heartbeat',{});}
 async setRoutine(ration,conserve){return this.request('/routine',{ration,conserve});}
 async propose(terms){return this.request('/trade/propose',terms);}
 async accept(id){return this.request('/trade/accept',{id});}
 async cancel(id){return this.request('/trade/cancel',{id});}
 async replay(){return this.request('/replay');}
 current(generation){if(generation!==this.generation)throw new Error('Session disconnected or connection cancelled');}
 begin(returning=false){
  const generation=(this.#client??=newClient()).begin(returning);
  if(!generation)throw new Error('A connection is already in progress');
  this.token='';this.view=null;return generation;
 }
 saved(){try{const d=JSON.parse(sessionStorage.getItem(SESSION));return d&&typeof d.url==='string'&&typeof d.token==='string'?d:null;}catch{return null;}}
 async request(path,body,authenticated=true,session=this){
  // What a browser says of a connection that fails is its own business (“Failed to fetch”). The player hears what to look at.
  const response=await fetch(session.url+path,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...(authenticated?{Authorization:`Bearer ${session.token}`}:{})},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(7000),credentials:'omit',redirect:'error'}).catch(()=>{throw new Error('The server does not answer. Is it running, and does its --origin name the address of this page?');});
  let text;if(response.body?.getReader){const reader=response.body.getReader(),decoder=new TextDecoder();let bytes=0;const chunks=[];for(;;){const part=await reader.read();if(part.done)break;bytes+=part.value.byteLength;if(bytes>20000000){await reader.cancel();throw new Error('Server response too large');}chunks.push(decoder.decode(part.value,{stream:true}));}chunks.push(decoder.decode());text=chunks.join('');}else text=await response.text();
  if(text.length>20000000)throw new Error('Server response too large');let data;try{data=JSON.parse(text);}catch{throw new Error('Server returned invalid JSON');}
  if(!response.ok||!data.ok)throw new Error(data.message||'Server rejected the request');return data;
 }
 setURL(url){const parsed=new URL(url);if(!['http:','https:'].includes(parsed.protocol)||parsed.username||parsed.password||parsed.pathname!=='/'||parsed.search||parsed.hash)throw new Error('Use a plain HTTP(S) server origin without credentials or paths.');this.url=parsed.origin;}
 async handshake(session=this){
  const expected=session.compatibility??this.compatibility,h=await this.request('/hello',undefined,false,session);
  const unsupported=k=>Object.hasOwn(expected,k)||Object.hasOwn(h,k);
  const same=Object.keys(expected).every(k=>h[k]===expected[k])&&h.rules===expected.rules;
  const error=(this.#client??=newClient()).compatible(unsupported('contractRevision'),unsupported('evidenceProfile'),same);
  if(error===1)throw new Error('Network contract revisions are unsupported');
  if(error===2)throw new Error('Network evidence profiles are unsupported');
  if(error)throw new Error('This server uses a different game, rules, protocol or content version.');
 }
 join(url,name){return this.#connect(false,url,name);}
 reconnect(){return this.#connect(true);}
 async #connect(returning,url,name){
  const generation=this.begin(returning);
  try{
   let token='';
   if(returning){
    const saved=this.saved();if(!saved)throw new Error('No session exists in this tab.');
    if(saved.compatibility&&Object.hasOwn(saved.compatibility,'contractRevision'))throw new Error('Network contract revisions are unsupported');
    if(saved.compatibility&&Object.hasOwn(saved.compatibility,'evidenceProfile'))throw new Error('Network evidence profiles are unsupported');
    url=saved.url;token=saved.token;
   }else{
    try{sessionStorage.setItem(SESSION+'.probe','1');sessionStorage.removeItem(SESSION+'.probe');}
    catch{throw new Error('Session storage is required to preserve access to your administration.');}
   }
   this.setURL(url);
   const session={url:this.url,token,compatibility:{...this.compatibility}};
   await this.handshake(session);
   let view;
   for(;;){
    const step=this.#client.progress(generation);
    if(!step)throw new Error('Session disconnected or connection cancelled');
    if(step===1){
     const result=await this.request('/join',{...session.compatibility,name},false,session);
     if(typeof result.token!=='string'||!/^[a-f0-9]{64}$/.test(result.token))throw new Error('Invalid server session');
     session.token=result.token;
    }else if(step===2||step===3){
     const data=await this.request(step===2?'/state':'/reconnect',step===2?undefined:session.compatibility,true,session);
     view=validateClientView(data,session.compatibility);
    }else{
     if(!returning)sessionStorage.setItem(SESSION,JSON.stringify(session));
     this.token=session.token;this.view=view;this.startHeartbeat();return view;
    }
   }
  }catch(error){this.#client.abort_attempt(generation);throw error;}
 }
 async refresh(){const generation=this.generation,token=this.token;const view=validateClientView(await this.request('/state'),this.compatibility);this.current(generation);if(!token||this.token!==token)throw new Error('Session disconnected');this.view=view;return view;}
 disconnect(){const session={url:this.url,token:this.token};(this.#client??=newClient()).disconnect();clearInterval(this.heartbeatTimer);this.heartbeatTimer=null;this.view=null;this.token='';if(session.token)return this.request('/disconnect',{},true,session).catch(()=>null);}
}
export function networkPanel(remote,region,setup={}){
 if(!remote.view){
  const w=setup.world,hash=w?getContent(w).hash:CONTENT_HASH,scenario=w?.options?.scenario||'colony';
  // Only exact built-in content gets a copy-ready host command. Imported packs
  // cannot be reconstructed from a city save or inferred from map dimensions.
  const builtin=setup.expanded||setup.immersive||hash===CONTENT_HASH;
  const rules=w?.options?.rules?' --rules '+w.options.rules:'';
  // The operator archive ships the authority as server.mjs (a source checkout runs src/server.js). It answers only the page whose address it is told.
  const origin=/^https?:/.test(location.origin)?location.origin:'http://127.0.0.1:4173';
  const command=builtin?`node server.mjs${setup.expanded?' --expanded':setup.immersive?' --immersive':''}${rules}${scenario==='colony'?'':' --scenario '+scenario} --slots 2 --realtime --origin ${origin}`:null;
  const contractsUnsupported=Object.hasOwn(w?.options??{},'contractRevision');
  const mode=contractsUnsupported?'contract':Object.hasOwn(w?.options??{},'evidenceProfile')?'evidence':command?'builtin':'custom';
  const name=w?.geography?.placeId?w.geography.placeId[0].toUpperCase()+w.geography.placeId.slice(1):'Your administration';
  return renderNetwork(false,[mode,e(contractsUnsupported?w.options.contractRevision:w?.options?.evidenceProfile),
   e(command),e(rules),e(scenario),e(hash),e(name),location.protocol==='file:',!!remote.saved()]);
 }
 const own=remote.view.own,r=region||remote.view.region,goods=getContent(own.city).commodities;
 const fields=[own.slot,own.host,r.day,r.paused,own.routine.ration,own.routine.conserve];
 if(own.host){
  fields.push(r.routes.length);
  for(const {id,endpoints:[a,b]} of r.routes)fields.push(id,e(r.administrations[a].name),e(r.administrations[b].name));
 }
 fields.push(r.administrations.length);
 for(const a of r.administrations)fields.push(a.id,a.occupied,e(a.name));
 const items=Object.entries(goods);
 fields.push(items.length);
 for(const [id,item] of items)fields.push(e(id),e(item.name));
 fields.push(Math.min(30,r.contracts.length));
 for(let i=r.contracts.length-1;i>=Math.max(0,r.contracts.length-30);i--){
  const c=r.contracts[i];
  fields.push(e(c.id),e(c.status),n(c.quantity),e(goods[c.commodity??'grain'].name),c.seller,c.buyer,n(c.cost),!!c.freightCost);
  if(c.freightCost)fields.push(n(c.freightCost),e(c.transport));
  fields.push(c.arrival!=null,c.arrival??c.transitDays);
 }
 return renderNetwork(true,fields);
}
