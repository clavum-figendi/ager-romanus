import {economy} from './economy-engine.js';
// Municipal food-and-navigation economy, on in every Living-rules campaign; never mutates released content.
import {openingDay,townOf} from './towns.js';
export const ECONOMY_REVISION='frontier-economy-v1';
/** Coins the treasury gives the town's provisioning purse at the founding. */
export const ECONOMY_FUND=600;
export const GOODS=Object.freeze(['emmer','cleanedEmmer','barley','beans','grapes','olives','hay','milk','cheese','fish','salt','saltedFish','meat','wool','flour','bread','oil','wine','manure']);
const zeros=()=>Object.fromEntries(GOODS.map(k=>[k,0]));
export const economyNavigationProfile=w=>townOf(w.options.scenario)?.navigation??(w.geography?.atlasId==='ostia-castrum'?'fluvial':'inland');
const allowedMode=(w,mode)=>economyNavigationProfile(w)===(mode==='coast'?'coastal':'fluvial');
export const CROPS=Object.freeze({emmer:{seed:2,harvestDay:120,sowing:[[211,270]],yield:18},barley:{seed:2,harvestDay:100,sowing:[[211,270]],yield:16},beans:{seed:2,harvestDay:110,sowing:[[241,270],[331,359]],yield:12},grapes:{seed:0,harvestDay:215,sowing:[[0,60]],yield:14},olives:{seed:0,harvestDay:275,sowing:[[0,60]],yield:12}});
const plotDue=(sown,crop)=>{const target=Math.floor(sown/360)*360+CROPS[crop].harvestDay;return target>sown?target:target+360;};
export const RECIPES=Object.freeze({thresh:{input:{emmer:4},output:{cleanedEmmer:3,hay:1},days:2},mill:{input:{cleanedEmmer:3},output:{flour:3},days:1},millBarley:{input:{barley:4},output:{flour:3},days:1},bake:{input:{flour:3},output:{bread:4},days:1},cheese:{input:{milk:4,salt:1},output:{cheese:3},days:2},saltFish:{input:{fish:3,salt:1},output:{saltedFish:3},days:2},press:{input:{olives:4},output:{oil:2},days:3},ferment:{input:{grapes:4},output:{wine:3},days:10}});
const FOODS=new Set(['beans','barley','bread','cheese','fish','saltedFish','meat','oil','wine','milk']);
const PRICES=Object.freeze(Object.fromEntries(GOODS.map(k=>[k,['oil','wine','wool','cheese'].includes(k)?4:2])));
export const ECONOMY_SOURCES=Object.freeze([
 {id:'cato-1',title:'Cato, On Agriculture 1.3; 30–37; 54–60; 64–69; 83',url:'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Cato/De_Agricultura/A*.html',kind:'Primary agronomic prescription, second-century BCE Italy',claim:'Access by navigable river or sea; sowing, fodder, manure and olive/wine estate work. Chapters 54–83 are on subsequent linked pages. Elite estate advice for large farms.'},
 {id:'varro-calendar',title:'Varro, On Agriculture I.32–34',url:'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Varro/de_Re_Rustica/1*.html',kind:'Primary agronomic dialogue, first-century BCE Italy',claim:'Seasonal sowing, cereal harvest and vintage underpin the same idealised March-year windows used by the existing Mediterranean calendar; these integer dates remain authored approximations.'},
 {id:'varro-2',title:'Varro, On Agriculture II.2–5, 11; III.17',url:'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Varro/de_Re_Rustica/2*.html',kind:'Primary agronomic dialogue, first-century BCE Italy',claim:'Sheep, goats, pigs, cattle and milk/cheese processing; fishpond discussion is elite husbandry.'},
 {id:'river-archaeology',title:'French Ministry of Culture: Arles-Rhône 3 river barge',url:'https://archeologie.culture.gouv.fr/archeo-sous-marine/en/raised-water-port-vendres-1-and-arles-rhone-3',kind:'Accessible archaeological account, Imperial Gaul',claim:'An excavated inland cargo barge, 31 m long and 3 m beam, carried limestone blocks. Supports physical river freight; pilot capacities are the game’s.'},
 {id:'cosa-fishery',title:'McCann et al.: The Harbor and Fishery Remains at Cosa (1979), open abstract',url:'https://www.tandfonline.com/doi/abs/10.1179/009346979791489014',kind:'Archaeological excavation report; late Republican Portus Cosanus',claim:'Harbor/fishery remains and Sestius amphorae support wine and fish-product exchange. This evidence is later than the 218 BCE campaign start and does not attest its mature harbor installations or a two-day fishing cycle.'}
]);
export function validateEconomyOptions(o){if(Object.hasOwn(o,'economyRevision')&&o.economyRevision!==ECONOMY_REVISION)throw new Error('Unsupported economy revision');}
export function initializeEconomy(w){
 validateEconomyOptions(w.options);if(!w.options.economyRevision)return;
 if(w.economy||w.day!==openingDay(w)||w.treasury<ECONOMY_FUND)throw new Error('Economy requires a funded new campaign');
 w.treasury-=ECONOMY_FUND;
 const home={...zeros(),emmer:12,barley:24,beans:12,hay:80,salt:12,manure:8};
 const river={...zeros(),barley:80,beans:40,hay:100,salt:8},coast={...zeros(),salt:100,oil:30,wine:30};
 w.economy={revision:ECONOMY_REVISION,day:w.day,stores:{home,river,coast},cash:{home:ECONOMY_FUND,river:900,coast:1200,carriers:0},initialCash:2700,initial:zeros(),produced:zeros(),used:zeros(),eaten:zeros(),meals:0,
 plots:[{id:0,crop:'emmer',stage:'fallow',sown:0,due:0,tended:false,lastYear:-1},{id:1,crop:'barley',stage:'fallow',sown:0,due:0,tended:false,lastYear:-1},{id:2,crop:'beans',stage:'fallow',sown:0,due:0,tended:false,lastYear:-1},{id:3,crop:'grapes',stage:'fallow',sown:0,due:0,tended:false,lastYear:-1},{id:4,crop:'olives',stage:'fallow',sown:0,due:0,tended:false,lastYear:-1}],
 animals:{sheep:8,goats:4,pigs:3,cattle:2},initialAnimals:{sheep:8,goats:4,pigs:3,cattle:2},slaughtered:{sheep:0,goats:0,pigs:0,cattle:0},lastShear:-1,husbandryDue:0,fishRemaining:180,fishCaught:0,
 boats:[{id:'riverboat',mode:'river',capacity:40,mission:null},{id:'coaster',mode:'coast',capacity:80,mission:null}],jobs:[],voyages:[],nextId:0,ration:null};
 for(const k of GOODS)w.economy.initial[k]=home[k]+river[k]+coast[k];
}
const fail=message=>({ok:false,code:'ECONOMY',message});
const integer=(v,min=0,max=1000000000)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const has=(o,k)=>Object.hasOwn(o,k);
const shape=(o,keys)=>o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).length===keys.length&&keys.every(k=>has(o,k));
const sufficient=(stock,input,n=1)=>Object.entries(input).every(([k,q])=>stock[k]>=q*n);
const exchange=(e,input,output,n=1)=>{for(const[k,q]of Object.entries(input)){e.stores.home[k]-=q*n;e.used[k]+=q*n;}return Object.fromEntries(Object.entries(output).map(([k,q])=>[k,q*n]));};
const put=(e,goods)=>{for(const[k,q]of Object.entries(goods)){e.stores.home[k]+=q;e.produced[k]+=q;}};
/** Varro (On Farming 2.11.6) shears between the equinox of spring and the solstice; Columella (11.2.35, 44) from the middle of April. */
const SHEARING=Object.freeze({from:30,to:120});
const year=w=>Math.floor(w.day/360),season=w=>w.day%360;
export function navigableEconomyLeg(w,mode){
 const landing=w.map?.tiles?.some(t=>t.building?.progress===100&&t.building.condition>0&&(['landing','harbor'].includes(w.content?.buildings?.[t.building.type]?.role)||t.building.type==='landing'));
 const route=w.routes?.find(r=>r.id===7),routeType=mode==='coast'?'sea':'river';
 return !!landing&&!!route&&route.type===routeType&&!!economy.navigable(w.day,mode==='coast',!!route.open,route.condition,route.closedUntil,w.weather==='storm',w.weather==='dry');
}
const commands={sow:['plot'],tend:['plot'],harvest:['plot'],process:['recipe','batches'],husbandry:[],shear:[],slaughter:['species','quantity'],fish:['boat','quantity'],sail:['boat','direction','commodity','quantity'],eat:['commodity','quantity'],ration:['commodity','quantity']};
export function economySyntax(c){
 const a=typeof c?.type==='string'&&c.type.startsWith('economy.')?c.type.slice(8):'';
 if(!has(commands,a)||!shape(c,['type',...commands[a]]))return false;
 if(has(c,'plot')&&!integer(c.plot,0,4)||has(c,'batches')&&!integer(c.batches,1,20)||has(c,'quantity')&&!integer(c.quantity,a==='ration'?0:1,100000))return false;
 for(const k of ['recipe','species','boat','direction','commodity'])if(has(c,k)&&(typeof c[k]!=='string'||!/^[a-z][A-Za-z-]{0,31}$/.test(c[k])))return false;
 return true;
}
export function validateEconomyCommand(w,c){
 const e=w.economy,action=typeof c?.type==='string'?c.type.slice(8):'';
 if(w.options?.economyRevision!==ECONOMY_REVISION||!e)return fail('This campaign was started without the food and navigation economy.');
 if(!has(commands,action)||c.type!=='economy.'+action||!shape(c,['type',...commands[action]]))return fail('Invalid economy command fields.');
 if(!w.authority?.spend)return fail('Public provisioning requires spending authority.');
 const h=e.stores.home,p=e.plots[c.plot];
 if(['sow','tend','harvest'].includes(action)){
  if(!integer(c.plot,0,4)||!p)return fail('Choose a plot.');
  if(action==='sow'){
   if(p.stage!=='fallow'||p.lastYear===year(w))return fail('This plot has already been planted this year.');
   if(!CROPS[p.crop].sowing.some(([lo,hi])=>season(w)>=lo&&season(w)<=hi))return fail('Use this crop’s seasonal window: cereals 211–270, beans 241–270 or 331–359, perennial tending 0–60 (March-year calendar).');
   if(h[p.crop]<CROPS[p.crop].seed)return fail('Reserve physical seed first.');
  }
  if(action==='tend'&&(p.stage!=='growing'||p.tended||h.manure<1||w.day>=p.due))return fail('Tend a growing plot once using manure, before maturity.');
  if(action==='harvest'&&(p.stage!=='growing'||w.day<p.due))return fail('This crop has not matured.');
 }
 if(action==='process'&&(!has(RECIPES,c.recipe)||!integer(c.batches,1,20)||e.jobs.length>=32||!sufficient(h,RECIPES[c.recipe]?.input??{},c.batches)))return fail('Processing requires finite inputs and an available work slot.');
 if(action==='husbandry'&&(e.husbandryDue||e.jobs.length>=32||!sufficient(h,{hay:Math.ceil((e.animals.sheep+e.animals.goats+e.animals.cattle)/2),barley:e.animals.pigs})||!Object.values(e.animals).some(n=>n)))return fail('Feed the surviving herd with hay and barley; wait for the current cycle.');
 if(action==='shear'&&(e.lastShear===year(w)||!e.animals.sheep||season(w)<SHEARING.from||season(w)>SHEARING.to))return fail('Shear surviving sheep once a year, between April and the end of June.');
 if(action==='slaughter'&&(e.husbandryDue||!has(e.animals,c.species)||!integer(c.quantity,1,10)||c.quantity>e.animals[c.species]))return fail('Choose animals from the surviving herd.');
 if(action==='fish'||action==='sail'){
  const boat=e.boats.find(b=>b.id===c.boat);
  if(!boat||!allowedMode(w,boat.mode)||boat.mission!==null||!integer(c.quantity,1,boat.capacity)||!navigableEconomyLeg(w,boat.mode)||e.voyages.length>=32)return fail('Choose an idle vessel, navigable season and cargo within its capacity.');
  if(action==='fish'&&(c.quantity>e.fishRemaining||e.cash.home<4))return fail('The finite fishing ground or operating purse cannot supply this expedition.');
  if(action==='sail'){
   if(!w.authority.trade||!['buy','sell'].includes(c.direction)||!has(PRICES,c.commodity))return fail('Trade authority, direction and a known good are required.');
   const remote=boat.mode,source=c.direction==='buy'?remote:'home',buyer=c.direction==='buy'?'home':remote,price=PRICES[c.commodity]*c.quantity,freight=boat.mode==='coast'?8:5;
   if(e.stores[source][c.commodity]<c.quantity||e.cash[buyer]<price+(buyer==='home'?freight:0)||e.cash.home<freight)return fail('Finite seller stock, buyer cash or freight is insufficient.');
  }
 }
 if(['eat','ration'].includes(action)&&(!FOODS.has(c.commodity)||!integer(c.quantity,action==='ration'?0:1,100)||h[c.commodity]<c.quantity))return fail('Select a food actually held at the home store (zero suspends a ration).');
 return {ok:true};
}
const ports=['home','river','coast','fishing-ground','return-passage','roadstead','towpath-junction','coastal-call'];
const voyage=v=>economy.voyage(v.leg,v.kind==='fish',v.boat==='coaster',v.direction==='buy');
const deliveryLeg=v=>voyage(v)>>>16;
const voyageNode=v=>ports[voyage(v)&15];
export function executeEconomyCommand(w,c){
 const valid=validateEconomyCommand(w,c);if(!valid.ok)return valid;
 const e=w.economy,a=c.type.slice(8),p=e.plots[c.plot];
 if(a==='sow'){const def=CROPS[p.crop];exchange(e,{[p.crop]:def.seed},{});Object.assign(p,{stage:'growing',sown:w.day,due:plotDue(w.day,p.crop),tended:false,lastYear:year(w)});}
 if(a==='tend'){exchange(e,{manure:1},{});p.tended=true;}
 if(a==='harvest'){put(e,{[p.crop]:CROPS[p.crop].yield+(p.tended?4:0),...(['emmer','barley'].includes(p.crop)?{hay:6}:{})});p.stage='fallow';}
 if(a==='process'){const r=RECIPES[c.recipe],goods=exchange(e,r.input,r.output,c.batches);e.jobs.push({id:e.nextId++,kind:c.recipe,due:w.day+r.days,goods});}
 if(a==='husbandry'){
  const n=e.animals;exchange(e,{hay:Math.ceil((n.sheep+n.goats+n.cattle)/2),barley:n.pigs},{});e.husbandryDue=w.day+10;
  e.jobs.push({id:e.nextId++,kind:'husbandry',due:e.husbandryDue,goods:{milk:n.goats*2+n.cattle,manure:Math.ceil((n.sheep+n.goats+n.pigs+n.cattle)/2)}});
 }
 if(a==='shear'){put(e,{wool:e.animals.sheep});e.lastShear=year(w);}
 if(a==='slaughter'){e.animals[c.species]-=c.quantity;e.slaughtered[c.species]+=c.quantity;put(e,{meat:c.quantity*({sheep:4,goats:3,pigs:8,cattle:16}[c.species])});}
 if(a==='fish'||a==='sail'){
  const b=e.boats.find(x=>x.id===c.boat),id=e.nextId++,remote=b.mode,freight=a==='fish'?4:remote==='coast'?8:5;
  e.cash.home-=freight;e.cash.carriers+=freight;b.mission=id;
  const v={id,boat:b.id,kind:a,commodity:a==='fish'?'fish':c.commodity,quantity:c.quantity,direction:a==='fish'?'catch':c.direction,leg:0,node:'home',due:w.day,status:'moving',payment:0,delivered:false};
  const step=voyage(v);v.node=ports[step&15];v.due+=(step>>8)&255;
  if(a==='fish'){e.fishRemaining-=c.quantity;e.fishCaught+=c.quantity;e.produced.fish+=c.quantity;}
  else {const source=c.direction==='buy'?remote:'home',buyer=c.direction==='buy'?'home':remote;e.stores[source][c.commodity]-=c.quantity;v.payment=PRICES[c.commodity]*c.quantity;e.cash[buyer]-=v.payment;}
  e.voyages.push(v);
 }
 if(a==='eat')consume(e,c.commodity,c.quantity);
 if(a==='ration')e.ration=c.quantity?{commodity:c.commodity,quantity:c.quantity}:null;
 return {ok:true};
}
function consume(e,k,q){e.stores.home[k]-=q;e.eaten[k]+=q;e.meals+=q;}
export function advanceEconomy(w){
 const e=w.economy;if(!e)return;
 if(w.day!==e.day+1)throw new Error('Economy must advance exactly one authoritative day');e.day=w.day;
 if(e.jobs.length)e.jobs=e.jobs.filter(j=>{
  if(j.due>w.day)return true;
  put(e,j.goods);if(j.kind==='husbandry')e.husbandryDue=0;return false;
 });
 let finished;
 for(const v of e.voyages){
  if(v.due>w.day)continue;
  const b=e.boats.find(b=>b.id===v.boat);
  // Conditions are rechecked before each leg and landing; cargo is never destroyed by a closure.
  if(!navigableEconomyLeg(w,b.mode)){v.status='held';continue;}
  v.leg++;v.status='moving';
  const step=voyage(v);v.node=ports[step&15];
  if(step&16){
   const dest=v.direction==='sell'?b.mode:'home';e.stores[dest][v.commodity]+=v.quantity;
   if(v.payment)e.cash[v.direction==='buy'?b.mode:'home']+=v.payment;
   v.delivered=true;v.payment=0;
  }
  const delay=(step>>8)&255;if(delay){v.due=w.day+delay;continue;}
  b.mission=null;(finished??=new Set()).add(v.id);
 }
 if(finished)e.voyages=e.voyages.filter(v=>!finished.has(v.id));
 if(e.ration){const {commodity:k,quantity:q}=e.ration;consume(e,k,Math.min(q,e.stores.home[k]));}
}
function require(ok,why){if(!ok)throw new Error('Invalid frontier economy: '+why);}
const record=(o,keys)=>require(shape(o,keys.split(' ')),'closed record '+keys);
const counts=o=>{record(o,GOODS.join(' '));for(const q of Object.values(o))require(integer(q),'stock quantity');};
export function validateEconomy(w){
 validateEconomyOptions(w.options);
 if(!w.options.economyRevision){require(!has(w,'economy'),'unselected state');return true;}
 const e=w.economy;record(e,'revision day stores cash initialCash initial produced used eaten meals plots animals initialAnimals slaughtered lastShear husbandryDue fishRemaining fishCaught boats jobs voyages nextId ration');
 require(e.revision===ECONOMY_REVISION&&e.day===w.day,'revision/day');
 record(e.stores,'home river coast');Object.values(e.stores).forEach(counts);['initial','produced','used','eaten'].forEach(k=>counts(e[k]));
 record(e.cash,'home river coast carriers');Object.values(e.cash).forEach(q=>require(integer(q),'cash'));
 require(e.initialCash===2700&&integer(e.nextId)&&integer(e.meals)&&integer(e.husbandryDue)&&integer(e.lastShear,-1,Math.floor(w.day/360)),'counters');
 require(Array.isArray(e.jobs)&&e.jobs.length<=32&&Array.isArray(e.voyages)&&e.voyages.length<=32,'bounded work');
 const ids=new Set();
 for(const j of e.jobs){record(j,'id kind due goods');require(integer(j.id,0,e.nextId-1)&&!ids.has(j.id),'job id');ids.add(j.id);require(has(RECIPES,j.kind)||j.kind==='husbandry','job kind');require(integer(j.due,w.day+1,w.day+10),'job due');require(j.goods&&Object.keys(j.goods).length>0&&Object.keys(j.goods).every(k=>GOODS.includes(k)),'job goods');Object.values(j.goods).forEach(q=>require(integer(q),'job quantity'));
  if(j.kind!=='husbandry'){const output=RECIPES[j.kind].output,first=Object.keys(output)[0],batches=j.goods[first]/output[first];require(integer(batches,1,20)&&shape(j.goods,Object.keys(output))&&Object.entries(output).every(([k,q])=>j.goods[k]===q*batches),'recipe output');}
  else require(shape(j.goods,['milk','manure'])&&j.goods.milk===e.animals.goats*2+e.animals.cattle&&j.goods.manure===Math.ceil(Object.values(e.animals).reduce((a,b)=>a+b,0)/2),'herd output');
 }
 require(e.jobs.filter(j=>j.kind==='husbandry').length===(e.husbandryDue?1:0)&&(!e.husbandryDue||e.jobs.some(j=>j.kind==='husbandry'&&j.due===e.husbandryDue)),'husbandry timer');
 require(Array.isArray(e.boats)&&e.boats.length===2,'fleet');
 for(const [i,b] of e.boats.entries()){record(b,'id mode capacity mission');require(b.id===['riverboat','coaster'][i]&&b.mode===['river','coast'][i]&&b.capacity===[40,80][i],'boat identity');require(b.mission===null||e.voyages.some(v=>v.id===b.mission&&v.boat===b.id),'boat reservation');}
 for(const v of e.voyages){
  record(v,'id boat kind commodity quantity direction leg node due status payment delivered');const b=e.boats.find(b=>b.id===v.boat);
  require(b&&allowedMode(w,b.mode)&&b.mission===v.id&&integer(v.id,0,e.nextId-1)&&!ids.has(v.id),'voyage id/boat');ids.add(v.id);
  require(['fish','sail'].includes(v.kind)&&GOODS.includes(v.commodity)&&integer(v.quantity,1,b.capacity)&&integer(v.leg,0,v.kind==='fish'?0:deliveryLeg(v)*2-1),'cargo/leg');
  require(['moving','held'].includes(v.status)&&integer(v.due,0,w.day+4),'voyage due');require(v.node===voyageNode(v),'voyage node');
  require(typeof v.delivered==='boolean'&&v.delivered===(v.leg>=deliveryLeg(v)),'arrival state');
  require(v.kind==='fish'?v.direction==='catch'&&v.commodity==='fish'&&v.payment===0:['buy','sell'].includes(v.direction)&&v.payment===(v.delivered?0:PRICES[v.commodity]*v.quantity),'sale escrow');
 }
 require(e.cash.home+e.cash.river+e.cash.coast+e.cash.carriers+e.voyages.reduce((n,v)=>n+v.payment,0)===e.initialCash,'cash conservation');
 require(integer(e.fishRemaining,0,180)&&integer(e.fishCaught,0,180)&&e.fishRemaining+e.fishCaught===180&&e.produced.fish===e.fishCaught,'finite fishing ground');
 for(const k of GOODS){const transit=e.voyages.filter(v=>!v.delivered&&v.commodity===k).reduce((n,v)=>n+v.quantity,0);require(e.initial[k]+e.produced[k]===Object.values(e.stores).reduce((n,s)=>n+s[k],0)+e.used[k]+e.eaten[k]+transit,'physical stock balance '+k);}
 require(e.meals===Object.values(e.eaten).reduce((a,b)=>a+b,0),'meal consumption');
 require(Array.isArray(e.plots)&&e.plots.length===5,'plots');
 for(const [i,p] of e.plots.entries()){record(p,'id crop stage sown due tended lastYear');require(p.id===i&&p.crop===Object.keys(CROPS)[i]&&['fallow','growing'].includes(p.stage)&&typeof p.tended==='boolean','plot identity');require(integer(p.sown,0,w.day)&&integer(p.due)&&integer(p.lastYear,-1,Math.floor(w.day/360)),'plot date');require(p.lastYear===-1?p.sown===0&&p.due===0&&p.stage==='fallow':p.due===plotDue(p.sown,p.crop)&&CROPS[p.crop].sowing.some(([lo,hi])=>p.sown%360>=lo&&p.sown%360<=hi)&&p.lastYear===Math.floor(p.sown/360),'crop timing');}
 for(const k of ['animals','initialAnimals','slaughtered']){record(e[k],'sheep goats pigs cattle');Object.values(e[k]).forEach(q=>require(integer(q,0,20),'animals'));}
 for(const [k,q]of Object.entries({sheep:8,goats:4,pigs:3,cattle:2}))require(e.initialAnimals[k]===q&&e.animals[k]+e.slaughtered[k]===q,'animal conservation');
 if(e.ration!==null){record(e.ration,'commodity quantity');require(FOODS.has(e.ration.commodity)&&integer(e.ration.quantity,1,100),'ration');}
 return true;
}
