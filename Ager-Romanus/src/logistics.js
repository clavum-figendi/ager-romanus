import {cropQuantity} from './labor-engine.js';
import { waterState } from './river.js';
import {economy} from './economy-engine.js';
import {retained} from './retainer.js';
import {tenantHarvest} from './realm.js';
import {newContracts} from './contracts.js';
import {validateRequiredMarkets} from './scenario-contracts.js';
import {stapleYieldFactor,validateStapleWork,createStapleWork} from './agriculture-work.js';
import {edgeAvailable,planRoute,indexGraph,connectedRoads,hasRoadAccess} from './transport-graph.js';
import {builtTiles,touchBuilt,functioning} from './built.js';
import {SICILY_ID,provincialDuty} from './provincial-scenario.js';
import {getContent,getBuildings} from './content.js';
import {scheduleTimeline} from './chronology.js';
import {harvestDayOf} from './living.js';
import {clamp,keyedRandom,roll} from './kernel.js';
import {daysPlayed} from './towns.js';
import {worksCount,hasWaterAccess} from './maritime.js';
import {changeGroupWealth,reconcileSociety,allocate} from './society.js';
import {SEASON_DAYS,monthOf} from './seaways.js';
import {bearing,cropChanged,storesFull,canPlant} from './settlement.js';
import {TRADERS,workshopsMonth} from './private-trade.js';
import {PERENNIAL} from './settlement-catalog.js';
const ROOT=['grain','timber','stone','iron','ore','tools'];
const integer=(n,min=0,max=1000000000000)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const role=(w,t)=>getBuildings(w)[t?.building?.type]?.role;
const complete=(w,r)=>builtTiles(w).some(t=>functioning(t)&&role(w,t)===r);
const goods=w=>Object.fromEntries(Object.keys(getContent(w).commodities).map(k=>[k,0]));
const title=(w,estate)=>w.society.tenures.find(t=>t.estate===estate).owner;
export const publicStock=(w,k)=>ROOT.includes(k)?w[k]:w.inventory[k];
export function changePublic(w,k,q){if(ROOT.includes(k))w[k]+=q;else w.inventory[k]+=q;}
function count(w,k,q){if(k==='grain')return;const l=w.logistics.ledger[k];l[q>=0?'produced':'consumed']+=Math.abs(q);}
export function consumeCommodity(w,k,q){if(k!=='grain')w.logistics.ledger[k].consumed+=q;if(k==='meat')w.logistics.productLedger.meatConsumed=w.logistics.ledger.meat.consumed;}
export function produceCommodity(w,k,q){count(w,k,q);if(k==='meat'||k==='wool')w.logistics.productLedger[k+'Produced']=w.logistics.ledger[k].produced;}
// Four-neighbourhood by index, in parcel-id order (north, west, east, south) as the old full-map filter returned it.
function adj(w,t){const {width:W,height:H,tiles:T}=w.map,out=[];if(t.y>0)out.push(T[t.id-W]);if(t.x>0)out.push(T[t.id-1]);if(t.x<W-1)out.push(T[t.id+1]);if(t.y<H-1)out.push(T[t.id+W]);return out;}
function access(w){const starts=builtTiles(w).filter(t=>functioning(t)&&role(w,t)==='forum').flatMap(t=>[t.id,...adj(w,t).map(n=>n.id)]);return connectedRoads(w.map,starts);}
// Deposit stores have exactly three validated goods. Count them once per
// reconciliation instead of visiting every store for every commodity.
function storedGoods(l){
 let timber=0,ore=0,stone=0;
 for(const {goods:g} of l.stores){timber+=g.timber;ore+=g.ore;stone+=g.stone;}
 return {timber,ore,stone};
}
function totalCommodity(w,k,stored){
 const l=w.logistics;
 let total=publicStock(w,k)+(Object.hasOwn(stored,k)?stored[k]:0);
 for(const s of l.privateInventory)total+=s[k];
 for(const s of l.productStores)total+=s.goods[k]??0;
 total+=l.market.goods[k];
 for(const s of l.shipments)if(s.status!=='arrived'&&s.commodity===k)total+=s.quantity;
 return total;
}
export function commodityBalance(w){
 const stored=storedGoods(w.logistics);
 return Object.fromEntries(Object.entries(w.logistics.ledger).map(([k,l])=>{
  const actual=totalCommodity(w,k,stored),expected=l.initial+l.produced-l.consumed+l.boundaryIn-l.boundaryOut;
  return [k,{actual,expected,error:actual-expected}];
 }));
}
export function createLogistics(w){
 // A deposit store holds only what is dug or felled there (ore, stone, timber), not a line for every commodity.
 const empty=goods(w),deposits=[];
 for(const [commodity,terrain,total] of [['stone','hill',w.deposits.stone],['ore','hill',w.deposits.iron],['timber','forest',w.deposits.timber]]){
  const tiles=w.map.tiles.filter(t=>t.terrain===terrain);if(!tiles.length&&total)throw new Error('Spatial deposits require suitable terrain');
  // Ore lies in lodes of uneven worth: each hill holds a poor, fair, good or rich share (weights 1, 2, 3, 6); stone and
 // timber are spread evenly.
 const weights=tiles.map(t=>commodity==='ore'?LODE_WEIGHTS[roll(w,'lode',t.id,4)]:1),sum=weights.reduce((n,x)=>n+x,0),base=weights.map(x=>Math.floor(total*x/sum)),left=total-base.reduce((n,x)=>n+x,0);
 tiles.forEach((t,i)=>{const quantity=base[i]+(i<left?1:0);deposits.push({tile:t.id,commodity,remaining:quantity,capacity:quantity});});
 }

 const l={version:2,deposits,stores:[...new Set(deposits.map(d=>d.tile))].sort((a,b)=>a-b).map(tile=>({node:'tile'+tile,tile,goods:{timber:0,stone:0,ore:0}})),workers:{},crops:w.estates.map(e=>({estate:e.id,crop:'grain',planted:w.day,lastHarvest:w.day})),privateInventory:w.cohorts.map(()=>({...empty})),
  market:{node:'external',cash:100000,goods:Object.fromEntries(Object.keys(empty).map(k=>[k,['grain','wool','meat'].includes(k)?0:500])),prices:Object.fromEntries(Object.keys(empty).map(k=>[k,k==='tools'?8:k==='iron'?5:2])),spent:0,received:0},
  shipments:[],nextShipment:0,legacy:{},freight:0,ledger:{},strategic:{applied:[],roadSecurityDelta:0,seaSecurityDelta:0,militaryDemandBp:10000,externalSupplyBp:10000,until:0},
  grazing:[3,17].map((estate,herd)=>({herd,estate,tile:w.map.tiles.find(t=>t.estateId===estate).id,grass:w.herds[herd].pasture,disease:0})),productStores:w.estates.map(e=>({estate:e.id,goods:{wool:0,meat:0}})),products:w.cohorts.map(()=>({wool:0,meat:0})),productLedger:{woolProduced:0,meatProduced:0,meatConsumed:0},
  wildlife:deposits.filter(d=>d.commodity==='timber'&&adj(w,w.map.tiles[d.tile]).some(t=>t.terrain==='field')).slice(0,32).map(d=>({tile:d.tile,population:8,capacity:12,initial:8,born:0,hunted:0,displaced:0,cropLoss:0,herdLoss:0})),landValues:[],privateReviews:0,monthAudits:[]};
 const previous=w.logistics;w.logistics=l;
 const stored=storedGoods(l);
 for(const k of Object.keys(empty).filter(k=>k!=='grain'))l.ledger[k]={initial:totalCommodity(w,k,stored),produced:0,consumed:0,boundaryIn:0,boundaryOut:0};
 try{if(w.content.scenarioContracts?.[w.options.scenario])validateRequiredMarkets(w,logisticsGraph(w));}
 finally{if(previous)w.logistics=previous;else delete w.logistics;}
 return l;
}
function activeLegacy(w){return w.queue.filter(e=>e.type==='arrival').map(e=>w.logistics.legacy[String(e.data.id)]).filter(Boolean);}
function usedEdges(w){const used={};for(const p of [...w.logistics.shipments,...activeLegacy(w)])if(p.edge&&p.due>w.day)used[p.edge]=(used[p.edge]??0)+(p.quantity??w.shipments[Number(p.shipment)]?.quantity??0);return used;}
// A pass covers work in which nothing the graph reads can change (roads, works, routes, weather, the
// day), so one indexed graph serves every plan and leg made in it.
let pass=null;
export function graphPass(w,run){if(pass?.w===w)return run();const outer=pass;pass={w,graph:null};try{return run();}finally{pass=outer;}}
export function logisticsGraph(w){return pass?.w===w?pass.graph??=indexGraph(buildGraph(w)):buildGraph(w);}
/** Under a constitution ships keep to the sailing year, 10 March to 10 November (Vegetius 4.39), and coasters are slow in winter. */
export const openSea=w=>w.constitution?{seasonStart:9,seasonEnd:249}:{seasonStart:30,seasonEnd:330};
const atSea=(w,days)=>w.constitution?Math.ceil(days*SEASON_DAYS[monthOf(w.day)]/100):days;
// Stores and estates have only outbound haul edges. A regional trip
// can never visit one, even on a detour. Keep full graphs for local
// origins, public inspection, scenario validation and arbitrary endpoints.
export function regionalGraph(w){
 if(pass?.w===w)return pass.graph??(pass.trunk??=indexGraph(buildGraph(w,true)));
 return buildGraph(w,true);
}
const regional=id=>typeof id==='string'&&/^(?:city|external|n[0-9]+|port[0-9]+)$/.test(id);
const legSuffix=[':a',':b',':up-a',':up-b'];
function buildGraph(w,regionalOnly=false){
 const ostia=w.geography?.atlasId==='ostia-castrum';
 const forum=!regionalOnly&&w.geography?builtTiles(w).find(t=>functioning(t)&&role(w,t)==='forum'):null,cx=forum?.x??12,cy=forum?.y??13;
 const l=w.logistics,nodes=[{id:'city'},{id:'external'},...w.neighbors.map(n=>({id:'n'+n.id})),...w.neighbors.map(n=>({id:'port'+n.id}))],edges=[];
 const risk=l.strategic,works=worksCount(w,k=>getBuildings(w)[k]?.role),landing=hasWaterAccess(works);
 const contract=retained(w),sky=waterState(w),level=sky==='dry'?45:sky==='storm'?140:100;
 const season=w.constitution?SEASON_DAYS[monthOf(w.day)]:100;
 let legs;
 for(const r of w.routes){
  const river=r.type==='river';
  const ptr=economy.legs(r.type==='road'?1:river?2:4,r.capacity,r.condition,r.travelDays,
   r.open&&r.closedUntil<=w.day,landing,works.harbor,works.tower,level,
   risk.roadSecurityDelta,risk.seaSecurityDelta,season,contract?.data.route===r.id);
  legs??=new Float64Array(economy.memory.buffer,ptr,14);
  const a='n'+r.from,b=ostia&&r.id>=4&&r.id<=6?'n3':'port'+r.from;
  for(let i=0;i<4;i++){
   const k=2+3*i;
   const edge={id:'r'+r.id+legSuffix[i],from:i===0?a:i===2?'city':b,to:i===1?'city':i===3?a:b,
    type:r.type,days:legs[k],cost:legs[k+1],capacity:legs[k+2],open:!!legs[1],security:legs[0]};
   if(river){edge.waterMin=50;edge.waterMax=130;}
   edges.push(edge);
  }
 }
 const sea=landing,supply=l.strategic.externalSupplyBp,open=openSea(w);
 edges.push({id:'external:in',from:'external',to:ostia?'city':'n3',type:'sea',days:atSea(w,5),cost:6,capacity:Math.max(1,Math.floor(800*supply/10000)),open:sea&&waterState(w)!=='storm',security:clamp(9500+risk.seaSecurityDelta,0,10000),...open},{id:'external:out',from:ostia?'city':'n3',to:'external',type:'sea',days:atSea(w,4),cost:5,capacity:800,open:sea&&waterState(w)!=='storm',security:clamp(9500+risk.seaSecurityDelta,0,10000),...open});
 if(regionalOnly)return {nodes,edges};
 const reached=access(w);
 for(const s of l.stores)nodes.push({id:s.node});
 for(const e of w.estates)nodes.push({id:'estate'+e.id});
 for(const s of l.stores){const t=w.map.tiles[s.tile],open=hasRoadAccess(w.map,t.id,reached);edges.push({id:s.node+':haul',from:s.node,to:'city',type:'road',days:Math.max(1,Math.ceil((Math.abs(t.x-cx)+Math.abs(t.y-cy))/5)),cost:2,capacity:150,open,security:10000});}
 const estateTile=new Map();for(const t of w.map.tiles)if(t.estateId!==undefined&&!estateTile.has(t.estateId))estateTile.set(t.estateId,t);
 for(const e of w.estates){const t=estateTile.get(e.id);edges.push({id:'estate'+e.id+':haul',from:'estate'+e.id,to:'city',type:'road',days:Math.max(1,Math.ceil((Math.abs(t.x-cx)+Math.abs(t.y-cy))/5)),cost:2,capacity:150,open:hasRoadAccess(w.map,t.id,reached),security:10000});}
 return {nodes,edges};
}
const routeOptions=(w,q)=>({day:w.day,quantity:q,waterLevel:waterState(w)==='dry'?45:waterState(w)==='storm'?140:100});
export function regionalPlan(w,neighbor,q){return planRoute(regionalGraph(w),'n'+neighbor,'city',routeOptions(w,q),usedEdges(w));}
export function regionalAidPlan(w,neighbor){return route(w,'city','n'+neighbor,200);}
export function launchRegionalAid(w,neighbor,plan){
 w.grain-=200;w.stats.grainLedger.aid+=200;w.treasury-=plan.cost;w.logistics.freight+=plan.cost;
 const cargo=ship(w,{from:'city',to:'n'+neighbor,commodity:'grain',quantity:200,plan});cargo.purpose='aid';
}
export function route(w,from,to,q){return planRoute(regional(from)&&regional(to)?regionalGraph(w):logisticsGraph(w),from,to,routeOptions(w,q),usedEdges(w));}
function launch(w,p,from,to,q,plan){Object.assign(p,{node:from,to,edge:null,due:0,path:plan.edges,reroutes:0,freightRemaining:plan.cost});graphPass(w,()=>startLeg(w,p,q,plan));}
function startLeg(w,p,q,plan=null){
 plan??=route(w,p.node,p.to,q);if(!plan){p.edge=null;p.due=0;p.status='held';return false;}
 const edge=(regional(p.node)?regionalGraph(w):logisticsGraph(w)).edges.find(e=>e.id===plan.edges[0]);
 if(!edge)return false;
 const cost=Math.ceil(q*edge.cost/100),extra=Math.max(0,cost-p.freightRemaining),legacy=p.shipment!==undefined?w.shipments[Number(p.shipment)]:null,privatePayer=legacy?.to==='market';
 const payer=privatePayer?w.society.groups.find(g=>g.id===title(w,legacy.estate??0)):null,traders=p.owner==='shops',cash=payer?payer.wealth:traders?w.cohorts[TRADERS].wealth:w.treasury;
 if(cash<extra){p.edge=null;p.due=0;p.status='held';return false;}
 if(extra){if(payer)changeGroupWealth(w,payer.id,-extra);else if(traders)w.cohorts[TRADERS].wealth-=extra;else w.treasury-=extra;w.logistics.freight+=extra;p.freightRemaining+=extra;}
 p.freightRemaining-=cost;
 if(p.path?.[0]&&p.path[0]!==edge.id)p.reroutes++;
 p.path=plan.edges;p.edge=edge.id;p.due=w.day+edge.days;p.status='transit';return true;
}
const step=(w,p,q)=>graphPass(w,()=>advanceLeg(w,p,q));
function advanceLeg(w,p,q){
 if(p.edge&&w.day>=p.due){const edge=(p.edge.endsWith(":haul")?logisticsGraph(w):regionalGraph(w)).edges.find(e=>e.id===p.edge);p.node=edge.to;p.path=p.path.slice(1);p.edge=null;p.due=0;}
 if(p.node===p.to){p.status='arrived';return true;}
 if(!p.edge)startLeg(w,p,q);return false;
}
export function launchLegacy(w,s,plan){const p={shipment:String(s.id)};w.logistics.legacy[String(s.id)]=p;launch(w,p,'n'+s.from,'city',s.quantity,plan);}
export function stepLegacy(w,s){const p=w.logistics.legacy[String(s.id)];if(!p)throw new Error('Missing native grain routing');return step(w,p,s.quantity);}
export function legacyNextDay(w,s){const p=w.logistics.legacy[String(s.id)];return Math.max(w.day+1,p?.due??0);}
const FIELDS={remit:'quantity',extract:'tile workers',haul:'tile commodity quantity',crop:'estate crop',trade:'commodity quantity direction',purchaseProduct:'estate commodity quantity'};
export function logisticsSyntax(c,w){
 if(!c||typeof c!=='object'||Array.isArray(c)||![Object.prototype,null].includes(Object.getPrototypeOf(c))||Reflect.ownKeys(c).some(k=>typeof k!=='string'))return false;
 const ds=Object.getOwnPropertyDescriptors(c);if(Object.values(ds).some(d=>d.get||d.set||!d.enumerable)||typeof ds.type?.value!=='string')return false;
 const suffix=c.type.slice(10);if(!Object.hasOwn(FIELDS,suffix))return false;const fields=FIELDS[suffix].split(' ');if(!fields||Object.keys(c).length!==fields.length+1||!fields.every(k=>Object.hasOwn(c,k)))return false;
 return fields.every(k=>['tile','estate'].includes(k)?integer(c[k],0,k==='tile'?(w?.map?.tiles.length??784)-1:19):['workers','quantity'].includes(k)?integer(c[k],1,k==='workers'?24:1000000):typeof c[k]==='string'&&c[k].length<=80&&c[k].length>0);
}
const failure=(code,message)=>({ok:false,code,message});
export function validateLogisticsCommand(w,c){
 if(!logisticsSyntax(c,w))return failure('MALFORMED','Unexpected logistics command fields or values.');
 const l=w.logistics;if(!l)return failure('UNAVAILABLE','No logistics state');
 if(c.type==='logistics.crop'){
  const actor=w.society.actors.find(a=>a.id===w.society.player),family=w.society.groups.find(g=>g.id===actor.group);
  if(!Object.hasOwn(w.content.crops,c.crop)||w.society.tenures.find(t=>t.estate===c.estate)?.owner!==family.id)return failure('OWNERSHIP','Crop assignments require the player family estate and a defined crop.');
  if(l.crops[c.estate].crop===c.crop)return failure('CROP','That crop is already assigned.');
  if(newContracts(w)&&!canPlant(w,l.crops[c.estate],c.crop))return failure('SEASON',w.settlement&&PERENNIAL[c.crop]?'Vines and olives are set out between the grain harvest and autumn sowing (days 121–210).':'Crop changes require an establishment window and an uncommitted field.');
  return w.estates[c.estate].grain<20||family.wealth<5?failure('SEED','Planting needs 20 privately held grain and 5 family coins.'):{ok:true};
 }
 if(!w.authority.spend||!w.authority.trade)return failure('AUTHORITY','Public logistics requires trade and spending powers.');
 if(c.type==='logistics.remit'){
  if(w.options.scenario!==SICILY_ID||c.quantity>provincialDuty(w).remaining)return failure('MANDATE','Only the outstanding Agyrium annual grain mandate may be dispatched.');
  if(w.grain<c.quantity)return failure('STOCK','The civic reserve lacks this grain; private holdings are not confiscated.');
  const p=route(w,'city','n3',c.quantity);
  return !p?failure('ROUTE','The Syracuse depot needs an open road with spare capacity.'):w.treasury<p.cost?failure('FUNDS','The treasury must cover the freight.'):{ok:true};
 }
 if(c.type==='logistics.purchaseProduct'){
  const s=l.productStores[c.estate];if(!['wool','meat'].includes(c.commodity)||!s||s.goods[c.commodity]<c.quantity)return failure('STOCK','Purchase actual estate-owned animal goods.');
  const p=route(w,'estate'+c.estate,'city',c.quantity);if(!p)return failure('ROUTE','The estate needs connected roads and free capacity.');
  return w.treasury<c.quantity*l.market.prices[c.commodity]+p.cost?failure('FUNDS','Treasury must cover the owner price and freight.'):{ok:true};
 }
 if(c.type==='logistics.extract'){
  const t=w.map.tiles[c.tile],r=role(w,t);if(!w.authority.construct||t.owner!=='public'||!functioning(t)||!['quarry','mine','forester'].includes(r))return failure('OWNERSHIP','Assign crews only to functioning public extraction works on owned land.');
  if(c.workers>w.labor)return failure('LABOR','Available labor cannot cover this crew.');return {ok:true};
 }
 if(c.type==='logistics.haul'){
  const s=l.stores.find(s=>s.tile===c.tile);if(!s||w.map.tiles[c.tile].owner!=='public'||!Object.hasOwn(s.goods,c.commodity)||(s.goods[c.commodity]??0)<c.quantity)return failure('STOCK','Haul actual publicly owned material at this deposit.');
  const p=route(w,s.node,'city',c.quantity);return !p?failure('ROUTE','No connected road with free capacity.'):w.treasury<p.cost?failure('FUNDS','Freight requires existing treasury coins.'):{ok:true};
 }
 if(!Object.hasOwn(w.content.commodities,c.commodity)||c.commodity==='grain'||!['buy','sell'].includes(c.direction))return failure('TRADE','Trade a defined non-grain commodity and explicit buy/sell direction.');
 const buy=c.direction==='buy',from=buy?'external':'city',to=buy?'city':'external',p=route(w,from,to,c.quantity),price=l.market.prices[c.commodity]*c.quantity;
 if(!p)return failure('ROUTE','No currently navigable external route with capacity.');
 if((buy?l.market.goods[c.commodity]:publicStock(w,c.commodity))<c.quantity)return failure('STOCK','Seller lacks this finite commodity stock.');
 if((buy?w.treasury:l.market.cash)<price+(buy?p.cost:0)||(!buy&&w.treasury<p.cost))return failure('FUNDS','Buyer and freight payer must hold real coins.');return {ok:true};
}
export function ship(w,{from,to,commodity,quantity,owner='public',plan}){
 const l=w.logistics,p={id:l.nextShipment++,commodity,quantity,owner,depart:w.day,status:'transit',node:from,to,edge:null,due:0,path:[],reroutes:0};launch(w,p,from,to,quantity,plan);l.shipments.push(p);return p;
}
export function executeLogisticsCommand(w,c){
 const valid=validateLogisticsCommand(w,c);if(!valid.ok)return valid;const l=w.logistics;
 if(c.type==='logistics.remit'){
  const plan=route(w,'city','n3',c.quantity);w.grain-=c.quantity;w.stats.grainLedger.aid+=c.quantity;w.treasury-=plan.cost;l.freight+=plan.cost;
  ship(w,{from:'city',to:'n3',commodity:'grain',quantity:c.quantity,plan});return {ok:true};
 }
 if(c.type==='logistics.purchaseProduct'){
  const plan=route(w,'estate'+c.estate,'city',c.quantity),price=c.quantity*l.market.prices[c.commodity],owner=w.society.tenures.find(t=>t.estate===c.estate).owner;
  l.productStores[c.estate].goods[c.commodity]-=c.quantity;w.treasury-=price+plan.cost;changeGroupWealth(w,owner,price);l.freight+=plan.cost;
  ship(w,{from:'estate'+c.estate,to:'city',commodity:c.commodity,quantity:c.quantity,plan});syncProducts(w);return {ok:true};
 }
 if(c.type==='logistics.extract'){l.workers[c.tile]=c.workers;return {ok:true};}
 if(c.type==='logistics.crop'){const e=w.estates[c.estate],actor=w.society.actors.find(a=>a.id===w.society.player),payer=w.society.groups.find(g=>g.id===actor.group),artisan=w.society.groups.find(g=>g.cohort===2);const seed=newContracts(w)&&c.crop==='grain'?0:20;e.grain-=seed;w.stats.consumed+=seed;for(const [g,q] of [[payer,-5],[artisan,5]]){g.wealth+=q;w.cohorts[g.cohort].wealth+=q;w.society.aggregate[g.cohort].wealth+=q;}Object.assign(l.crops[c.estate],{crop:c.crop,planted:w.day,lastHarvest:w.day});if(newContracts(w))l.crops[c.estate].work=c.crop==='grain'?createStapleWork(w,l.crops[c.estate]):null;cropChanged(w,c.estate,c.crop);return {ok:true};}
 if(c.type==='logistics.haul'){const s=l.stores.find(s=>s.tile===c.tile),plan=route(w,s.node,'city',c.quantity);s.goods[c.commodity]-=c.quantity;w.treasury-=plan.cost;l.freight+=plan.cost;ship(w,{from:s.node,to:'city',commodity:c.commodity,quantity:c.quantity,plan});return {ok:true};}
 const buy=c.direction==='buy',from=buy?'external':'city',to=buy?'city':'external',plan=route(w,from,to,c.quantity),price=l.market.prices[c.commodity]*c.quantity;
 if(buy){l.market.goods[c.commodity]-=c.quantity;w.treasury-=price+plan.cost;l.market.cash+=price;l.market.received+=price;}
 else{changePublic(w,c.commodity,-c.quantity);l.market.cash-=price;w.treasury+=price-plan.cost;l.market.spent+=price;}
 l.freight+=plan.cost;ship(w,{from,to,commodity:c.commodity,quantity:c.quantity,plan});return {ok:true};
}
// A colony's land fed its people with something to spare in an ordinary year: Cato and Varro reckon on four to ten
// times the seed. Estates bring in about two-fifths more grain than the town eats when it is founded, so it can grow
// until its land is full, and a run of bad years or worn-out soil bites.
export function harvestCrops(w){
 let total=0,tax=0,harvested=false;const labor=clamp(Math.floor(w.labor*100/Math.max(1,w.baseLabor)),20,100),traction=w.herds[0].count>=20&&w.logistics.grazing[0].disease===0?105:90,tools=w.tools>=20?105:95;
 for(const a of w.logistics.crops){const crop=w.content.crops[a.crop];if((w.day-1)%360+1!==harvestDayOf(w,crop)||a.lastHarvest===w.day||w.day-a.planted<30||!bearing(w,a.estate))continue;
  const e=w.estates[a.estate],variation=90+keyedRandom(w.seed,'yield',e.id+':'+w.day)%21;
  const contracted=newContracts(w);
  const worked=contracted&&a.crop==='grain'?stapleYieldFactor(w,a):-1;
  const q=cropQuantity(e,crop,w.harvestForecast,labor,traction,tools,variation,contracted&&crop.commodity==='grain',worked);
  a.lastHarvest=w.day;harvested=true;
  if(crop.commodity==='grain'){const share=Math.floor(q*w.taxRate/100);e.grain+=q-share;tenantHarvest(w,e,q,q-share);total+=q;tax+=share;}
  else{w.logistics.privateInventory[e.owner][crop.commodity]+=q;produceCommodity(w,crop.commodity,q);w.stats.commodityProduced[crop.commodity]=(w.stats.commodityProduced[crop.commodity]??0)+q;}
  e.soil=clamp(e.soil+(w.conserve?1:-1),55,100);
 }
 if(total||tax){w.grain+=tax;w.stats.grainLedger.harvest+=tax;w.stats.produced+=total;w.stats.harvest=total;w.stats.lastHarvest=total;}
 if(harvested){const worn=Math.min(w.tools,8);w.tools-=worn;consumeCommodity(w,'tools',worn);}
 return {total,tax,labor};
}
const timelines=new WeakMap();
function timelineFor(w){const exact=!!w.options.constitutionRevision,key=w.seed+'|'+w.startYearBCE+'|'+w.historyMode+'|'+exact;let t=timelines.get(w);if(!t||t.key!==key){t={key,events:w.startYearBCE>=1?scheduleTimeline(w.seed,w.startYearBCE,w.historyMode,exact):[]};timelines.set(w,t);}return t.events;}
function strategic(w,ctx){
 const s=w.logistics.strategic;
 if(s.until&&w.day>s.until){Object.assign(s,{roadSecurityDelta:0,seaSecurityDelta:0,militaryDemandBp:10000,externalSupplyBp:10000,until:0});}
 for(const event of timelineFor(w))if(event.day===w.day&&!s.applied.includes(event.id)){
  s.applied.push(event.id);Object.assign(s,event.modifiers,{until:w.day+event.duration});ctx.report?.('region',event.title,event.text,'significant');
 }
}
export function advanceLogistics(w,ctx={}){
 const l=w.logistics;strategic(w,ctx);
 graphPass(w,()=>{
 for(const p of activeLegacy(w)){const s=w.shipments[Number(p.shipment)];if(s?.status!=='transit')continue;step(w,p,s.quantity);
  // A shorter way round does not bring the cargo in before the day it was contracted for.
  if(p.edge&&p.path.length===1&&p.due<s.arrival)p.due=s.arrival;}
 for(const p of l.shipments)if(p.status!=='arrived'&&step(w,p,p.quantity)){
  if(p.commodity==='grain'){
   const neighbor=w.neighbors.find(n=>'n'+n.id===p.to);neighbor.grain+=p.quantity;
   if(p.purpose==='aid'){
    neighbor.trust=clamp(neighbor.trust+15,0,100);
    w.society.relations.find(r=>r.neighbor===neighbor.id).trust=neighbor.trust;
    neighbor.memories.push({day:w.day,action:'aid'});if(neighbor.memories.length>20)neighbor.memories.shift();
   }
  }
  else if(p.to==='city'){if(p.owner==='shops')l.privateInventory[TRADERS][p.commodity]+=p.quantity;else changePublic(w,p.commodity,p.quantity);}else l.market.goods[p.commodity]+=p.quantity;
  p.status='arrived';p.edge=null;p.due=0;p.path=[];if(p.owner==='public')ctx.report?.('region','Material delivered',p.quantity+' '+p.commodity+' reached '+p.to+'.');
 }
 });
}
/** Shares of a hill's ore by the worth of its lode: poor, fair, good, rich. */
export const LODE_WEIGHTS=Object.freeze([1,2,3,6]);
export function monthlyLogistics(w,ctx={}){
 const l=w.logistics;let labor=w.labor;
 for(const t of builtTiles(w)){const b=t.building,d=getBuildings(w)[b.type],p=d?.production;if(!functioning(t))continue;
  if(p&&labor>=p.labor&&t.owner==='public'&&!Object.entries(p.inputs).some(([k,q])=>publicStock(w,k)<q)&&!(w.settlement&&storesFull(w,p.outputs))){
   labor-=p.labor;for(const [k,q] of Object.entries(p.inputs)){changePublic(w,k,-q);consumeCommodity(w,k,q);}for(const [k,q] of Object.entries(p.outputs)){changePublic(w,k,q);produceCommodity(w,k,q);w.stats.commodityProduced[k]=(w.stats.commodityProduced[k]??0)+q;}
  }
  const r=d?.role,k=r==='quarry'?'stone':r==='mine'?'ore':r==='forester'?'timber':null;if(!k||t.owner!=='public')continue;
  const workers=Math.min(l.workers[t.id]??8,labor),deposit=l.deposits.find(a=>a.commodity===k&&a.remaining>0&&(a.tile===t.id||k==='timber'&&adj(w,t).some(n=>n.id===a.tile))&&w.map.tiles[a.tile].owner==='public');
  if(!deposit||workers<1||w.tools<1)continue;
  const q=Math.min(deposit.remaining,workers*(k==='ore'?2:k==='timber'&&w.conserve?1:3),k==='ore'?w.timber*2:1000000);if(!q)continue;
  labor-=workers;w.tools--;consumeCommodity(w,'tools',1);if(k==='ore'){const fuel=Math.ceil(q/2);w.timber-=fuel;consumeCommodity(w,'timber',fuel);}
  deposit.remaining-=q;l.stores.find(s=>s.tile===deposit.tile).goods[k]+=q;produceCommodity(w,k,q);if(k!=='ore')w.stats.resourceProduced[k]+=q;else w.stats.commodityProduced.ore=(w.stats.commodityProduced.ore??0)+q;
 }
 for(let smithies=builtTiles(w).filter(t=>functioning(t)&&role(w,t)==='smithy'&&t.owner==='public').length;smithies>0;smithies--){
  const q=Math.min(w.ore,w.timber,Math.min(8,labor));if(q){labor-=q;w.ore-=q;w.timber-=q;w.iron+=q;consumeCommodity(w,'ore',q);consumeCommodity(w,'timber',q);produceCommodity(w,'iron',q);w.stats.resourceProduced.iron+=q;}
  const tools=Math.min(w.iron,4,Math.floor(labor/2));labor-=tools*2;w.iron-=tools;w.tools+=tools;consumeCommodity(w,'iron',tools);produceCommodity(w,'tools',tools);w.stats.resourceProduced.tools+=tools;
 }
 let growth=w.conserve?12:l.grazing.some(g=>g.grass<40&&adj(w,w.map.tiles[g.tile]).some(t=>t.terrain==='forest'))?1:3;
 let timber=0,stone=0,iron=0;
 for(const d of l.deposits){
  if(d.commodity==='timber'){
   if(growth){const q=Math.min(growth,d.capacity-d.remaining);d.remaining+=q;growth-=q;}
   timber+=d.remaining;
  }else if(d.commodity==='stone')stone+=d.remaining;
  else iron+=d.remaining;
 }
 w.deposits.stone=stone;w.deposits.iron=iron;w.deposits.timber=timber;
 graphPass(w,()=>{for(const s of l.stores)if(s.goods.timber||s.goods.stone||s.goods.ore)for(const [k,stock] of Object.entries(s.goods))if(stock>0&&w.map.tiles[s.tile].owner==='public'){
  const q=Math.min(stock,150),plan=route(w,s.node,'city',q);if(plan&&w.treasury>=plan.cost){s.goods[k]-=q;w.treasury-=plan.cost;l.freight+=plan.cost;ship(w,{from:s.node,to:'city',commodity:k,quantity:q,plan});}
 }});
 consumeMeat(w);labor=wildlife(w,labor);animals(w);urban(w,labor,ctx);syncProducts(w);
 l.monthAudits.push({day:w.day,balance:commodityBalance(w)});if(l.monthAudits.length>120)l.monthAudits.shift();
}
function animals(w){
 const l=w.logistics;
 let pastures=0;
 for(const t of builtTiles(w))if(functioning(t)&&role(w,t)==='pasture')pastures+=40;
 for(const g of l.grazing){
  const h=w.herds[g.herd];
  let nearby=0;
  for(const n of adj(w,w.map.tiles[g.tile]))if(n.terrain==='grass'||n.terrain==='field')nearby++;
  const draw=daysPlayed(w)>360?keyedRandom(w.seed,'herd-disease',w.day,h.id)%100:100;
  const result=economy.graze(w.day,h.count,h.species==='cattle',w.herds[0].count*2+w.herds[1].count,
    pastures,nearby,g.grass,g.disease,w.conserve,draw);
  g.grass=result&255;
  g.disease=(result>>>8)&255;
  h.count=Math.floor(result/131072);
  if(result&65536)animalOutput(w,g.estate,'meat',6);
  h.pasture=g.grass;
 }
 w.pasture=Math.floor(l.grazing.reduce((n,g)=>n+g.grass,0)/l.grazing.length);
 if(w.day%90===0)animalOutput(w,l.grazing[1].estate,'wool',Math.floor(w.herds[1].count/2));
}
function animalOutput(w,estate,k,q){w.logistics.productStores[estate].goods[k]+=q;produceCommodity(w,k,q);w.stats[k]+=q;w.stats.commodityProduced[k]=(w.stats.commodityProduced[k]??0)+q;}
export function syncProducts(w){
 const l=w.logistics;l.products=w.cohorts.map(()=>({wool:0,meat:0}));
 for(const s of l.productStores)for(const k of ['wool','meat'])l.products[w.estates[s.estate].owner][k]+=s.goods[k];
 Object.assign(l.productLedger,{woolProduced:l.ledger.wool.produced,meatProduced:l.ledger.meat.produced,meatConsumed:l.ledger.meat.consumed});
}
function consumeMeat(w){
 reconcileSociety(w);const l=w.logistics;
 function meal(g,q){if(!q)return;consumeCommodity(w,'meat',q);const food=Math.min(10,Math.floor(q*100/Math.max(1,g.count))),health=Math.min(3,q);g.food=clamp(g.food+food,0,100);g.health=clamp(g.health+health,0,100);}
 for(const s of l.productStores){const g=w.society.groups.find(g=>g.id===title(w,s.estate)),q=g.count?Math.min(6,s.goods.meat):0;s.goods.meat-=q;meal(g,q);}
 const q=Math.min(publicStock(w,'meat'),Math.ceil(w.population/10));changePublic(w,'meat',-q);
 const shares=allocate(q,w.society.groups.map(g=>g.count));w.society.groups.forEach((g,i)=>meal(g,shares[i]));
 // Publish detailed index changes without redistributing them as aggregate deltas.
 for(const c of w.cohorts)for(const k of ['food','health']){c[k]=c.count?Math.floor(w.society.groups.filter(g=>g.cohort===c.id).reduce((n,g)=>n+g[k]*g.count,0)/c.count):0;w.society.aggregate[c.id][k]=c[k];}
 w.health=Math.floor(w.cohorts.reduce((n,c)=>n+c.health*c.count,0)/Math.max(1,w.population));
}
function wildlife(w,labor){
 const l=w.logistics,{tiles,width,height}=w.map;
 const nearby=[];
 for(const z of l.wildlife){
  const t=tiles[z.tile],forest=t.terrain==='forest'&&!t.building&&!t.road;
  const d=forest?l.deposits.find(d=>d.tile===z.tile&&d.commodity==='timber'):null;
  const update=economy.habitat(forest,d?.remaining??0,d?.capacity??0,z.population,w.day%90===0);
  z.capacity=update&15;z.population=update>>4&15;
  z.displaced+=update>>8&15;z.born+=update>>12;
  if(z.population&&keyedRandom(w.seed,'wildlife-crops',w.day,z.tile)%3===0){
   // Row-major order gives the same keyed target as filtering the whole
   // estate list. Only thirteen parcels can lie in a radius-two diamond.
   nearby.length=0;
   for(let y=Math.max(0,t.y-2);y<=Math.min(height-1,t.y+2);y++){
    const reach=2-Math.abs(y-t.y);
    for(let x=Math.max(0,t.x-reach);x<=Math.min(width-1,t.x+reach);x++){
     const id=tiles[y*width+x].estateId;
     if(id!==undefined)nearby.push(id);
    }
   }
   if(nearby.length){
    const e=w.estates[nearby[keyedRandom(w.seed,'wildlife-target',w.day,z.tile)%nearby.length]];
    const q=Math.min(e.grain,z.population);
    e.grain-=q;z.cropLoss+=q;w.stats.losses+=q;
   }
  }
  for(const g of l.grazing)if(z.population&&Math.abs(t.x-w.map.tiles[g.tile].x)+Math.abs(t.y-w.map.tiles[g.tile].y)<=2&&w.herds[g.herd].count>5&&keyedRandom(w.seed,'wildlife-predation',w.day,z.tile,g.herd)%12===0){w.herds[g.herd].count--;z.herdLoss++;}
  if(!w.conserve&&w.day%90===0&&z.population>2&&t.owner==='public'&&(w.peers||w.authority.spend)&&w.tools>0&&w.timber>0&&labor>=3){
   labor-=3;z.population--;z.hunted++;w.timber--;consumeCommodity(w,'timber',1);changePublic(w,'meat',6);produceCommodity(w,'meat',6);w.stats.meat+=6;w.stats.commodityProduced.meat=(w.stats.commodityProduced.meat??0)+6;
  }
 }
 return labor;
}
function urban(w,labor,ctx){
 const l=w.logistics,reached=access(w),market=complete(w,'market');l.privateReviews++;
 l.landValues=w.map.tiles.filter(t=>t.owner==='private'&&t.terrain==='grass').map(t=>({tile:t.id,value:120+(hasRoadAccess(w.map,t.id,reached)?100:0)+(market?30:0)}));
 if(w.constitution){workshopsMonth(w,labor);return;}
 // Private workshops buy actual public materials with existing owner capital.
 const definitions=Object.entries(getBuildings(w)).filter(([,d])=>d.role==='producer'&&integer(d.days,1,1000)&&Object.keys(d.production.inputs).length>0&&Object.keys(d.production.outputs).some(k=>l.privateInventory[3][k]<100));
 for(const t of builtTiles(w).filter(t=>t.owner==='private'&&functioning(t)&&role(w,t)==='producer'&&hasRoadAccess(w.map,t.id,reached))){
  const p=getBuildings(w)[t.building.type].production,owner=3;if(labor<p.labor)continue;
  const purchases=Object.entries(p.inputs).map(([k,q])=>({k,q:Math.max(0,q-l.privateInventory[owner][k])})),cost=purchases.reduce((n,a)=>n+a.q*(l.market.prices[a.k]??2),0);
  if(cost&&(w.peers||w.authority.trade&&w.authority.spend)&&w.cohorts[owner].wealth>=cost&&purchases.every(a=>publicStock(w,a.k)>=a.q)){
   for(const a of purchases){changePublic(w,a.k,-a.q);l.privateInventory[owner][a.k]+=a.q;}w.cohorts[owner].wealth-=cost;w.treasury+=cost;
  }
  if(Object.entries(p.inputs).some(([k,q])=>l.privateInventory[owner][k]<q))continue;
  labor-=p.labor;for(const [k,q] of Object.entries(p.inputs)){l.privateInventory[owner][k]-=q;consumeCommodity(w,k,q);}for(const [k,q] of Object.entries(p.outputs)){l.privateInventory[owner][k]+=q;produceCommodity(w,k,q);w.stats.commodityProduced[k]=(w.stats.commodityProduced[k]??0)+q;}
  for(const k of Object.keys(p.outputs))if((w.peers||w.authority.trade&&w.authority.spend)&&publicStock(w,k)<20){const price=l.market.prices[k]??2,q=Math.min(10,l.privateInventory[owner][k],20-publicStock(w,k),Math.floor(w.treasury/price));if(q){l.privateInventory[owner][k]-=q;changePublic(w,k,q);w.treasury-=q*price;w.cohorts[owner].wealth+=q*price;}}
 }
 if(!definitions.length||w.population*100>=w.housing*85||w.map.tiles.some(t=>t.building?.private&&role(w,t)==='producer'))return;
 const [id,d]=definitions.find(([,d])=>Object.entries(d.production.inputs).every(([k,q])=>publicStock(w,k)>=q))??[];if(!d||w.cohorts[3].wealth<d.cost+100||w.timber<d.timber||w.stone<d.stone||Object.entries(d.materials??{}).some(([k,q])=>publicStock(w,k)<q+(k==='timber'?d.timber:k==='stone'?d.stone:0))||labor<d.production.labor||!w.peers&&(!w.authority.trade||!w.authority.spend))return;
 const t=w.map.tiles.find(t=>t.owner==='private'&&t.terrain==='grass'&&!t.building&&!t.road&&hasRoadAccess(w.map,t.id,reached)&&(!d.terrain||d.terrain===t.terrain)&&(!d.adjacentTerrain||adj(w,t).some(n=>n.terrain===d.adjacentTerrain)));if(!t)return;
 w.cohorts[3].wealth-=d.cost;w.treasury+=d.cost;w.timber-=d.timber;w.stone-=d.stone;consumeCommodity(w,'timber',d.timber);consumeCommodity(w,'stone',d.stone);for(const [k,q] of Object.entries(d.materials??{})){changePublic(w,k,-q);consumeCommodity(w,k,q);}
 t.building={type:id,progress:0,level:1,condition:100,work:0,required:d.days*6,started:w.day,private:true};touchBuilt(w);ctx.schedule?.(w.day+1,2,'construction',{tile:t.id});ctx.refresh?.();ctx.report?.('economy','Private workshop commissioned','Connected streets and finite family capital fund a privately owned workshop.');
}
/** What the wars told of so far do to roads, seas, demand and supply today. */
function strategicBy(w,timeline,applied){
 const last=timeline.filter(e=>applied.includes(e.id)).at(-1),until=last?last.day+last.duration:0,active=last&&w.day<=until;
 return {roadSecurityDelta:active?last.modifiers.roadSecurityDelta:0,seaSecurityDelta:active?last.modifiers.seaSecurityDelta:0,militaryDemandBp:active?last.modifiers.militaryDemandBp:10000,externalSupplyBp:active?last.modifiers.externalSupplyBp:10000,until:active?until:0};
}
/** A campaign saved before the war had its days by the sun takes it up where it now stands. */
export function redateWar(w){const timeline=timelineFor(w),applied=timeline.filter(e=>e.day<=w.day).map(e=>e.id);w.logistics.strategic={applied,...strategicBy(w,timeline,applied)};}
function rec(v,keys){if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).sort().join(' ')!==keys.split(' ').sort().join(' '))throw new Error('Invalid logistics record');}
function inventory(w,v){rec(v,Object.keys(w.content.commodities).join(' '));for(const q of Object.values(v))if(!integer(q))throw new Error('Invalid logistics inventory');}
export function validateLogistics(w){
 const maxTile=w.map.tiles.length-1;
 const l=w.logistics;rec(l,'version deposits stores workers crops privateInventory market shipments nextShipment legacy freight ledger strategic grazing products productStores productLedger wildlife landValues privateReviews monthAudits');
 if(l.version!==2||!integer(l.nextShipment)||!integer(l.freight)||!integer(l.privateReviews))throw new Error('Invalid logistics metadata');
 const set=new Set();for(const d of l.deposits){rec(d,'tile commodity remaining capacity');const key=d.tile+':'+d.commodity;if(set.has(key)||!integer(d.tile,0,maxTile)||!['stone','ore','timber'].includes(d.commodity)||!integer(d.remaining,0,d.capacity)||!integer(d.capacity))throw new Error('Invalid spatial deposit');set.add(key);}
 if(l.deposits.length>(w.map.width===28?784:2*w.map.tiles.length)||l.stores.length>(w.map.width===28?400:w.map.tiles.length)||l.crops.length!==20||l.privateInventory.length!==4||l.products.length!==4||l.grazing.length!==2)throw new Error('Invalid logistics bounds');
 const stores=new Set();for(const s of l.stores){rec(s,'node tile goods');if(s.node!=='tile'+s.tile||!integer(s.tile,0,maxTile)||stores.has(s.tile)||!l.deposits.some(d=>d.tile===s.tile))throw new Error('Invalid deposit store');stores.add(s.tile);rec(s.goods,'ore stone timber');if(Object.values(s.goods).some(q=>!integer(q)))throw new Error('Invalid logistics inventory');}
 if(l.deposits.some(d=>!stores.has(d.tile)))throw new Error('Missing spatial deposit store');
 for(const [key,n] of Object.entries(l.workers))if(!/^\d+$/.test(key)||!integer(+key,0,maxTile)||!integer(n,1,24))throw new Error('Invalid extraction workers');
 for(const [i,a] of l.crops.entries()){rec(a,'estate crop planted lastHarvest'+(newContracts(w)?' work':''));if(newContracts(w))validateStapleWork(w,a);if(a.estate!==i||!Object.hasOwn(w.content.crops,a.crop)||!integer(a.planted,0,w.day)||!integer(a.lastHarvest,0,w.day))throw new Error('Invalid assigned crop');}
 for(const v of l.privateInventory){inventory(w,v);if(v.grain!==0)throw new Error('Duplicate private grain');}
 rec(l.market,'node cash goods prices spent received');inventory(w,l.market.goods);if(l.market.goods.grain!==0)throw new Error('Untracked external grain boundary');rec(l.market.prices,Object.keys(w.content.commodities).join(' '));if(l.market.node!=='external'||!integer(l.market.cash)||!integer(l.market.spent)||!integer(l.market.received)||Object.values(l.market.prices).some(p=>!integer(p,1,10000)))throw new Error('Invalid finite external market');
 for(const [key,commodity] of [['stone','stone'],['iron','ore'],['timber','timber']])if(w.deposits[key]!==l.deposits.filter(d=>d.commodity===commodity).reduce((n,d)=>n+d.remaining,0))throw new Error('Spatial deposits do not reconcile');
 const graph=logisticsGraph(w),nodes=new Set(graph.nodes.map(n=>n.id)),edges=new Set(graph.edges.map(e=>e.id));
 function path(p,q){if(!integer(p.freightRemaining)||!nodes.has(p.node)||!nodes.has(p.to)||!Array.isArray(p.path)||p.path.length>512||p.path.some(id=>!edges.has(id))||!integer(p.due,0,w.day+360)||!integer(p.reroutes)||!['transit','held','arrived'].includes(p.status)||p.edge!==null&&!edges.has(p.edge)||p.edge!==null&&p.due<=w.day||!integer(q,1,1000000))throw new Error('Invalid routed cargo');if(p.edge!==null&&(graph.edges.find(e=>e.id===p.edge).from!==p.node||p.path[0]!==p.edge)||p.status==='held'&&(p.edge!==null||p.due!==0)||p.status==='arrived'&&(p.node!==p.to||p.edge!==null||p.path.length))throw new Error('Invalid routed cargo position');let node=p.node;for(const id of p.path){const edge=graph.edges.find(e=>e.id===id);if(edge.from!==node)throw new Error('Disconnected cargo path');node=edge.to;}if(p.path.length&&node!==p.to)throw new Error('Wrong cargo destination');}
 const ids=new Set();if(l.shipments.length>100000)throw new Error('Too many logistics shipments');for(const s of l.shipments){
  const aid=Object.hasOwn(s,'purpose');
  rec(s,'id commodity quantity owner depart status node to edge due path reroutes freightRemaining'+(aid?' purpose':''));
  const grainAllowed=aid?w.options.contractRevision==='contracts-v1'&&s.purpose==='aid'&&s.commodity==='grain'&&s.quantity===200&&w.neighbors.some(n=>'n'+n.id===s.to):w.options.scenario===SICILY_ID&&s.to==='n3';
  if(!integer(s.id,0,l.nextShipment-1)||ids.has(s.id)||!Object.hasOwn(w.content.commodities,s.commodity)||(s.commodity==='grain'||aid)&&!grainAllowed||s.owner!=='public'&&!(w.settlement&&s.owner==='trade')&&!(w.constitution&&s.owner==='shops')||!integer(s.depart,0,w.day))throw new Error('Invalid material shipment');
  ids.add(s.id);path(s,s.quantity);
  if(aid&&(s.status==='transit'&&s.edge===null||s.status==='held'&&s.node===s.to||s.depart===w.day&&s.node!=='city'))throw new Error('Invalid aid cargo position');
  if(s.status==='arrived'&&(s.node!==s.to||s.edge!==null||s.path.length))throw new Error('Invalid material arrival');
 }
 if(w.options.contractRevision==='contracts-v1'&&l.shipments.filter(s=>s.commodity==='grain').reduce((n,s)=>n+s.quantity,0)>w.stats.grainLedger.aid)throw new Error('Regional aid cargo exceeds the recorded grain debit');
 for(const [id,p] of Object.entries(l.legacy)){rec(p,'shipment node to edge due path reroutes status freightRemaining');const s=w.shipments[Number(id)];if(!/^(0|[1-9]\d*)$/.test(id)||!s||p.shipment!==id||p.to!=='city'||s.status==='arrived'&&p.status!=='arrived'||s.status==='transit'&&p.status==='arrived')throw new Error('Invalid legacy route reference');path(p,s.quantity);if(s.depart===w.day&&(p.node!=='n'+s.from||!p.edge?.startsWith('r'+s.route+':')))throw new Error('Invalid shipment departure');}
 for(const s of w.shipments)if(!Object.hasOwn(l.legacy,String(s.id)))throw new Error('Missing native grain route metadata');
 for(const k of Object.keys(w.content.commodities).filter(k=>k!=='grain')){const v=l.ledger[k];rec(v,'initial produced consumed boundaryIn boundaryOut');if(Object.values(v).some(n=>!integer(n)))throw new Error('Invalid commodity ledger');}
 rec(l.ledger,Object.keys(w.content.commodities).filter(k=>k!=='grain').join(' '));for(const b of Object.values(commodityBalance(w)))if(b.error!==0)throw new Error('Commodity ledger does not reconcile');
 rec(l.strategic,'applied roadSecurityDelta seaSecurityDelta militaryDemandBp externalSupplyBp until');const timeline=timelineFor(w);if(!Array.isArray(l.strategic.applied)||new Set(l.strategic.applied).size!==l.strategic.applied.length||l.strategic.applied.some(id=>!timeline.some(e=>e.id===id&&e.day<=w.day))||!integer(l.strategic.roadSecurityDelta,-10000,0)||!integer(l.strategic.seaSecurityDelta,-10000,0)||!integer(l.strategic.militaryDemandBp,10000,20000)||!integer(l.strategic.externalSupplyBp,0,10000)||!integer(l.strategic.until,0,w.day+540))throw new Error('Invalid strategic conditions');
 for(const [key,expected] of Object.entries(strategicBy(w,timeline,l.strategic.applied)))if(l.strategic[key]!==expected)throw new Error('Strategic conditions do not match chronology');
 for(const [i,g] of l.grazing.entries()){rec(g,'herd estate tile grass disease');if(g.herd!==i||!integer(g.estate,0,19)||!integer(g.tile,0,maxTile)||w.map.tiles[g.tile].estateId!==g.estate||!integer(g.grass,0,100)||!integer(g.disease,0,100)||g.grass!==w.herds[i].pasture)throw new Error('Invalid grazing ecology');}
 if(!Array.isArray(l.productStores)||l.productStores.length!==20)throw new Error('Invalid animal store bounds');
 const expectedProducts=w.cohorts.map(()=>({wool:0,meat:0}));
 for(const [i,s] of l.productStores.entries()){rec(s,'estate goods');rec(s.goods,'wool meat');if(s.estate!==i||Object.values(s.goods).some(q=>!integer(q)))throw new Error('Invalid estate animal stock');for(const k of ['wool','meat'])expectedProducts[w.estates[i].owner][k]+=s.goods[k];}
 for(const [i,p] of l.products.entries()){rec(p,'wool meat');if(!integer(p.wool)||!integer(p.meat)||p.wool!==expectedProducts[i].wool||p.meat!==expectedProducts[i].meat)throw new Error('Invalid animal product compatibility view');}
 rec(l.productLedger,'woolProduced meatProduced meatConsumed');if(l.productLedger.woolProduced!==l.ledger.wool.produced||l.productLedger.meatProduced!==l.ledger.meat.produced||l.productLedger.meatConsumed!==l.ledger.meat.consumed)throw new Error('Animal product ledger does not reconcile');
 if(!Array.isArray(l.wildlife)||l.wildlife.length>32)throw new Error('Invalid wildlife bounds');const habitats=new Set();
 for(const z of l.wildlife){rec(z,'tile population capacity initial born hunted displaced cropLoss herdLoss');if(!integer(z.tile,0,maxTile)||habitats.has(z.tile)||!l.deposits.some(d=>d.tile===z.tile&&d.commodity==='timber')||!integer(z.population,0,12)||!integer(z.capacity,0,12)||!integer(z.initial,0,12)||['born','hunted','displaced','cropLoss','herdLoss'].some(k=>!integer(z[k]))||z.population!==z.initial+z.born-z.hunted-z.displaced)throw new Error('Invalid spatial wildlife');habitats.add(z.tile);}
 for(const v of l.landValues){rec(v,'tile value');if(!integer(v.tile,0,maxTile)||!integer(v.value,1,10000))throw new Error('Invalid urban land value');}if(l.landValues.length>w.map.tiles.length||l.monthAudits.length>120)throw new Error('Invalid economic history bounds');
 let day=-1;for(const a of l.monthAudits){rec(a,'day balance');if(!integer(a.day,day+1,w.day)||a.day%30)throw new Error('Invalid monthly audit date');day=a.day;rec(a.balance,Object.keys(l.ledger).join(' '));for(const b of Object.values(a.balance)){rec(b,'actual expected error');if(!integer(b.actual)||!integer(b.expected)||b.error!==0)throw new Error('Invalid monthly conservation audit');}}
 return true;
}

