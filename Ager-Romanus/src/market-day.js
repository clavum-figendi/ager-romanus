import { localSurvey } from './survey-economy.js';
import {newContracts} from './contracts.js';
import {NUNDINAE} from './civil-calendar.js';
import {builtTiles,functioning} from './built.js';
import {neighbours} from './quarter.js';
import {publicStock,changePublic,consumeCommodity,produceCommodity} from './logistics.js';
import {changeGroupWealth,reconcileSociety} from './society.js';
import { notYours } from './polity/state.js';

// A regional theme, not a claim that the excavated town exported this
// particular product in its foundation year. Contractors supply the balance.
export const districts={
 ostia:['salt','Tiber mouth','Shallow pans behind the Tyrrhenian shore catch brine. A short journey inland brings salt to the river crossing.'],
 agyrium:['cloth','Sicilian uplands','Flocks graze the ridges above the Chrysas valley. Wool travels down from the hills to household looms.'],
 cosa:['fish','Lagoon shore','The promontory looks over the lagoons of Orbetello. Fish baskets must climb from the shore to the hilltop town.'],
 tarracina:['fish','Anxur beach','Crews draw their boats up on the sand. The morning catch goes uphill in baskets while the nets dry on the beach.'],
 fregellae:['tiles','Liris crossing','At the crossing of the Via Latina, river clay and a supply of firewood make heavy kiln loads practical.'],
 'alba-fucens':['cloth','Fucine basin','Sheep move between the high Apennine pastures and lower winter grazing. Fleeces can travel farther than fresh milk.'],
 paestum:['oil','Sele plain','Behind the temples and coastal plain, the better drained foothills give olive trees a foothold above the wet ground.'],
 placentia:['tools','Po terraces','At the edge of the Trebbia fan, clearing and ditching the Po lowlands wears down iron edges.'],
 brundisium:['amphorae','Adriatic inlets','Two sheltered arms of the inner harbour offer crews bound across the Adriatic a place to load wine and oil jars.'],
 aquileia:['tools','Head of the Adriatic','River landings link lagoon traffic to tracks towards the Alpine passes. Smiths can serve both boatmen and carters.'],
 tarraco:['tiles','Lower Tulcis','The terraces above the Francolí rise from the shore. Moving heavy tiles up to the heights rewards a good road.'],
 puteoli:['amphorae','Phlegraean coast','On the sheltered side of the Bay of Naples, crews break up cargoes for the smaller craft that ply the coast.'],
 carteia:['fish','Bay of Algeciras','Close to the Strait, seasonal runs of tuna feed a long tradition of salting fish along the southern Iberian coast.'],
 narbo:['wine','Aude lowlands','Italian wine travels through the lagoon ports into the Aude corridor. Traders can follow the valley west towards Tolosa.'],
 corinth:['amphorae','The Isthmus','Lechaion opens to the west and Kenchreai to the east. A sound jar matters when cargo changes hands between the two gulfs.'],
 carthage:['oil','Gulf of Tunis','Behind the peninsula, farms in the North African hinterland supply the coast. Oil jars fit easily into a mixed cargo.'],
 palma:['cloth','Bay of Palma','Beyond the broad bay, flocks graze the dry lowlands of Mallorca. Wool can be worked close to home.'],
 sinope:['fish','Pontic headland','The projecting headland shelters anchorages on the Black Sea. Crews follow shoals along the Pontic coast.'],
 lugdunum:['wine','Two rivers','Merchants bring Mediterranean wine north up the Rhône. Near the Saône, loads change boats for the journey inland.'],
 luna:['wine','Lower Macra','Pliny gave the wine of Luna the prize among those of Etruria. The first slopes behind the plain look south and drain well.'],
 copia:['fish','Gulf of Tarentum','Pliny names Thurii among the places known for their fish brine. Boats land on an open beach, and salting begins the same day.'],
 turris:['cloth','North-west Sardinia','Wool and skins come down from the tableland. Romans joked about the sheepskin coat of the Sardinians, the mastruca, and bought it.'],
 buthrotum:['fish','Lake and channel','Fish run between the lake and the sea with the tide. Weirs across the channel take them on the way out.'],
 aleria:['tools','Foot of the hill','Furnaces stood below this hill before any Roman came. Iron still crosses from Ilva, and the woods behind have charcoal to spare.'],
 equestris:['cloth','Road to Genava','The Sequani bring salt pork and heavy woollen cloaks over the mountain, and Rome buys both. Here the loads change from mule to boat.'],
 muranum:['oil','The road from the plain','Oil comes up from the plain of Thurii and cheese goes down. Both carters say that theirs is the uphill half.']
};
// The early domestic quarter has mudbrick over courses of tile. The 328
// campaign does not assume a paved highway or an established export trade.
const lirisLots=['tiles','Liris terrace','Builders bed flat tiles in clay beneath the mudbrick walls. Each load must climb from the river to the house plots above.'];
export function district(w){
 const place=w.geography?.placeId;
 if(place==='fregellae'&&w.startYearBCE===328)return lirisLots;
 return districts[place]??localSurvey(w)?.district??['tiles','Local exchange','Bulky roofing tiles are costly to haul. Look for a short road between kiln and market.'];
}
// good: [workplace, sale lot, optional part payment in kind, quantity, trade]
const lots={
 tiles:['pottery',16,'timber',4,'Roof tiles'],amphorae:['pottery',14,'clay',14,'Transport jars'],
 oil:['oilpress',8,'olives',10,'Olive oil'],wine:['winepress',10,'grapes',12,'Wine'],
 cloth:['weaver',8,'wool',12,'Woven cloth'],tools:['smithy',6,'iron',4,'Iron tools'],
 salt:['saltworks',18,'timber',4,'Salt'],fish:['fishery',20,'salt',4,'Fish']
};
export const canFair=w=>!!w?.logistics&&newContracts(w)&&w.options.settlementRevision==='settlement-v6';
export const nextFair=w=>w.day+NUNDINAE-w.day%NUNDINAE;
export const commission=w=>w.queue.find(e=>e.type==='fair');
export function offers(w,day=nextFair(w)){
 const first=district(w)[0],pool=Object.keys(lots).filter(k=>k!==first);
 const start=(day/NUNDINAE*3+w.seed%7)%7;
 return [first,...[0,1,2].map(i=>pool[(start+i)%pool.length])];
}

