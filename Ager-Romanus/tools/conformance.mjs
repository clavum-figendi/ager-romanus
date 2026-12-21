// Conformance vectors for alternative cores (e.g. a Rust/WebAssembly port): each vector is a
// seed, options, a command journal and the canonical state hash after every checkpoint, so a
// port can replay the journal and bisect the first diverging month. Content catalogues are
// written once per hash; vectors reference them by hash.
import {createWorld,advance,command,stateHash,validateWorld,validateCommand} from '../src/sim.js';
import {keyedRandom} from '../src/kernel.js';
import {bundledContent} from '../src/bundled-content.js';
import {frontierContent} from '../src/frontier-cities.js';
import {expandedContent} from '../src/expansion.js';
import {enlargedContent} from '../src/enlarged-content.js';
import {surveyedContent} from '../src/surveyed-towns.js';
import {VERSION} from '../src/content.js';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
export const CONFORMANCE_FORMAT='ager-romanus-conformance-v1';
export const VECTORS=Object.freeze([
 {id:'classic',seed:240,options:{}},
 {id:'living',seed:241,options:{rules:'living',contractRevision:'contracts-v1'}},
 {id:'frontier-full',seed:242,expanded:true,options:{scenario:'cosa-218',rules:'living',contractRevision:'contracts-v1',chronicleRevision:'local-v1',hazardRevision:'spatial-v1'}},
 {id:'frontier-economy',seed:243,expanded:true,options:{scenario:'cosa-218',contractRevision:'contracts-v1',economyRevision:'frontier-economy-v1'}},
 // Command tours: every month the policy also attempts a broad, partly invalid set of commands, and
 // each attempt's result code is recorded, so a port must agree on validation as well as on state.
 {id:'tour-classic',seed:244,tour:true,options:{}},
 {id:'tour-civic',seed:245,tour:true,expanded:true,options:{scenario:'fregellae-209',historyMode:'chronology',rules:'living',evidenceProfile:'mediterranean-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',chronicleRevision:'local-v1'}},
 {id:'tour-coast',seed:246,tour:true,expanded:true,options:{scenario:'cosa-218',rules:'living',contractRevision:'contracts-v1',chronicleRevision:'local-v1',hazardRevision:'spatial-v1',economyRevision:'frontier-economy-v1'}},
 {id:'tour-sicily',seed:247,tour:true,expanded:true,options:{scenario:'sicily-agyrium',historyMode:'counterfactual',climate:'wet',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1'}},
 // Towns & trades rulesets v1–v4 (economy and houses, ground and maps, characters and stories, the wider world).
 {id:'towns-v1',seed:250,tour:true,expanded:true,options:{scenario:'colony',rules:'living',contractRevision:'contracts-v1',settlementRevision:'settlement-v1'}},
 {id:'towns-v2-generated',seed:251,tour:true,expanded:true,options:{scenario:'generated-colony',rules:'living',contractRevision:'contracts-v1',settlementRevision:'settlement-v2'}},
 {id:'towns-v3-fregellae',seed:252,tour:true,expanded:true,months:30,options:{scenario:'fregellae-209',rules:'living',evidenceProfile:'mediterranean-v1',contractRevision:'contracts-v1',chronicleRevision:'local-v1',settlementRevision:'settlement-v3'}},
 {id:'towns-v4-sicily',seed:253,tour:true,expanded:true,months:40,options:{scenario:'sicily-agyrium',rules:'living',evidenceProfile:'mediterranean-v1',contractRevision:'contracts-v1',chronicleRevision:'local-v1',settlementRevision:'settlement-v4',difficulty:'hard',information:'strict'}},
 {id:'founding-citizen',seed:255,tour:true,expanded:true,months:24,options:{scenario:'generated-colony',rules:'living',contractRevision:'contracts-v1',settlementRevision:'settlement-v4',founding:{charter:'citizen',rite:'terrain',auspices:'proceed'}}},
 {id:'founding-latin',seed:256,tour:true,expanded:true,months:24,options:{scenario:'generated-colony',rules:'living',contractRevision:'contracts-v1',settlementRevision:'settlement-v4',founding:{charter:'latin',rite:'cardinal',auspices:'wait'}}},
 {id:'towns-v4-cosa',seed:254,tour:true,expanded:true,months:30,options:{scenario:'cosa-218',rules:'living',contractRevision:'contracts-v1',hazardRevision:'spatial-v1',populationRevision:'legal-populations-v1',settlementRevision:'settlement-v4',difficulty:'easy'}},
 // Roman citizens walk to the comitia at Rome; census classes, clients, late-summer fever at Ostia; a Latin founding has no vote.
 {id:'comitia-ostia',seed:257,tour:true,expanded:true,months:28,step:29,options:{scenario:'colony',rules:'living',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v4'}},
 {id:'founding-latin-civic',seed:258,tour:true,expanded:true,months:14,options:{scenario:'generated-colony',rules:'living',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v4',founding:{charter:'latin',rite:'terrain',auspices:'proceed'}}},
 // Registry towns: a Latin colony, an overseas garrison, a citizen colony that votes at Rome, a lagoon port.
 {id:'towns-alba',bothSizes:true,seed:259,tour:true,expanded:true,months:30,options:{scenario:'alba-fucens-303',rules:'living',chronicleRevision:'local-v1',hazardRevision:'spatial-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}},
 {id:'towns-tarraco',bothSizes:true,seed:260,tour:true,expanded:true,months:28,step:29,options:{scenario:'tarraco-218',rules:'living',chronicleRevision:'local-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}},
 {id:'towns-puteoli',bothSizes:true,seed:261,tour:true,expanded:true,months:28,step:29,options:{scenario:'puteoli-194',rules:'living',chronicleRevision:'local-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}},
 {id:'towns-aquileia',bothSizes:true,seed:262,tour:true,expanded:true,months:24,options:{scenario:'aquileia-181',rules:'living',chronicleRevision:'local-v1',hazardRevision:'spatial-v1',economyRevision:'frontier-economy-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}},
 {id:'towns-carteia',bothSizes:true,seed:270,tour:true,expanded:true,months:16,step:29,options:{scenario:'carteia-171',rules:'living',chronicleRevision:'local-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}},
 {id:'towns-narbo',bothSizes:true,seed:271,tour:true,expanded:true,months:16,step:29,options:{scenario:'narbo-118',rules:'living',chronicleRevision:'local-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}},
 {id:'towns-corinth',bothSizes:true,seed:272,tour:true,expanded:true,months:16,step:29,options:{scenario:'corinth-44',rules:'living',chronicleRevision:'local-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}},
 {id:'towns-placentia-190',bothSizes:true,seed:273,tour:true,expanded:true,months:16,step:29,options:{scenario:'placentia-218',era:1,rules:'living',chronicleRevision:'local-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}},
 {id:'towns-alba-91',bothSizes:true,seed:91,tour:true,expanded:true,months:26,step:29,options:{scenario:'alba-fucens-303',era:3,rules:'living',chronicleRevision:'local-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}},
 // The colonies beyond Italy added in 1.56: Africa, an island, the Euxine and inner Gaul; Carthage also in its Caesarian opening.
 {id:'towns-carthage',bothSizes:true,seed:281,tour:true,expanded:true,months:16,step:29,options:{scenario:'carthage-122',rules:'living',chronicleRevision:'local-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}},
 {id:'towns-palma',bothSizes:true,seed:282,tour:true,expanded:true,months:16,step:29,options:{scenario:'palma-123',rules:'living',chronicleRevision:'local-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}},
 {id:'towns-sinope',bothSizes:true,seed:283,tour:true,expanded:true,months:16,step:29,options:{scenario:'sinope-45',rules:'living',chronicleRevision:'local-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}},
 {id:'towns-lugdunum',bothSizes:true,seed:284,tour:true,expanded:true,months:16,step:29,options:{scenario:'lugdunum-43',rules:'living',chronicleRevision:'local-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}},
 {id:'towns-carthage-44',bothSizes:true,seed:285,tour:true,expanded:true,months:16,step:29,options:{scenario:'carthage-122',era:1,rules:'living',chronicleRevision:'local-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}},
 {id:'surveyed-ostia',surveyed:true,seed:290,tour:true,expanded:true,months:14,step:29,options:{scenario:'colony',rules:'living',chronicleRevision:'local-v1',hazardRevision:'spatial-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}},
 {id:'upkeep-ostia',surveyed:true,seed:240,unattended:true,expanded:true,months:24,options:{fiscalRevision:'upkeep-v1',scenario:'colony',rules:'living',chronicleRevision:'local-v1',hazardRevision:'spatial-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}},
 {id:'province-agyrium',surveyed:true,seed:240,unattended:true,expanded:true,months:40,options:{fiscalRevision:'upkeep-v2',scenario:'sicily-agyrium',rules:'living',chronicleRevision:'local-v1',hazardRevision:'spatial-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}},
 {id:'relief-wartime',surveyed:true,seed:240,openRation:true,expanded:true,months:40,options:{fiscalRevision:'upkeep-v2',scenario:'wartime-218',rules:'living',chronicleRevision:'local-v1',hazardRevision:'spatial-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}},
 {id:'upkeep-wartime',surveyed:true,seed:240,unattended:true,expanded:true,months:24,options:{fiscalRevision:'upkeep-v1',difficulty:'hard',scenario:'wartime-218',rules:'living',chronicleRevision:'local-v1',hazardRevision:'spatial-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}},
 {id:'upkeep-answered',surveyed:true,seed:240,expanded:true,months:24,options:{fiscalRevision:'upkeep-v1',difficulty:'easy',scenario:'colony',rules:'living',chronicleRevision:'local-v1',hazardRevision:'spatial-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}},
 {id:'surveyed-cosa',surveyed:true,seed:291,tour:true,expanded:true,months:14,step:29,options:{scenario:'cosa-218',rules:'living',chronicleRevision:'local-v1',hazardRevision:'spatial-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}},
 {id:'surveyed-paestum',surveyed:true,seed:292,tour:true,expanded:true,months:14,step:29,options:{scenario:'paestum-273',rules:'living',chronicleRevision:'local-v1',hazardRevision:'spatial-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}},
 {id:'surveyed-sinope',surveyed:true,seed:293,tour:true,expanded:true,months:14,step:29,options:{scenario:'sinope-45',rules:'living',chronicleRevision:'local-v1',hazardRevision:'spatial-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}},
 {id:'surveyed-lugdunum',surveyed:true,seed:294,tour:true,expanded:true,months:14,step:29,options:{scenario:'lugdunum-43',rules:'living',chronicleRevision:'local-v1',hazardRevision:'spatial-v1',contractRevision:'contracts-v1',populationRevision:'legal-populations-v1',governanceRevision:'republican-governance-v1',settlementRevision:'settlement-v6'}}
// The original pins exercised the 64-tile catalogue. Native exports used
// enlarged towns. Give both maps their own identities across all engines.
].flatMap(({bothSizes,...v})=>bothSizes?[v,{...v,id:v.id+'-96',enlarged:true}]:[v]));
const CORE={createWorld,advance,command,stateHash,validateWorld};
const pick=(list,n)=>list.length?list[n%list.length]:undefined;
/** Deterministic, state-derived candidate commands (valid and invalid) for one month. */
export function tour(w,m){
 const T=w.map.tiles,n=T.length,r=k=>keyedRandom(w.seed,'tour',m,k),out=[{type:'governance.comitia'}];
 const find=(make,start,stride=7)=>{for(let j=0;j<n;j++){const c=make((start+j*stride)%n);if(validateCommand(w,c).ok)return c;}return make(start%n);};
 const defs=w.content.buildings,placeable=Object.keys(defs).filter(k=>defs[k].placeable).sort();
 for(let i=0;i<3;i++){const b=pick(placeable,r('b'+i));out.push(find(t=>({type:'build',building:b,tile:t}),r('t'+i)));}
 out.push({type:'build',building:'road',tile:r('bad')%n},{type:'build',building:'forum',tile:0},{type:'build'},{type:'unknown'});
 out.push(find(t=>({type:'purchase',tile:t}),r('p')));
 out.push({type:'tax',rate:r('tax')%21},{type:'tax',rate:25},{type:'ration',enabled:!!(r('ra')%2)},{type:'conserve',enabled:!!(r('co')%2)});
 out.push({type:'import',neighbor:r('in')%4,quantity:50+r('iq')%400},{type:'release',quantity:1+r('rl')%150},{type:'diplomacy',neighbor:r('dn')%4,action:['gift','road','aid'][r('da')%3]},{type:'festival'});
 const s=w.society,player=s.actors.find(a=>a.id===s.player),groups=s.groups,gid=k=>pick(groups,r(k))?.id;
 const unfinished=T.filter(t=>t.building&&t.building.progress<100&&!t.building.private);
 if(unfinished.length)out.push({type:'construction.set',tile:pick(unfinished,r('cs')).id,priority:r('cp')%11,crew:r('cc')%25});
 if(unfinished.length&&m%2===1)out.push({type:'construction.cancel',tile:pick(unfinished,r('cx')).id});
 out.push({type:'construction.cancel',tile:0},{type:'construction.cancel',tile:r('cxb')%n,extra:1});
 out.push({type:'society.platform',candidate:s.player,policy:['tenants','owners','civic'][r('pl')%3]},{type:'society.patronage',candidate:pick(['aelia','fabia','junius','terentia'],r('pc')),faction:['people','priests','landowners'][r('pf')%3],amount:1+r('pa')%60});
 out.push({type:'society.credit',lender:gid('cl'),borrower:gid('cb'),amount:20+r('ca')%200,interest:r('ci')%11,estate:r('ce')%20},{type:'society.repay',loan:pick(s.loans,r('lr'))?.id??'loan-0',amount:1+r('ra2')%50});
 out.push({type:'society.enquire',neighbor:r('en')%4,source:['merchant','scout'][r('es')%2],subject:['grain','price','population'][r('ej')%3]},{type:'society.negotiate',neighbor:r('nn')%4,policy:['commerce','sanctuary','boundary'][r('np')%3],amount:20+r('na')%100});
 out.push({type:'society.charity',source:['public','owned'][r('chs')%2],group:gid('chg'),quantity:1+r('chq')%80},{type:'society.ritual',network:pick(['domestic','civic','sanctuary','association'],r('rn')),source:['public','owned'][r('rs')%2]},{type:'society.calendar',network:pick(['domestic','civic','sanctuary','association'],r('cn')),enabled:!!(r('ce2')%2),source:['public','owned'][r('cs2')%2]});
 const big=groups.filter(g=>g.count>4);if(big.length&&m%5===1)out.push({type:'society.split',group:pick(big,r('sg')).id,count:1+r('sc')%3,name:'Tour household '+m});
 if(m%5===3){const a=pick(groups,r('ma')),b=groups.find(g=>g!==a&&g.cohort===a?.cohort);if(a&&b)out.push({type:'society.merge',from:a.id,into:b.id});}
 const t=s.tenures[r('ls')%s.tenures.length];out.push({type:'society.landSale',estate:t.estate,buyer:gid('lb'),offer:100+r('lo')%600},{type:'society.lease',estate:r('le')%20,tenant:gid('lt'),rent:5+r('lr2')%40,days:30*(1+r('ld')%6)});
 out.push(find(c=>({type:'society.purchaseLand',tile:c,offer:120+r('plo')%80}),r('plt')));
 const dispute=s.disputes.find(d=>d.status==='open');if(dispute)out.push({type:'society.resolveDispute',dispute:dispute.id,choice:dispute.kind==='debt'?['mediate','foreclose'][r('dc')%2]:['mediate','evict'][r('dc')%2]});
 const store=pick(w.logistics.stores,r('hs')),commodities=Object.keys(w.content.commodities);
 out.push(find(c=>({type:'logistics.extract',tile:c,workers:1+r('xw')%12}),r('xt'),1));
 if(store)out.push({type:'logistics.haul',tile:store.tile,commodity:pick(commodities,r('hc')),quantity:1+r('hq')%60});
 out.push({type:'logistics.crop',estate:r('ke')%20,crop:pick(Object.keys(w.content.crops),r('kc'))},{type:'logistics.trade',commodity:pick(commodities,r('tc')),quantity:1+r('tq')%40,direction:['buy','sell'][r('td')%2]});
 out.push({type:'logistics.purchaseProduct',estate:r('ppe')%20,commodity:['wool','meat'][r('ppc')%2],quantity:1+r('ppq')%10},{type:'logistics.remit',quantity:1+r('rq')%120});
 if(w.fires?.length)out.push({type:'fire.fight',tile:w.fires[0].tile});
 out.push({type:'governance.readiness'});
 if(w.settlement){
  const marsh=T.filter(t=>t.ground==='marsh');
  out.push({type:'settlement.exports',enabled:!!(r('se')%3)},{type:'settlement.drain',tile:marsh.length?pick(marsh,r('sd')).id:r('sd')%n},{type:'settlement.drain',tile:0},{type:'settlement.mules',count:1+r('sm')%24},{type:'settlement.sally',men:[0,20,60,500][r('sy')%4]},{type:'settlement.transhumance',enabled:!!(r('st')%2)},{type:'settlement.unknown'});
 }
 if(w.settlement?.realm){
  const R=w.settlement.realm,acts=['gifts','parley','raid','demand','trade','enlist','alliance','war','peace'],gods=['jupiter','juno','minerva','mars','ceres','neptune','mercury','hercules','diana','aesculapius'];
  out.push({type:'realm.vessel',kind:pick(['fishing','barge','merchant','warship'],r('rv'))},{type:'realm.route',neighbor:r('rr')%4},{type:'realm.garrison',size:[0,20,45,80][r('rg')%4]});
  {const open=w.routes.filter(x=>x.open),x=open.length?open[r('rx')%open.length]:null,E=[['tin','wine'],['dye','cloth'],['copper','wine'],['amber']],e=r('re')%4;
   if(x)out.push({type:'realm.voyage',mode:x.type,market:x.from,hired:r('rxh')%3>0,good:pick(['timber','stone','tools','iron'],r('rxg')),quantity:10+10*(r('rxq')%3),back:['wine','oil','salt','cloth'][x.from%4],backQuantity:10+10*(r('rxb')%3)});
   out.push({type:'realm.voyage',mode:'sea',market:w.neighbors.length+e,hired:r('reh')%3>0,good:r('res')%2?'timber':'',quantity:r('res')%2?20:0,back:E[e][r('reb')%E[e].length],backQuantity:20});
   const sell=r('rs')%4>0,buy=r('rb')%3>0||!sell;out.push({type:'realm.voyage',mode:pick(['sea','river','road'],r('rm')),market:r('rn2')%8,hired:r('rh')%2===0,good:sell?pick(['wine','oil','cloth','tiles','fish','timber','stone','tools'],r('rgd')):'',quantity:sell?10+r('rq2')%120:0,back:buy?pick(['wine','oil','salt','cloth','copper','tin','dye','amber'],r('rbg')):'',backQuantity:buy?10+r('rbq')%60:0});}
  if(m%6===2)out.push({type:'realm.tumultus'});
  if(R.peoples.length)out.push({type:'realm.people',people:r('rp')%R.peoples.length,act:pick(acts,r('ra3'))});
  out.push(find(t=>({type:'realm.dedicate',tile:t,god:pick(gods,r('rgo'))}),r('rdt'),1),{type:'realm.vow',act:['make','fulfil'][r('rvw')%2]});
  out.push({type:'realm.rome',act:pick(['gift','envoy','relief','grain','colonists','funds','sanction'],r('rro')),friend:r('rf')%3},{type:'realm.voyage',mode:'sky',market:0,hired:false,good:'wine',quantity:10,back:'',backQuantity:0},{type:'realm.voyage',mode:'sea',market:5,hired:true,good:'',quantity:0,back:'',backQuantity:0},{type:'realm.garrison',size:500});
 }
 // Business by messenger: valid errands, a repeat (refused while one is on the road) and one no envoy can carry.
 if(w.settlement?.realm){
  out.push({type:'errand',command:{type:'realm.rome',act:['gift','envoy','grain'][r('era')%3],friend:r('erf')%3}},{type:'errand',command:{type:'diplomacy',neighbor:r('edn')%4,action:'gift'}},{type:'errand',command:{type:'festival'}},{type:'errand',command:{type:'festival'}},{type:'errand',command:{type:'tax',rate:3}});
  if(w.settlement.realm.peoples.length)out.push({type:'errand',command:{type:'realm.people',people:r('erp')%w.settlement.realm.peoples.length,act:['gifts','parley','trade','peace'][r('epa')%4]}});
  // The house, the festal year and the register; and the dealings open only with villages of the territory.
  const house=w.settlement.realm.house,kin=house.members[r('hkm')%house.members.length].id;
  out.push({type:'realm.sacra',plan:['lean','customary','lavish'][r('sac')%3]},{type:'realm.house',act:'stand',member:r('hst')%3?kin:-1,house:''},{type:'realm.house',act:['serve','wed','adopt'][r('hac')%3],member:kin,house:['fabia','junius','terentia',''][r('hho')%4]},{type:'realm.house',act:r('hbi')%3?'bind':'buy',member:-1,house:String(r('hbh')%8)},{type:'realm.enrol',count:5*(1+r('enr')%4)});
  if(w.settlement.realm.peoples.length)out.push({type:'errand',command:{type:'realm.people',people:r('hmp')%w.settlement.realm.peoples.length,act:['dues-light','dues-heavy','hear','works','settle','hospitium'][r('hma')%6]}});
 }
 if(w.economy){
  const goods=['emmer','barley','beans','bread','cheese','fish','salt','oil','wine','milk','meat','wool','flour'];
  for(let p=0;p<5;p++)out.push({type:['economy.sow','economy.tend','economy.harvest'][r('ea'+p)%3],plot:p});
  out.push({type:'economy.process',recipe:pick(['thresh','mill','millBarley','bake','cheese','saltFish','press','ferment'],r('er')),batches:1+r('eb')%3},{type:'economy.husbandry'},{type:'economy.shear'},{type:'economy.slaughter',species:pick(['sheep','goats','pigs','cattle'],r('esp')),quantity:1});
  out.push({type:'economy.fish',boat:pick(['riverboat','coaster'],r('ebf')),quantity:1+r('efq')%20},{type:'economy.sail',boat:pick(['riverboat','coaster'],r('ebs')),direction:['buy','sell'][r('esd')%2],commodity:pick(goods,r('esc')),quantity:1+r('esq')%30});
  out.push({type:'economy.eat',commodity:pick(goods,r('eec')),quantity:1+r('eeq')%5},{type:'economy.ration',commodity:pick(goods,r('erc')),quantity:r('erq')%4});
 }
 return out;
}
// Deterministic policy: take the first accepted choice of every pending decision, then advance a month.
/** Runs a vector's policy on a core (default: sim.js); `core.view` maps an
 * opaque world handle (e.g. a RustWorld) to plain state for the policy's decisions and tours. */
export function runVector({seed,options,unattended,openRation,expanded,enlarged,surveyed,tour:touring,months:own,step:stride},{months=own??24,step=stride??30,catalog=expanded?expandedContent(frontierContent(bundledContent())):null,core=CORE}={}){
 // A surveyed vector plays a town on its redrawn sheet (surveyed-towns.js). The plan is drawn once, by the JavaScript
 // survey, and reaches whichever core is under test as parcels in the content.
 if(enlarged)catalog=enlargedContent(catalog);
 if(surveyed){const full=enlargedContent(expandedContent(frontierContent(bundledContent())));catalog=surveyedContent(full,createWorld(seed,{...options,content:full}));}
 const view=()=>core.view?.(w)??w;
 const w=core.createWorld(seed,catalog?{...options,content:catalog}:options);let day=view().day;
 const checkpoints=[[day,core.stateHash(w)]],attempts=[];
 const attempt=c=>{const r=core.command(w,c);attempts.push([day,c,r.ok?'ok':r.code]);return r.ok;};
 if(openRation&&!attempt({type:'ration',enabled:true}))throw Error('Could not open standing ration');
 for(let m=0;m<months;m++){
  // Answers start from a different choice each month, so every answer to every petition is exercised.
  if(!unattended)for(const d of [...view().decisions]){const k=Math.floor(view().day/30)%d.choices.length;[...d.choices.slice(k),...d.choices.slice(0,k)].some(choice=>attempt({type:'decide',id:d.id,choice:choice.id}));}
  if(touring)for(const c of tour(view(),m))attempt(c);
  core.advance(w,step);day+=step;checkpoints.push([day,core.stateHash(w)]);
 }
 core.validateWorld(w);
 return {world:w,checkpoints,attempts};
}
export async function writeConformance(out,{months=24}={}){
 const contents=new Map(),index=[];
 await mkdir(resolve(out,'content'),{recursive:true});
 for(const v of VECTORS){
  // The catalogue is hashed. Use the same selection as the pinned JS and
  // WebAssembly runs, including their surveyed parcels and scenario contracts.
  const {world,checkpoints,attempts}=runVector(v,{months:v.months??months});
  contents.set(world.content.hash,world.content);
  const vector={format:CONFORMANCE_FORMAT,simulationVersion:world.version,id:v.id,seed:v.seed,options:world.options,contentHash:world.content.hash,journal:world.journal,attempts,checkpoints};
  await writeFile(resolve(out,`${v.id}.json`),JSON.stringify(vector)+'\n');index.push({id:v.id,contentHash:vector.contentHash,days:world.day,finalHash:checkpoints.at(-1)[1]});
 }
 await Promise.all([...contents].map(([hash,content])=>writeFile(resolve(out,'content',`${hash}.json`),JSON.stringify(content)+'\n')));
 await writeFile(resolve(out,'index.json'),JSON.stringify({format:CONFORMANCE_FORMAT,simulationVersion:VERSION,vectors:index},null,1)+'\n');
 return index;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const args=process.argv.slice(2),get=(k,f)=>args.includes(k)?args[args.indexOf(k)+1]:f;
 console.log(JSON.stringify(await writeConformance(get('--out','dist/conformance'),{months:Number(get('--months',24))}),null,1));
}