// A carrier contracts the first leg. At a junction the factors can change
// carriers, exactly as they do for a shipment already under way.
export function charterPlan(w,id,quantity) {
 const graph=regionalGraph(w), edge=graph.edges.find(x=>x.id==='r'+id+':a');
 const used=usedEdges(w), opts=routeOptions(w,quantity);
 if(!edge||!edgeAvailable(edge,opts,used))return null;
 const onward=planRoute(graph,edge.to,'city',opts,used);
 if(!onward)return null;
 return {edges:[edge.id,...onward.edges],days:edge.days+onward.days,
   cost:Math.ceil(quantity*edge.cost/100)+onward.cost};
}

export function carrierList(w) {
 return graphPass(w,()=>{
  const graph=regionalGraph(w), used=usedEdges(w);
  return w.routes.map(r=>{
   const edge=graph.edges.find(x=>x.id==='r'+r.id+':a');
   const free=Math.max(0,edge.capacity-(used[edge.id]||0));
   let low=0,high=Math.min(free,10000);
   while(low<high){
    const mid=Math.ceil((low+high)/2);
    if(charterPlan(w,r.id,mid))low=mid;
    else high=mid-1;
   }
   const reason=low?'':!r.open?'Closed':r.closedUntil>w.day?'Closed for '+(r.closedUntil-w.day)+' days':
    r.condition<20?'Needs repairs':!edge.open?'Needs a landing':!free?'Fully booked':
    r.type==='river'&&waterState(w)==='dry'?'Low water':r.type==='river'&&waterState(w)==='storm'?'High water':'No onward passage';
   return {id:r.id,from:r.from,type:r.type,capacity:low,reason,firstDays:edge.days};
  });
 });
}

// Arrival events are checkpoints. A convoy still on its first leg must
// include the rest of the itinerary when reporting its expected delivery.
export function grainJourney(w,s,day=w.day) {
 const p=w.logistics?.legacy?.[s.id];
 const held=p?.status==='held';
 const routeDays=id=>w.routes[Number(id.match(/^r(\d+):/)?.[1])]?.travelDays??2;
 const onward=(p?.path??[]).slice(p?.edge?1:0).reduce((sum,id)=>{
  const d=routeDays(id);
  return sum+Math.max(1,id.endsWith(':a')?Math.floor(d/2):Math.ceil(d/2));
 },0);
 const eta=s.arrival+onward;
 const span=Math.max(1,eta-s.depart);
 const progress=held ? 0.5 : Math.max(0,Math.min(1,(day-s.depart)/span));
 return {held,eta:held?null:eta,span,progress};
}