// Multi-source search from all open markets. Only finished roads carry
// carts. Keep both endpoints so the map shows exactly what earned the rate.
export function haul(w,work){
 const sites=builtTiles(w).filter(functioning),markets=sites.filter(t=>t.building.type==='market');
 const queue=[...markets],prev=new Map(markets.map(t=>[t,null]));
 const origins=sites.filter(t=>t.building.type===work);
 const sources=origins.length?origins:sites.filter(t=>['landing','emporium','granary'].includes(t.building.type));
 const targets=new Set(sources);
 for(let i=0;i<queue.length;i++){
  const t=queue[i];
  for(const n of neighbours(w.map,t)){
   if(prev.has(n))continue;
   if(targets.has(n)){
    const path=[n];
    for(let p=t;p;p=prev.get(p))path.push(p);
    return {path,from:n,to:path.at(-1),local:!!origins.length};
   }
   if(n.road){prev.set(n,t);queue.push(n);}
  }
 }
 return {path:[],from:sources[0],to:markets[0],local:!!origins.length};
}
export function quote(w,slot,supply){
 const good=offers(w)[slot], [work,qty,input,units,name]=lots[good],route=haul(w,work);
 const prices=w.logistics.market.prices;
 const freight=route.path.length?Math.min(14,Math.ceil((route.path.length-1)/4)):15;
 const base=Math.ceil(qty*prices[good]*(route.local?0.85:1.1));
 const credit=Math.min(Math.floor(base/2),units*prices[input]);
 const fee=base+freight-(supply?credit:0);
 const issue=!w.authority.spend?notYours(w,'market')??'Only a magistrate can commission a lot.':commission(w)?'An order is already sealed.':!route.to?'Open a market first.':
  supply&&publicStock(w,input)<units?'Insufficient '+input+' in public stores.':
  w.treasury<fee?'Insufficient treasury funds.':null;
 return {good,qty,input,units,name,route,fee,freight,credit,issue};
}
export function seal(w,c,schedule,report){
 const q=quote(w,c.slot,c.supply);
 reconcileSociety(w);
 const g=w.society.groups.find(g=>g.cohort===2);
 w.treasury-=q.fee;
 changeGroupWealth(w,g.id,q.fee);
 if(c.supply){changePublic(w,q.input,-q.units);consumeCommodity(w,q.input,q.units);}
 schedule(w,nextFair(w),2,'fair',{slot:c.slot});
 report(w,'economy','Market order sealed',q.name+' · '+q.fee+' paid'+(c.supply?' with '+q.units+' '+q.input:'')+'.');
}
export function deliver(w,event,report){
 const good=offers(w,event.day)[event.data.slot], [,qty,,,name]=lots[good];
 changePublic(w,good,qty);produceCommodity(w,good,qty);
 if(good==='tools')w.stats.resourceProduced.tools+=qty;
 else w.stats.commodityProduced[good]=(w.stats.commodityProduced[good]??0)+qty;
 report(w,'economy','Market day · '+name,qty+' '+good+' delivered to public stores.','significant');
}
