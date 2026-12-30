import {economy} from './economy-engine.js';
import {atWork,civicCore} from './civic-engine.js';
import {agree} from './number-words.js';
import { roofState, waterState } from './river.js';
import {governed,connect,completePolity,wordKept,beginPolity,polityDay,scaleTown,isPolityOrder,politySyntax,check as polityCheck,payerOf as polityPayer,perform as polityPerform,validatePolity} from './polity/index.js';
import {SHOPS} from './polity/shops.js';
import {romeTravelDays} from './republican-governance.js';
import {prepareGround} from './polity/ground.js';
import {lotsOpen,watered} from './polity/regard.js';
import {hasPeers,beginPeers,peersDay,validatePeers,PEER_CHOICES,peerDecisionIssue,resolvePeerDecision} from './peers.js';
import {isVenture,ventureSyntax,ventureIssue,runVenture} from './ventures.js';
import {GAMES_ORDER, PALM_ORDER, hasGames, gamesSyntax, gamesIssue, holdGames} from './games.js';
import {SPEECH_ORDER, hasContio, speechSyntax, speechIssue, giveSpeech} from './contio.js';
import {STORY_ORDER, storyFor, storyIssue, signStory, validStoryHistory} from './embassies.js';
import {DOCKET_SITES} from './docket.js';
import {caseIssue,decideCase,gateIssue} from './street-business.js';
import {districtSize} from './district.js';
import {canTend,estimate,practices,tendJobs,workTick,moisture,term as furrowTerm} from './furrows.js';
import {signalTerm,signalFee,signalFuel,signalIssue,canSignal} from './signals.js';
import {waterAvailable,waterTerm,supplyPlan,delivery,waterIssue} from './water-service.js';
import {serviceSites as waterSites} from './settlement.js';
import {canFair,quote,seal,deliver,nextFair} from './market-day.js';
import {duties,watchDays,postCrew,postIssue,canPost} from './quarter.js';
import {retainerIssue,hireCarrier,term as carrierTerm} from './retainer.js';
import {fieldQuote,fieldJobs,startFieldWork,finishFieldWork} from './field-work.js';
import {formations,watchIssue} from './encounter.js';
import {remember,syncHomes} from './residents.js';
import {answerHearing,objection,civicDay,beginCivic,validateCivic,appointed,appraisalScore,civicBindings} from './civic-year.js';
import {pledgeStatus,promiseDeadline,promiseReward,promisePenalty} from './public-promise.js';
import {validateFounding,applyFounding,charterOf,foundingYear} from './founding.js';
import {initializeLegalPopulation,validatePopulationOptions} from './legal-population.js';
import {makeFrontierMap,ATLAS_IDS,placeOfAtlas} from './frontier-maps.js';
import {worksCount,levyShareBp,monthlyWorks} from './maritime.js';
import {STORY_PETITIONS,storyDecisionIssue,resolveStoryDecision} from './settlement-story.js';
import {WORLD_PETITION_CHOICES,worldDecisionIssue,resolveWorldDecision,expireWorldDecision,dailyWorld} from './settlement-world.js';
import {enlargeMap} from './enlarge-map.js';
import {colleagueVeto,sitsIn} from './house.js';
import {inscribe} from './inscriptions.js';
import {NUNDINAE,dayText} from './civil-calendar.js';
import {layRoutes,renameNeighbours} from './neighbourhood.js';
import {borderMarket} from './border-trade.js';
import {REALM_PETITION_CHOICES,realmDecisionIssue,resolveRealmDecision,realmLabor,dailyRealm,errandDays} from './realm.js';
import {placeAnnexes,settlementSyntax,settlementIssue,executeSettlementCommand,validateSettlementOptions,settlementLevel,settlementContent,settlementBuildIssue,initializeSettlement,monthlySettlement,housingCapacity,validateSettlement} from './settlement.js';
import {HAZARD_REVISION,hasSpatialFire,createFires,ignite,dailyFire,fightIssue,fightFire,validateFires} from './fire.js';
import {firstGovernanceDemandDay,institutionalProfile,datedLatinObligation,republicanGovernance,validateGovernanceOptions,initializeGovernance,civicDutyLabor,comitiaLabor,governanceSyntax,validateGovernanceCommand,executeGovernanceCommand,governanceLevyIssue,departDilectus,returnDilectus,advanceGovernance,validateGovernance} from './republican-governance.js';
import {householdFoodMarket} from './society-food.js';
import {larderNote,townSupply} from './town-supply.js';
import {constructionAllocation} from './construction-labor.js';
export {constructionAllocation} from './construction-labor.js';
import {advanceAgriculturalWork,initializeStapleWork} from './agriculture-work.js';
import {dispatchRegionalAid,regionalAidIssue} from './regional-aid.js';
import {validateFiscalOptions,monthlyUpkeep,expiryTerms} from './civic-costs.js';
import {newContracts,validateContractRevision} from './contracts.js';
import {makeOstiaMap} from './immersive-campaign.js';
import {nameFrontierNeighbors} from './frontier-cities.js';
import {initializeEconomy,validateEconomyOptions,economySyntax,validateEconomyCommand,executeEconomyCommand,advanceEconomy,validateEconomy} from './frontier-economy.js';
import {initializeProvince,SICILY_ID} from './provincial-scenario.js';
import {daysPlayed,eraOf} from './towns.js';
import {pushEvent,popEvent,compareEvents,canonicalHash,roll,clamp} from './kernel.js';
import {touchHousing,builtTiles,touchBuilt,trackBuilt} from './built.js';
import {BUILDINGS,VERSION,COMMAND_FIELDS,DEFAULT_CONTENT,getContent,getBuildings,validateContent,deepFreeze,roleTable} from './content.js';
import {evidenceProfileOf,EVIDENCE_PROFILE} from './crop-calendars.js';
import {validateChronicleProvenance} from './chronicle-evidence.js';
import {located} from './places.js';
import {climateBias} from './climate.js';
import {CHRONICLE,CHRONICLE_REVISION,chronicle,chronicleTiming,redateNews,harvestDayOf,LIVING_RULES,createLiving,livingLabor,monthlyLiving,syncLiving,livingDecisionIssue,resolveLivingDecision,validateLiving,LIVING_PETITIONS,LOCAL_CHRONICLE} from './living.js';
// Opt-in local chronicle: Living rules and Contracts v1 only (solo; network rejects contract revisions).
function validateChronicleOptions(o){if(Object.hasOwn(o,'chronicleRevision')&&(o.chronicleRevision!==CHRONICLE_REVISION||o.rules!=='living'||o.contractRevision!=='contracts-v1'))throw new Error('The local chronicle requires Living rules and Contracts v1');}
import {connectedRoads,hasRoadAccess} from './transport-graph.js';
import {createSociety,advanceSociety,validateSociety,validateSocietyCommand,executeSocietyCommand,allocate,changeGroupWealth,reconcileSociety} from './society.js';
import {createLogistics,advanceLogistics,monthlyLogistics,validateLogistics,logisticsSyntax,validateLogisticsCommand,executeLogisticsCommand,logisticsGraph,charterPlan,graphPass,regionalPlan,launchLegacy,stepLegacy,legacyNextDay,harvestCrops,consumeCommodity,syncProducts,redateWar} from './logistics.js';
import { notYours } from './polity/state.js';
import { asked,between, told } from './polity/voice.js';
export {BUILDINGS,getContent,getBuildings};
const ROOT_COMMODITIES=['grain','timber','stone','iron','ore','tools'];
const stock=(w,key)=>ROOT_COMMODITIES.includes(key)?w[key]:w.inventory[key];
const addStock=(w,key,q)=>{if(ROOT_COMMODITIES.includes(key))w[key]+=q;else w.inventory[key]+=q;};
const role=(w,key)=>roleTable(w).get(key);
const int=(n,min=0,max=1000000000)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const fail=(code,message)=>({ok:false,code,message});
/** Business done at a distance or needing preparation: an envoy, herald or messenger carries it and it takes effect on arrival. */
export const ERRANDS=Object.freeze(['realm.people','realm.rome','society.negotiate','diplomacy','festival']);
const MAX_ERRANDS=6;
const ERRAND_TITLES={'realm.people':['Envoys set out','Mounted envoys ride for the border with the town’s words.'],'realm.rome':['A legate leaves for Rome','He carries the council’s letter to the town’s friends in the city.'],'society.negotiate':['A delegation sets out','Two councillors ride to the neighbouring town with the draft of an agreement.'],diplomacy:['A delegation sets out','Councillors ride to the neighbouring town.'],festival:['A festival is proclaimed','Heralds cry the day in the forum; victims are bought and the tables hired.']};
function schedule(w,day,phase,type,data={},priority=0) {
 pushEvent(w.queue,{day,phase,priority,seq:w.nextSeq++,type,data});
}
function report(w,category,title,text,severity='info',provenance) {
 // The people of a governed town have their own words for what the older engine reports. A passage of the chronicle is quoted as it stands.
 if(w.constitution&&!provenance){const said=told(w,title,text);if(!said)return;[title,text]=said.map(agree);}
 w.events.unshift({id:w.nextEvent++,day:w.day,category,severity,title,text,...(provenance===undefined?{}:{provenance:structuredClone(provenance)})});
 if(w.events.length>150) w.events.length=150;
}
function adjacent(w,t) {
 return [[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>w.map.tiles[(t.y+dy)*w.map.width+t.x+dx]).filter(n=>n&&Math.abs(n.x-t.x)+Math.abs(n.y-t.y)===1);
}
 // Functioning buildings of one role: a single allocation-free pass over the parcels.
 const complete=(w,type)=>{const roles=roleTable(w);let n=0;for(const {building:b} of builtTiles(w))if(b.progress===100&&(b.condition??100)>=25&&roles.get(b.type)===type)n++;return n;};
// Contracts-v1: reserve a single finite pool, with stable parcel-ID tie breaks.
// All projects (including autonomous private housing) share this pool. A daily
// snapshot prevents a completed earlier event from lending its crew twice.
const constructionReservations=new WeakMap();
function refresh(w) {
 w.population=w.cohorts.reduce((n,c)=>n+c.count,0);
 w.housing=w.settlement?housingCapacity(w):complete(w,'housing')*28;
 syncLiving(w);w.baseLabor=w.living?livingLabor(w):Math.floor(w.population*55/100);
 if(newContracts(w)){
  const reserved=constructionAllocation(w);
  w.labor=Math.min(reserved.remaining,constructionReservations.get(w)??Infinity);
  return reserved;
 }
 let sites=0;for(const t of builtTiles(w))if(t.building.progress<100)sites++;const builders=sites*6;
 w.labor=Math.max(0,w.baseLabor-builders-w.activeLevy-civicDutyLabor(w)-comitiaLabor(w)-realmLabor(w)-(w.festivalUntil>w.day?12:0)+(w.society?.dailyLaborDelta??0));

}
const ESTATE_NAMES=Object.freeze(["Aelianus", "Fabianus", "Junianus", "Valerianus", "Terentianus", "Caecilianus", "Cornelianus", "Sempronianus", "Claudianus", "Licinianus", "Mucianus", "Popillianus", "Atilianus", "Manlianus", "Sulpicianus", "Hostilianus", "Furianus", "Marcianus", "Postumianus", "Servilianus"]);
function makeMap(w) {
 const tiles=[];
 for(let y=0;y<28;y++) for(let x=0;x<28;x++) {
  const riverX=22+Math.floor((y%14)/5)-(y>17?1:0);
  let terrain=x>=riverX&&x<=riverX+1?'water':(x<3||y<3||x===27||y===27?'forest':'grass');
  if(x>=4&&x<=7&&y>=4&&y<=8) terrain='hill';
  if(x>=3&&x<=8&&y>=15&&y<=25) terrain='field';
  const owner=terrain==='field'||(x>=8&&x<=18&&y>=7&&y<=19&&(x+y)%3===0)?'private':'public';
  const road=terrain!=='water'&&((y===13&&x>=5&&x<=21)||(x===13&&y>=6&&y<=23)||(y===17&&x>=8&&x<=19));
  tiles.push({id:y*28+x,x,y,terrain,owner,road,building:null,fertility:75+roll(w,'soil',y*28+x,25)});
 }
 w.map={width:28,height:28,tiles};
 const put=(x,y,type,owner='public')=>{
  const t=tiles[y*28+x]; t.owner=owner; t.terrain=type==='farm'?'field':'grass';
  t.building={type,progress:100,level:1,condition:100};
 };
 put(12,13,'forum'); put(14,10,'temple','sacred'); put(10,14,'granary'); put(12,16,'market'); put(14,14,'well');
 for(const [x,y] of [[9,10],[10,9],[12,9],[15,9],[16,10],[10,12],[15,12],[17,12],[9,15],[11,15],[15,15],[17,15],[9,18],[11,18],[14,18],[16,18],[12,20],[14,20]]) put(x,y,'housing','private');
 for(let i=0;i<6;i++) put(4+(i%2)*3,16+Math.floor(i/2)*4,'farm','private');
 for(let i=0;i<20;i++) { const t=tiles.filter(t=>t.terrain==='field')[i]; t.estateId=i; }
 // Guaranteed public learning space adjoining the central lane.
 for(const [x,y] of [[11,11],[12,11],[11,12],[12,12],[14,11],[16,13],[18,13],[19,13]]) {
  const t=tiles[y*28+x]; if(!t.building) {t.owner='public';t.terrain='grass';}
 }
}
/** The year a campaign opens: of the date chosen in a town's history, of an imagined town, or of the scenario. */
const likeness=w=>{const like=charterOf(w.options)?.like;return like?{like}:{};};
const startYear=(options,definition)=>eraOf(options)?.start??foundingYear(options)??definition.startYearBCE;
/** A town with a government may open on the first of any month (`openingTerms`); every other campaign opens on 1 March. */
const opensRightly=o=>!Object.hasOwn(o,'opens')||Object.hasOwn(o,'constitutionRevision')&&int(o.opens,1,359)&&o.opens%30===0;
/** What each of the twenty farms has in store in spring, and in the months after a harvest; and what the four neighbours have together. */
const SPRING_BARN=700,FULL_BARN=1000,REAPED=120,NEIGHBOURS_GRAIN=44000;
/** The next day of each thing that comes round every month, every quarter and every year. */
const recurring=w=>({weather:Math.floor((w.day-1)/360)*360+361,harvest:w.options.rules===LIVING_RULES?Math.floor((w.day+240)/360)*360+120:Math.floor((w.day+120)/360)*360+240,month:Math.floor(w.day/30)*30+30,hazard:Math.floor(w.day/90)*90+90});
export function createWorld(seed=240,options={}) {
 if(!int(seed,0,4294967295)||!options||typeof options!=='object'||Array.isArray(options)) throw new Error('Invalid scenario seed/options');
 if(Object.keys(options).some(k=>!['historyMode','climate','scenario','content','rules','evidenceProfile','contractRevision','populationRevision','governanceRevision','economyRevision','chronicleRevision','hazardRevision','settlementRevision','difficulty','information','founding','era','opens','civicRevision','fiscalRevision','constitutionRevision'].includes(k)))throw new Error('Unknown scenario option');
 validateFiscalOptions(options);validateContractRevision(options);validateSettlementOptions(options);validateFounding(options);validatePopulationOptions(options);validateGovernanceOptions(options);validateNativeEconomyOptions(options);
 const content=settlementLevel({options})?settlementContent(options.content??DEFAULT_CONTENT,settlementLevel({options})):options.content??DEFAULT_CONTENT;validateContent(content);
 const scenario=options.scenario??'colony',definition=content.scenarios[scenario];if(!definition)throw new Error('Unknown scenario');
 const historyMode=options.historyMode??'grounded',climate=options.climate??definition.climate;
 if(Object.hasOwn(options,'era')&&!(int(options.era,1)&&eraOf(options)))throw new Error('Unknown era');
 if(!opensRightly(options))throw new Error('Unknown opening day');
 const opens=options.opens??0,barns=opens>REAPED?FULL_BARN:SPRING_BARN;
 if(!['grounded','chronology','counterfactual'].includes(historyMode)||!['normal','dry','wet'].includes(climate)) throw new Error('Unknown scenario mode');
 if(options.rules!==undefined&&options.rules!==LIVING_RULES) throw new Error('Unknown rules profile');
 const w={version:VERSION,contentHash:content.hash,content:deepFreeze(structuredClone(content)),inventory:Object.fromEntries(Object.entries(content.commodities).filter(([k])=>!ROOT_COMMODITIES.includes(k)).map(([k,d])=>[k,d.initial])),seed,startYearBCE:startYear(options,definition),options:{historyMode,climate,scenario,...(options.era?{era:options.era}:{}),...(opens?{opens}:{})},day:opens,treasury:3200,grain:4800,timber:240,stone:200,iron:28,ore:0,tools:40,
 price:100,population:480,housing:504,labor:264,baseLabor:264,weather:'fair',harvestForecast:100,taxRate:5,ration:false,conserve:false,historyMode,
 health:90,activeLevy:0,levyDue:0,festivalUntil:0,lastFestival:-360,climateMemory:0,disruptionUntil:0,
 authority:{construct:true,spend:true,tax:true,trade:true,ritual:true,levy:true},
 cohorts:[{id:0,name:'Smallholders',status:'citizen laborers',count:250,wealth:600,debt:0,food:100,health:90,inventory:0},
 {id:1,name:'Tenant farmers',status:'Latin tenants',count:150,wealth:1500,debt:100,food:100,health:90,inventory:0},
 {id:2,name:'Freed artisans',status:'freed persons',count:50,wealth:1600,debt:0,food:100,health:92,inventory:0},
 {id:3,name:'Landed families',status:'propertied citizens',count:30,wealth:18000,debt:0,food:100,health:95,inventory:0}],
 estates:[],neighbors:[],routes:[],shipments:[],factions:[{id:'people',name:'Common households',support:65},{id:'landowners',name:'Landed council',support:65},{id:'priests',name:'Civic priesthood',support:70}],
 herds:[{id:0,species:'cattle',count:24,pasture:100,owner:'private'},{id:1,species:'sheep',count:60,pasture:100,owner:'private'}],
 pasture:100,petitionHistory:{},privateReviews:0,
 deposits:{stone:2800,iron:1200,timber:2200},events:[],decisions:[],journal:[],queue:[],nextSeq:0,nextEvent:0,nextShipment:0,nextDecision:0,
 stats:{harvest:0,lastHarvest:0,consumed:0,produced:0,imported:0,losses:0,regionalProduced:0,regionalConsumed:0,grainExported:0,initialGrain:62800,privateBuildings:0,publicBuildings:0,levied:0,constructionLabor:0,grainLedger:{initial:4800,harvest:0,imports:0,releases:0,rations:0,festivals:0,aid:0,losses:0},resourceProduced:{stone:0,timber:0,iron:0,tools:0},harvestHistory:[],priceHistory:[],populationHistory:[],taxCollected:0,tradePaid:0,householdImports:0,maintenancePaid:0,privateMaterialSales:0,hazards:0,wool:0,meat:0}};
 // An estate is named for the family that first held it, as a Roman farm was (fundus Cornelianus).
 for(let i=0;i<20;i++) w.estates.push({id:i,name:'Fundus '+ESTATE_NAMES[i],area:8+i%5,labor:8+i%3,grain:barns,owner:i%4,soil:80+roll(w,'estate',i,21),seed:20});
 ['Ficulea','Nomentum','Tibur','Ostia'].forEach((name,i)=>{
  w.neighbors.push({id:i,name,population:800+i*230,grain:8000+i*2000,trust:55,price:95+i*9,distance:12+i*9,wealth:5000,memories:[]});
  w.routes.push({id:i,from:i,to:'city',type:'road',open:true,travelDays:6+i*3,capacity:500+i*100,condition:100,closedUntil:0});
  w.routes.push({id:i+4,from:i,to:'city',type:'river',open:true,travelDays:4+i*2,capacity:1800-i*150,condition:100,closedUntil:0});
 });
 w.routes.sort((a,b)=>a.id-b.id);
 const {inventory,parcels,routes,levy,mapSize,atlasId,settling,districtHouse,townSupply,purses,deposits,...initial}=definition.initial;Object.assign(w,initial);
 // What each class brought with it, in percent of the usual purse.
 purses?.forEach((p,i)=>{w.cohorts[i].wealth=Math.floor(w.cohorts[i].wealth*p/100);});
 Object.assign(w.deposits,deposits);Object.assign(w.inventory,inventory??{});
 if(Object.hasOwn(options,'founding')){w.options.founding={...options.founding};applyFounding(w,options.founding);}
 w.stats.grainLedger.initial=w.grain;w.stats.initialGrain=NEIGHBOURS_GRAIN+20*barns+w.grain;w.stats.commodityProduced={};
 w.authority=Object.fromEntries(Object.keys(w.authority).map(k=>[k,content.offices[definition.office].capabilities.includes(k)]));
 if(atlasId==='ostia-castrum'){
  // The Tiber mouth's neighbours in 240 BCE: Laurentum and Lavinium on the Latin coast, the maritime
  // colony of Fregenae (245 BCE) across the river, and Rome upstream.
  w.geography={atlasId,placeId:'ostia'};['Laurentum','Lavinium','Fregenae','Roma'].forEach((name,i)=>w.neighbors[i].name=name);
  for(const r of w.routes)r.type=r.id===7?'river':'road';
  makeOstiaMap(w);
 }else if(atlasId){w.geography={atlasId,placeId:placeOfAtlas(atlasId),...likeness(w)};makeFrontierMap(w,atlasId);}
 else makeMap(w);
 if(mapSize>64)enlargeMap(w,atlasId,mapSize);
 // A surveyed plan (surveyed-towns.js) may say where the twenty estates stand: then every estate is set by the plan.
 if((parcels??[]).some(p=>Object.hasOwn(p,'estate')))for(const t of w.map.tiles)delete t.estateId;
 for(const p of parcels??[]){const t=w.map.tiles[p.tile];Object.assign(t,{terrain:p.terrain,owner:p.owner,road:p.road,building:p.building?{type:p.building,progress:100,level:1,condition:100}:null});if(Object.hasOwn(p,'estate'))t.estateId=p.estate;}
 for(const r of routes??[])Object.assign(w.routes[r.id],r);
 if(Object.hasOwn(options,'constitutionRevision')){w.options.constitutionRevision=options.constitutionRevision;scaleTown(w,options,content);prepareGround(w,options);w.population=w.cohorts.reduce((n,c)=>n+c.count,0);}
 nameFrontierNeighbors(w);if(Object.hasOwn(options,'constitutionRevision'))renameNeighbours(w);
 if(levy){w.activeLevy=Object.hasOwn(options,'constitutionRevision')?Math.min(levy.workers,Math.floor(w.population/10)):levy.workers;schedule(w,levy.days,0,'returnLevy');}
 w.society=createSociety(w,definition);{const family=charterOf(w.options)?.family;for(const a of w.society.actors)a.name=family?.[a.id]??a.name;}initializeProvince(w);w.logistics=createLogistics(w);
 if(Object.hasOwn(options,'contractRevision'))w.options.contractRevision=options.contractRevision;
 if(Object.hasOwn(options,'populationRevision'))w.options.populationRevision=options.populationRevision;
 if(Object.hasOwn(options,'governanceRevision'))w.options.governanceRevision=options.governanceRevision;
 initializeLegalPopulation(w);initializeGovernance(w);
 if(Object.hasOwn(options,'evidenceProfile'))w.options.evidenceProfile=options.evidenceProfile;
 if(options.rules===LIVING_RULES)w.options.rules=LIVING_RULES;
 if(Object.hasOwn(options,'chronicleRevision'))w.options.chronicleRevision=options.chronicleRevision;validateChronicleOptions(w.options);
 evidenceProfileOf(w);initializeStapleWork(w,w.logistics.crops);
 if(options.rules===LIVING_RULES){refresh(w);w.living=createLiving(w);}
 if(Object.hasOwn(options,'hazardRevision')){if(options.hazardRevision!==HAZARD_REVISION)throw new Error('Unknown hazard revision');w.options.hazardRevision=options.hazardRevision;}
 createFires(w);refresh(w);
 // The weather of a year is settled on its first morning.
 const coming=recurring(w);if(opens)weather(w);else schedule(w,coming.weather,1,'weather');
 schedule(w,coming.month,4,'month');schedule(w,coming.harvest,2,'harvest');schedule(w,opens+firstGovernanceDemandDay(w),0,'boundary');schedule(w,coming.hazard,5,'hazard');
 if(scenario===SICILY_ID)report(w,'administration','Agyrium’s grain delegation','Preserve private holdings, fund civic obligations and carry grain to the Syracuse depot.');
 else report(w,'administration','A colony in your care','Build on public land, watch the harvest, and keep grain within reach of every household.');
 if(options.populationRevision)report(w,'population','Legal population register opened','Free foreigners, enslaved people and freed men and women now appear in Households & food access. Status, citizenship and wealth are tracked separately; status limits contracts and office.');
 if(Object.hasOwn(options,'economyRevision'))w.options.economyRevision=options.economyRevision;
 initializeEconomy(w);
 if(Object.hasOwn(options,'settlementRevision'))w.options.settlementRevision=options.settlementRevision;
 for(const k of ['difficulty','information'])if(Object.hasOwn(options,k))w.options[k]=options[k];
 if(options.fiscalRevision){
  w.options.fiscalRevision=options.fiscalRevision;
  w.stats.emergencyPaid=0;
 }
 initializeSettlement(w);if(Object.hasOwn(options,'constitutionRevision'))layRoutes(w);
 if(districtHouse&&w.settlement)w.housing=housingCapacity(w);
 beginCivic(w,options);if(hasPeers(w))beginPeers(w);
 beginPolity(w,options,{report:(...a)=>report(w,...a),refresh:()=>refresh(w)});if(governed(w))syncHomes(w);
 return w;
}
function validateNativeEconomyOptions(options){validateEconomyOptions(options);if(Object.hasOwn(options,'economyRevision')&&options.contractRevision!=='contracts-v1')throw new Error('The frontier economy requires Contracts v1');}
export const stateHash=w=>canonicalHash(w);
const societyContext=w=>({report:(...args)=>report(w,...args),schedule:(...args)=>schedule(w,...args),refresh:()=>refresh(w),releaseGrain:q=>release(w,q,'rations'),visitorTrade:(neighbor,quantity,buyer)=>visitorTrade(w,neighbor,quantity,buyer)});
function dailySociety(w){
 const s=w.society,r=s.religion,day=w.day;
 // Exact daily publication without cloning unchanged aggregate ownership.
 // Deadlines still execute after this day's core events, never backfilled.
 let changed=false;
 for(let i=0;i<w.cohorts.length;i++){
  const c=w.cohorts[i],a=s.aggregate[i];
  if(c.count!==a.count||c.wealth!==a.wealth||c.debt!==a.debt||
     c.inventory!==a.inventory||c.food!==a.food||c.health!==a.health){changed=true;break;}
 }
 const due=changed||day%120===0||s.offices.some(o=>o.nextElection<=day)||s.tenures.some(t=>t.tenant&&t.nextRent<=day)||s.loans.some(l=>l.status==='active'&&l.nextDue<=day)||s.enquiries.some(e=>e.due<=day)||r.visitors.some(v=>v.depart<=day)||r.workUntil===day||r.calendar.some(e=>e.enabled&&e.day===(day-1)%360+1&&e.lastYear!==Math.floor((day-1)/360))||s.relations.some(rel=>rel.trust!==w.neighbors[rel.neighbor].trust);
 if(due){advanceSociety(w,societyContext(w));syncProducts(w);}else s.lastDay=day;
}
const SOCIETY_FIELDS={platform:'candidate policy',patronage:'candidate faction amount',split:'group count name',merge:'from into',landSale:'estate buyer offer',purchaseLand:'tile offer',lease:'estate tenant rent days',credit:'lender borrower amount interest estate',repay:'loan amount',resolveDispute:'dispute choice',charity:'source group quantity',ritual:'network source',calendar:'network enabled source',enquire:'neighbor source subject',negotiate:'neighbor policy amount'};
function societySyntax(c){
 if(!c||typeof c!=='object'||Array.isArray(c)||![Object.prototype,null].includes(Object.getPrototypeOf(c))||Reflect.ownKeys(c).some(k=>typeof k!=='string'))return false;
 const ds=Object.getOwnPropertyDescriptors(c);if(Object.values(ds).some(d=>!d.enumerable||d.get||d.set))return false;
 const suffix=c.type?.slice(8);if(!Object.hasOwn(SOCIETY_FIELDS,suffix))return false;const fields=SOCIETY_FIELDS[suffix];
 const keys=fields.split(' ');if(Object.keys(c).length!==keys.length+1||!keys.every(k=>Object.hasOwn(c,k)))return false;
 const numeric=new Set(['amount','count','estate','offer','tile','rent','days','interest','quantity','neighbor']);
 return keys.every(k=>numeric.has(k)?int(c[k],k==='interest'||k==='neighbor'||k==='estate'||k==='tile'?0:1):k==='enabled'?typeof c[k]==='boolean':typeof c[k]==='string'&&c[k].length>0&&c[k].length<=80);
}
function shape(cmd) {
 if(!cmd||typeof cmd!=='object'||Array.isArray(cmd)||!Object.hasOwn(COMMAND_FIELDS,cmd.type)) return false;
 const fields=COMMAND_FIELDS[cmd.type];
 return Object.keys(cmd).length===fields.length+1&&fields.every(k=>Object.hasOwn(cmd,k))&&Object.keys(cmd).every(k=>k==='type'||fields.includes(k));
}
function safeCommandType(c){
 if(!c||typeof c!=='object'||Array.isArray(c))return null;
 const proto=Object.getPrototypeOf(c);
 if(proto!==Object.prototype&&proto!==null)return null;
 let type=null;
 for(const key of Reflect.ownKeys(c)){
  if(typeof key!=='string')return null;
  const field=Object.getOwnPropertyDescriptor(c,key);
  if(!field?.enumerable||!Object.hasOwn(field,'value'))return null;
  if(key==='type'&&typeof field.value==='string')type=field.value;
 }
 return type;
}
function syntax(c,w,type=safeCommandType(c)) {
 if(type===null)return false;
 if(type==='furrow')return canTend(w)&&Object.keys(c).length===4&&['task','estate','delay'].every(k=>Object.hasOwn(c,k))&&typeof c.task==='string'&&Object.hasOwn(practices,c.task)&&int(c.estate,0,w.estates.length-1)&&int(c.delay,0,6);
 if(type==='signal')return canSignal(w)&&Object.keys(c).length===2&&Object.hasOwn(c,'tile')&&int(c.tile,0,w.map.tiles.length-1);
 if(type==='water')return waterAvailable(w)&&Object.keys(c).length===2&&Object.hasOwn(c,'tile')&&int(c.tile,0,w.map.tiles.length-1);
 if(type==='fair')return canFair(w)&&Object.keys(c).length===3&&Object.hasOwn(c,'slot')&&Object.hasOwn(c,'supply')&&int(c.slot,0,3)&&typeof c.supply==='boolean';
 if(type==='quarter')return Object.keys(c).length===(Object.hasOwn(c,'to')?4:3)&&(!Object.hasOwn(c,'to')||governed(w)&&int(c.to,0,w.map.tiles.length-1))&&Object.hasOwn(c,'tile')&&Object.hasOwn(c,'duty')&&typeof c.duty==='string'&&int(c.tile,0,w.map.tiles.length-1)&&canPost(w,c.duty);
 if(type==='retainer')return newContracts(w)&&Object.keys(c).length===2&&Object.hasOwn(c,'route')&&int(c.route,0,w.routes.length-1);
 if(type==='field')return newContracts(w)&&Object.keys(c).length===3&&int(c.estate,0,19)&&['hands','manure','seed'].includes(c.task);
 if(type==='convoy')return Object.keys(c).length===10&&int(c.limit,0,1000000000)&&w.routes.length===8&&
  w.routes.every(r=>Object.hasOwn(c,'r'+r.id)&&int(c['r'+r.id],0,10000))&&w.routes.some(r=>c['r'+r.id]>0);
 if(type===STORY_ORDER)return !!storyFor(w)&&Object.keys(c).length===3&&int(c.stage,0,3)&&int(c.choice,1,3);
 if(isVenture(type))return !!w.peers&&ventureSyntax(c);
 if(type===GAMES_ORDER||type===PALM_ORDER)return hasGames(w)&&gamesSyntax(c);
 if(type===SPEECH_ORDER)return hasContio(w)&&speechSyntax(c);
 if(type==='civic.case')return !!w.civic&&Object.keys(c).length===4&&['camp','survey','granary',...DOCKET_SITES].includes(c.site)&&int(c.stage,1,2)&&int(c.choice,1,2);
 if(type==='civic.patrol')return !!w.civic&&Object.keys(c).length===3&&int(c.tile,0,w.map.tiles.length-1)&&int(c.to,0,w.map.tiles.length-1);
 if(type==='civic.gates')return !!w.civic&&Object.keys(c).length===2&&typeof c.barred==='boolean';
 if(type==='civic.contract')return !!w.civic?.roll&&Object.keys(c).length===4&&int(c.neighbor,0,3)&&[200,400].includes(c.quantity)&&['cash','credit'].includes(c.terms);
 if(type==='civic.bid')return !!w.civic&&Object.keys(c).length===3&&int(c.neighbor,0,3)&&[5,10].includes(c.discount);
 if(type==='civic.watch')return !!w.civic&&Object.keys(c).length===2&&typeof c.formation==='string'&&Object.hasOwn(formations,c.formation);
 if(type==='civic.answer')return !!w.civic&&Object.keys(c).length===3&&int(c.stage,1,2)&&int(c.choice,1,2);
 if(type==='promise')return Object.keys(c).length===2&&int(c.choice,1,2);
 if(isPolityOrder(type))return governed(w)&&politySyntax(c);
 if(type.startsWith('economy.'))return Boolean(w.options.economyRevision)&&economySyntax(c);
 if(type==='fire.fight')return hasSpatialFire(w)&&Object.keys(c).length===2&&int(c.tile,0,w.map.tiles.length-1);
 if(type==='demolish'||type==='relocate')return Object.hasOwn(c,'tile')&&int(c.tile,0,w.map.tiles.length-1)&&(type==='demolish'?Object.keys(c).length===2:Object.keys(c).length===3&&Object.hasOwn(c,'to')&&int(c.to,0,w.map.tiles.length-1));
 if(type==='construction.cancel')return Object.keys(c).length===2&&int(c.tile,0,w.map.tiles.length-1);
 if(type==='construction.set')return newContracts(w)&&Object.keys(c).length===4&&['tile','priority','crew'].every(k=>Object.hasOwn(c,k))&&int(c.tile,0,w.map.tiles.length-1)&&int(c.priority,0,10)&&int(c.crew,0,24);
 if(type.startsWith('governance.'))return republicanGovernance(w)&&governanceSyntax(c,w);
 if(type.startsWith('logistics.'))return logisticsSyntax(c,w);
 if(type.startsWith('settlement.')||type.startsWith('realm.'))return settlementSyntax(c,w);
 if(type.startsWith('society.'))return societySyntax(c);
 if(type==='errand')return settlementLevel(w)>=6&&Object.keys(c).length===2&&ERRANDS.includes(safeCommandType(c.command))&&syntax(c.command,w);
 if(!shape(c)) return false;
 switch(c.type) {
 case 'build':return typeof c.building==='string'&&Object.hasOwn(getBuildings(w),c.building)&&getBuildings(w)[c.building].placeable&&int(c.tile,0,(w?.map?.tiles.length??784)-1);
 case 'purchase':return int(c.tile,0,(w?.map?.tiles.length??784)-1);
 case 'tax':return int(c.rate,0,20);
 case 'ration':case 'conserve':return typeof c.enabled==='boolean';
 case 'import':return int(c.neighbor,0,3)&&int(c.quantity,1,10000);
 case 'release':return int(c.quantity,1);
 case 'levy':return typeof c.accept==='boolean';
 case 'diplomacy':return int(c.neighbor,0,3)&&['gift','road','aid'].includes(c.action);
 case 'decide':return (typeof c.id==='string'||int(c.id))&&typeof c.choice==='string';
 case 'festival':return true;
 default:return false;
 }
}
/** Out of office in a settlement campaign, the family may still build for the town at its own cost (euergetism). */
export const benefaction=w=>!governed(w)&&Boolean(!governed(w)&&w.settlement&&w.society&&!(w.authority.construct&&w.authority.spend));
const family=w=>w.society.groups.find(g=>g.id===w.society.actors.find(a=>a.id===w.society.player).group);
/** Coins a benefactor pays: the work itself and the town's price for its timber and stone. */
export const benefactionCost=d=>economy.benefaction(d.cost,d.timber,d.stone);
const BENEFACTION_CREDIT=3;
// A water parcel can carry a span where, along one axis, the water through it is at most three parcels wide with land at both ends.
function crossing(w,t) {
 const {tiles,width,height}=w.map,at=(x,y)=>x>=0&&y>=0&&x<width&&y<height?tiles[y*width+x]:null;
 return [[1,0],[0,1]].some(([dx,dy])=>{
  let run=1,ends=0;
  for(const s of [1,-1])for(let k=1;;k++){const o=at(t.x+dx*s*k,t.y+dy*s*k);if(o?.terrain==='water'){if(++run>3)return false;}else{if(o)ends++;break;}}
  return ends===2;
 });
}
// A span becomes a road on completion. A gate or arch may stand over a
// street, in which case the street only becomes selectable after removal.
export function removableWork(w,t) {
 if(!t||t.owner!=='public')return null;
 const b=t.building;
 if(!b)return t.road?(t.terrain==='water'?'bridge':'road'):null;
 const d=getBuildings(w)[b.type];
 return b.progress===100&&!b.private&&d?.placeable&&!['forum','housing','annex','necropolis'].includes(d.role)?b.type:null;
}
function buildIssue(w,c) {
 const d=getBuildings(w)[c.building],t=w.map.tiles[c.tile];
 const own=benefaction(w);
 if(!own&&(!w.authority.construct||!w.authority.spend)) return fail('AUTHORITY','Your office cannot commission public works.');
 if(!d?.placeable||!int(d.days,1,1000)||!Object.hasOwn(getBuildings(w),c.building)||!int(c.tile,0,(w?.map?.tiles.length??784)-1)||!t) return fail('BUILDING','Choose a valid public work and parcel.');
 if(t.owner!=='public') return fail('OWNERSHIP',t.owner==='sacred'?'Sacred ground cannot be appropriated.':'Purchase private land before building.');
 if(d.role==='bridge'){if(t.terrain!=='water'||t.building||t.road||!crossing(w,t))return fail('TERRAIN','A bridge spans open water no more than three parcels across, from bank to bank.');}
 else if(t.terrain==='water'||t.building||(d.role==='road'&&t.road)) return fail('OCCUPIED','There is water here, or a building, or already a street.');
 if(['quarry','mine'].includes(d.role)&&t.terrain!=='hill') return fail('TERRAIN','A quarry or a mine needs a rocky hillside.');
 if(d.role==='forester'&&t.terrain!=='forest'&&!adjacent(w,t).some(n=>n.terrain==='forest')) return fail('TERRAIN','Woodcutters need woodland.');
 if(d.role==='landing'&&!adjacent(w,t).some(n=>n.terrain==='water')) return fail('TERRAIN','A landing needs an adjacent river parcel.');
 if((d.terrain&&t.terrain!==d.terrain)||(d.adjacentTerrain&&!adjacent(w,t).some(n=>n.terrain===d.adjacentTerrain)))return fail('TERRAIN','This work cannot stand on such ground.');
 {const era=settlementBuildIssue(w,d,t);if(era)return fail(era.code,era.message);}
 for(const [key,q] of Object.entries(d.materials??{}))if(stock(w,key)<q+(key==='timber'?d.timber:key==='stone'?d.stone:0))return fail('RESOURCES','The public stores lack goods that this work needs.');
 const issue=economy.commission(own,own?family(w).wealth:0,w.treasury,w.timber,w.stone,w.labor,d.cost,d.timber,d.stone);
 if(issue===1) return fail('FUNDS',`Out of office you build at your own cost: ${benefactionCost(d)} coins from the family purse, materials bought from the town.`);
 if(issue===2) return fail('RESOURCES',own?'The town’s yards do not hold the timber and stone to sell you.':'The treasury or material stores cannot cover this work.');
 if(issue===3) return fail('LABOR','There are not enough free hands for another crew.');
 return null;
}
const polityBase=w=>({report:(...a)=>report(w,...a),refresh:()=>refresh(w)});
/** An order is first of all somebody's to give (polity/index.js); what it costs and needs is the order's own business. */
function validate(w,order) {
 const c=located(w,order);
 if(!governed(w))return validateOrder(w,c);
 const type=safeCommandType(c);if(type===null)return fail('MALFORMED','Commands must be plain data records.');
 if(!type.startsWith('economy.')&&!syntax(c,w,type))return fail('MALFORMED','The command contains an invalid value, is incomplete, or has unexpected fields.');
 return polityCheck(w,c,()=>validateOrder(w,c),polityBase(w));
}
function validateOrder(w,c) {
 const type=safeCommandType(c);if(type===null)return fail('MALFORMED','Commands must be plain data records.');
 if(type.startsWith('economy.')){if(!economySyntax(c))return fail('MALFORMED','Invalid frontier economy command.');const r=validateEconomyCommand(w,c);return r.ok?null:r;}
 if(type==='fire.fight'){if(!syntax(c,w,type))return fail('MALFORMED','Choose a burning parcel.');const issue=fightIssue(w,c);return issue?fail('FIRE',issue):null;}
 if(type.startsWith('governance.')){const r=validateGovernanceCommand(w,c);return r.ok?null:r;}
 if(type.startsWith('logistics.')){const r=validateLogisticsCommand(w,c);return r.ok?null:r;}
 if(type.startsWith('settlement.')||type.startsWith('realm.'))return settlementIssue(w,c);
 if(type.startsWith('society.')){const r=validateSocietyCommand(w,c);return r.ok?null:r;}
 if(type==='errand'){
  if(!syntax(c,w,type))return fail('MALFORMED','Only envoys, heralds and messengers carry an errand.');
  const sent=w.queue.filter(e=>e.type==='errand');
  if(sent.length>=MAX_ERRANDS)return fail('ERRANDS',`${MAX_ERRANDS} messengers are already on the road.`);
  if(sent.some(e=>canonicalHash(e.data.command)===canonicalHash(c.command)))return fail('ERRANDS','A messenger is already on the road with that errand.');
  return validateOrder(w,c.command);
 }
 if(!syntax(c,w,type)) return fail('MALFORMED','The command contains an invalid value, is incomplete, or has unexpected fields.');
 if(type==='furrow'){
  const q=estimate(w,c.estate,c.task,c.delay);
  return q.issue?fail('FURROW',q.issue):null;
 }
 if(type==='signal'){
  const reason=signalIssue(w,w.map.tiles[c.tile]);
  return reason?fail('SIGNAL',reason):null;
 }
 if(type==='water'){
  const plan=supplyPlan(w,waterSites(w)),reason=waterIssue(w,plan,delivery(w,plan,w.map.tiles[c.tile]));
  return reason?fail('WATER',reason):null;
 }
 if(type==='fair'){const reason=quote(w,c.slot,c.supply).issue;return reason?fail('FAIR',reason):null;}
 if(type==='quarter'){
  const reason=postIssue(w,c.tile,c.duty,c.to);
  return reason?fail('QUARTER',reason):null;
 }
 if(type==='retainer'){
  const reason=retainerIssue(w,c.route);
  return reason?fail('RETAINER',reason):null;
 }
 if(type==='field'){
  const {reason}=fieldQuote(w,c.estate,c.task);
  return reason?fail('FIELD',reason):null;
 }
 if(type===STORY_ORDER){const reason=storyIssue(w,c);return reason?fail('STORY',reason):null;}
 if(w.peers){const reason=ventureIssue(w,c);if(reason)return fail('PLACE',reason);if(isVenture(type))return null;}
 if(type===GAMES_ORDER||type===PALM_ORDER){const reason=gamesIssue(w,c);return reason?fail('GAMES',reason):null;}
 if(type===SPEECH_ORDER){const reason=speechIssue(w);return reason?fail('CONTIO',reason):null;}
 if(type==='civic.case'){const reason=caseIssue(w,c);return reason?fail('HEARING',reason):null;}
 if(type==='civic.patrol'||type==='civic.gates'){const reason=gateIssue(w,c);return reason?fail('WATCH',reason):null;}
 if(type==='civic.contract'){
  const q=contractQuote(w,c.neighbor,c.quantity,c.terms);
  return q.reason?fail('MARKET',q.reason):null;
 }
 if(type==='civic.bid'){
  if(!complete(w,'market'))return fail('MARKET','A working market is required.');
  if(w.journal.some(e=>e.day===w.day&&[type,'civic.contract'].includes(e.command.type)))return fail('MARKET','The brokers will hear another offer tomorrow.');
  return validateOrder(w,{type:'import',neighbor:c.neighbor,quantity:200});
 }
 if(type==='civic.watch'){const reason=watchIssue(w,c.formation);return reason?fail('WATCH',reason):null;}
 if(type==='civic.answer'){const reason=objection(w,c);return reason?fail('HEARING',reason):null;}
 if(type==='promise')return !w.settlement||w.options.information==='strict'||w.promise||w.day>=promiseDeadline(w)||!pledgeStatus(w,c.choice)?fail('PROMISE','No public promise is available.'):null;
 switch(c.type) {
 case 'demolish': case 'relocate': {
  if(!w.authority.construct||!w.authority.spend)return fail('AUTHORITY','Only the magistrate may remove public works.');
  const building=removableWork(w,w.map.tiles[c.tile]);
  if(!building)return fail('PROJECT','Choose a completed public work or road.');
  if(w.fires?.some(f=>f.tile===c.tile)||w.queue.some(e=>['quarter','water','signal'].includes(e.type)&&e.data.tile===c.tile))
   return fail('BUSY','Wait until the fire or duty here ends.');
  return c.type==='relocate'?buildIssue(w,{type:'build',tile:c.to,building}):null;
 }
 case 'construction.cancel': {
  if(!w.authority.construct)return fail('AUTHORITY','Your current office cannot direct public works.');
  const t=w.map.tiles[c.tile],b=t?.building;
  return !b||b.private||b.type==='annex'||t.owner!=='public'||b.progress===100?fail('PROJECT','Choose an unfinished municipal project.'):null;
 }
 case 'construction.set': {
  if(!w.authority.construct||!w.authority.spend)return fail('AUTHORITY','Your current office cannot direct public works.');
  const t=w.map.tiles[c.tile],b=t?.building;
  return !b||b.private||t.owner!=='public'||b.progress===100?fail('PROJECT','Choose an unfinished municipal project.'):null;
 }
 case 'build':return buildIssue(w,c);
 case 'purchase': {
  const t=w.map.tiles[c.tile];
  if(!w.authority.spend||!int(c.tile,0,(w?.map?.tiles.length??784)-1)||!t||t.owner!=='private'||t.building||t.terrain==='field') return fail('OWNERSHIP','Only an empty private plot in the town is for sale.');
  return w.treasury<120?fail('FUNDS','A private parcel costs 120 coins.'):null;
 }
 case 'tax':{if(!w.authority.tax)return fail('AUTHORITY','Only the sitting magistrate sets the tax.');if(!int(c.rate,0,20))return fail('TAX','Tax rate must be a whole number between 0 and 20.');const veto=colleagueVeto(w,c.rate);return veto?fail('VETO',`${veto.name}, your colleague in office, forbids so steep a rise. Raise the assessment two points at a time, or bind his house to yours by marriage.`):null;}
 case 'ration':case 'conserve':return !w.authority.spend?fail('AUTHORITY','Your office cannot set public resource policy.'):typeof c.enabled!=='boolean'?fail('MALFORMED','This policy requires true or false.'):null;
 case 'release':return !w.authority.spend||!int(c.quantity,1)||c.quantity>w.grain?fail('GRAIN','The public store does not hold so much.'):null;
 case 'convoy':{
  if(!w.authority.spend||!w.authority.trade)return fail('AUTHORITY','Only a magistrate with spending and trading powers may hire carriers.');
  const loads=convoyLoads(w,c);
  if(loads.some(l=>!l.plan))return fail('CAPACITY','A carrier cannot take that load today. Check free space and onward passage.');
  for(const n of w.neighbors)if(loads.filter(l=>l.from===n.id).reduce((q,l)=>q+l.quantity,0)>n.grain)
   return fail('STOCK',n.name+' cannot supply the whole order. No coin has changed hands.');
  const bill=loads.reduce((total,l)=>total+tradeCost(w.neighbors[l.from],{freight:l.plan.cost},l.quantity),0);
  if(c.limit&&bill>c.limit)return fail('LIMIT','The sellers ask more than your limit. No grain or money moved.');
  return bill>w.treasury?fail('FUNDS','The treasury cannot cover all the grain and freight. No carriers hired.'):null;
 }
 case 'import': {
  if(!w.authority.trade||!w.authority.spend||!int(c.neighbor,0,3)||!int(c.quantity,1,10000)) return fail('TRADE','Choose a community and positive whole grain quantity.');
  const n=w.neighbors[c.neighbor],route=chooseRoute(w,c.neighbor,c.quantity);
  if(!route) return fail('CAPACITY','No open road has room for so much. A landing takes larger cargoes.');
  if(n.grain<c.quantity) return fail('STOCK','The neighbours do not have so much grain.');
  if(w.treasury<tradeCost(n,route,c.quantity)) return fail('FUNDS','The treasury cannot cover grain and freight.');
  return null;
 }
 case 'decide': {
  if((typeof c.id!=='string'&&!int(c.id))||typeof c.choice!=='string') return fail('DECISION','Choose an existing petition and response.');
  const d=w.decisions.find(d=>d.id===c.id&&d.expires>w.day);
  if(!d||!d.choices.some(x=>x.id===c.choice)) return fail('DECISION','That petition or response is no longer available.');
  return decisionIssue(w,d,c.choice);
 }
 case 'levy':return typeof c.accept!=='boolean'||!w.authority.levy||w.levyDue<=w.day?fail('LEVY','There is no pending recruitment demand.'):levyIssue(w,c.accept);
 case 'diplomacy': {
  if(!w.authority.spend||!w.authority.trade||!int(c.neighbor,0,3)||!['gift','road','aid'].includes(c.action)) return fail('DIPLOMACY','Choose a neighboring community and a valid diplomatic action.');
  if(c.action==='gift'&&w.treasury<100) return fail('FUNDS','A delegation gift costs 100 coins.');
  if(c.action==='road'&&(w.treasury<120||w.timber<8||w.stone<12)) return fail('RESOURCES','Joint road works need 120 coins, 8 timber and 12 stone.');
  if(c.action==='aid'&&newContracts(w))return regionalAidIssue(w,c.neighbor);
  if(c.action==='aid'&&w.grain<200) return fail('GRAIN','Aid requires 200 grain from the public reserve.');
  return null;
 }
 case 'festival':return !w.authority.ritual||!w.authority.spend||!complete(w,'temple')||w.treasury<100||w.grain<120||w.day-w.lastFestival<90?fail('FESTIVAL','A festival needs a functioning sanctuary, 100 coins, 120 grain and 90 days between celebrations.'):null;
 default:return fail('UNAVAILABLE','This action is not currently available.');
 }
}
export function validateCommand(w,c) {return validate(w,c)??{ok:true}; }
/** The decree that would pay for an order the town accepts, or null where none does. */
export const paidBy=(w,c)=>governed(w)?polityPayer(w,c,()=>validateOrder(w,c),polityBase(w)):null;
export function command(w,c) {
 if(w.civic&&!atWork(w))return civicCore().civic.withWorld(w,{},()=>applyCommand(w,c));
 return applyCommand(w,c);
}
export function applyCommand(w,c) {
 if(inspectionPending(w))return fail('inspection','Finish the inspected day before issuing commands');
 const issue=validate(w,c); if(issue) return issue;
 const written=JSON.parse(JSON.stringify(c));c=located(w,written);
 const r=governed(w)?polityPerform(w,c,()=>apply(w,c),()=>validateOrder(w,c),polityBase(w)):apply(w,c);if(r.ok){w.journal.push({day:w.day,command:written});syncHomes(w);}return r;
}
/** Carries out a validated command. The journal is the caller's business: an errand is journalled when sent, not when it lands. */
function apply(w,c) {
 if(c.type==='furrow'){
  const q=estimate(w,c.estate,c.task,c.delay);
  const g=w.society.groups.find(g=>g.cohort===1);
  changeGroupWealth(w,g.id,q.fee);w.treasury-=q.fee;
  schedule(w,w.day+1,2,'furrow',{estate:c.estate,task:c.task,water:moisture(w,q.band),score:0,elapsed:c.delay?-c.delay:0});
  report(w,'agriculture',practices[c.task],w.estates[c.estate].name+' · '+q.fee+' coin for eight days of fieldwork.');
  return {ok:true};
 }
 if(c.type==='signal'){
  const g=w.society.groups.find(g=>g.cohort===0);
  changeGroupWealth(w,g.id,signalFee);w.treasury-=signalFee;
  w.timber-=signalFuel;consumeCommodity(w,'timber',signalFuel);
  schedule(w,w.day+signalTerm,0,'signal',{tile:c.tile});
  report(w,'region','Signal fire prepared','Lookouts at parcel '+(c.tile+1)+' will keep watch for 180 days.');
  return {ok:true};
 }
 if(c.type==='water'){
  const q=delivery(w,supplyPlan(w,waterSites(w)),w.map.tiles[c.tile]);
  const g=w.society.groups.find(g=>g.cohort===0);
  changeGroupWealth(w,g.id,q.fee);w.treasury-=q.fee;
  schedule(w,w.day+waterTerm,7,'water',{tile:c.tile});
  report(w,'population','Water carriers hired',q.fee+' coin for 90 days. The first round reaches '+q.homes.length+' homes.');
  return {ok:true};
 }
 if(c.type==='fair'){seal(w,c,schedule,report);return {ok:true};}
 if(c.type==='quarter'){postCrew(w,c,schedule,report);return {ok:true};}
 if(c.type==='retainer'){hireCarrier(w,c.route,schedule,report);return {ok:true};}
 if(c.type==='field'){startFieldWork(w,c,schedule,report);return {ok:true};}
 if(c.type.startsWith('economy.'))return executeEconomyCommand(w,c);
 if(c.type==='fire.fight'){fightFire(w,c.tile,k=>role(w,k),fireCtx(w));refresh(w);return {ok:true};}
 if(c.type.startsWith('governance.'))return executeGovernanceCommand(w,c,societyContext(w));
 if(c.type.startsWith('logistics.'))return executeLogisticsCommand(w,c);
 if(c.type.startsWith('settlement.')||c.type.startsWith('realm.')){executeSettlementCommand(w,c,{report:(...a)=>report(w,...a),refresh:()=>refresh(w)});refresh(w);return {ok:true};}
 if(c.type.startsWith('society.')){const r=executeSocietyCommand(w,c,societyContext(w));if(r.ok)syncProducts(w);return r;}
 if(isVenture(c.type)){runVenture(w,c,societyContext(w));syncProducts(w);refresh(w);return {ok:true};}
 switch(c.type) {
 case 'civic.case':decideCase(w,c,report,release);break;
 case 'civic.patrol':
  w.treasury-=48;report(w,'administration','Watch on the streets','A lamp patrol walks between the two posts for sixty days.');break;
 case 'civic.gates':
  if(c.barred)w.treasury-=60;
  report(w,'administration',c.barred?'Double watch at the gates':'Normal gate watch',c.barred?'Extra guards for sixty days.':'The additional guards stand down.');break;
 case 'civic.contract': {
  const q=contractQuote(w,c.neighbor,c.quantity,c.terms);
  depart(w,c.neighbor,c.quantity,'city',null,null,0,q.now);
  if(q.balance){
   w.civic.roll.notes.push({neighbor:c.neighbor,due:w.day+60,amount:q.balance,balance:q.balance});
   report(w,'economy','Credit at the scales',q.balance+' coins due on '+onDay(w,w.day+60)+', even if the shipment is lost.','significant');
  }
  break;
 }
 case 'civic.bid': {
  const n=w.neighbors[c.neighbor];
  if(n.trust>=c.discount*4+20)depart(w,c.neighbor,200,'city',null,null,c.discount);
  else report(w,'economy','The broker declines','The offer was too low. No money changed hands.');
  break;
 }
 case GAMES_ORDER:case PALM_ORDER:holdGames(w,c,societyContext(w),release);break;
 case SPEECH_ORDER:giveSpeech(w,c,societyContext(w));break;
 case STORY_ORDER:signStory(w,c,societyContext(w),release);break;
 case 'civic.watch':w.civic.watch.formation=c.formation;break;
 case 'civic.answer':answerHearing(w,c,societyContext(w),release);break;
 case 'promise':
  w.promise={pledge:c.choice,values:null};
  report(w,'politics','Public promise made',pledgeStatus(w,c.choice).name+' · judgment on '+onDay(w,promiseDeadline(w))+'.','significant');
  break;
 case 'errand': {
  const days=errandDays(w,c.command);
  schedule(w,w.day+days,2,'errand',{command:c.command,sent:w.day});
  report(w,'region',ERRAND_TITLES[c.command.type][0],`${ERRAND_TITLES[c.command.type][1]} The business will be done in ${days} days.`);break;
 }
 case 'demolish': case 'relocate': {
  const t=w.map.tiles[c.tile],building=removableWork(w,t);
  if(t.building){
   for(const o of builtTiles(w))if(o.building.type==='annex'&&o.building.of===t.id)o.building=null;
   t.building=null;
  }else t.road=false;
  touchBuilt(w);
  report(w,'construction','Public work removed','Parcel '+(t.id+1)+' cleared. No materials were recovered.');
  refresh(w);
  if(c.type==='relocate')return apply(w,{type:'build',tile:c.to,building});
  break;
 }
 case 'construction.cancel': {
  // Work already done is paid for and lost; the unspent share of coin and materials returns.
  const t=w.map.tiles[c.tile],d=getBuildings(w)[t.building.type],progress=t.building.progress,back=q=>economy.refund(progress,q??0);
  w.treasury+=back(d.cost);w.timber+=back(d.timber);w.stone+=back(d.stone);consumeCommodity(w,'timber',-back(d.timber));consumeCommodity(w,'stone',-back(d.stone));
  for(const [key,q] of Object.entries(d.materials??{})){addStock(w,key,back(q));consumeCommodity(w,key,-back(q));}
  for(const o of builtTiles(w))if(o.building.type==='annex'&&o.building.of===t.id)o.building=null;
  t.building=null;touchBuilt(w);w.queue=w.queue.filter(e=>!(e.type==='construction'&&e.data.tile===t.id)).sort(compareEvents);
  report(w,'construction',d.name+' cancelled',`The unspent share returns: ${back(d.cost)} coins, ${back(d.timber)} timber and ${back(d.stone)} stone.`);refresh(w);break;
 }
 case 'construction.set': {
  const b=w.map.tiles[c.tile].building;b.priority=c.priority;b.crew=c.crew;b.funding='municipal';refresh(w);break;
 }
 case 'build': {
  const d=getBuildings(w)[c.building],t=w.map.tiles[c.tile];
  const own=benefaction(w);
  // A benefactor pays the work from the family purse and buys the materials from the town's yards.
  if(own){const a=w.society.actors.find(a=>a.id===w.society.player);changeGroupWealth(w,a.group,-benefactionCost(d));w.treasury+=benefactionCost(d)-d.cost;a.legitimacy=Math.min(100,a.legitimacy+BENEFACTION_CREDIT);}
  else w.treasury-=d.cost;
  w.timber-=d.timber;w.stone-=d.stone;consumeCommodity(w,'timber',d.timber);consumeCommodity(w,'stone',d.stone);
  for(const [key,q] of Object.entries(d.materials??{})){addStock(w,key,-q);consumeCommodity(w,key,q);}
  t.building={type:c.building,progress:0,level:1,condition:100,work:0,required:d.days*6,started:w.day,private:false};touchBuilt(w);
  if(newContracts(w))Object.assign(t.building,{priority:0,crew:6,funding:own?'benefaction':'municipal'});
  placeAnnexes(w,d,t);
  schedule(w,w.day+1,2,'construction',{tile:t.id});
  report(w,'construction',d.name+' commissioned',own?`Your family pays for it: ${benefactionCost(d)} coins, pecunia sua. The town will remember the name on the inscription.`:'Materials are committed; a six-person crew begins work.');refresh(w);break;
 }
 case 'purchase':w.treasury-=120;w.cohorts[3].wealth+=120;w.map.tiles[c.tile].owner='public';report(w,'administration','Land purchased','A negotiated sale transfers this vacant parcel to the community.');break;
 case 'tax':w.taxRate=c.rate;break;
 case 'ration':w.ration=c.enabled;report(w,'economy',c.enabled?'Public ration opened':'Public ration suspended','Rations transfer real reserve grain to households at the monthly distribution.');break;
 case 'conserve':w.conserve=c.enabled;break;
 case 'release':release(w,c.quantity,'releases');break;
 case 'festival':festival(w);break;
 case 'convoy':
  for(const load of convoyLoads(w,c))depart(w,load.from,load.quantity,'city',null,load);
  break;
 case 'import':depart(w,c.neighbor,c.quantity,'city');break;
 case 'diplomacy':diplomacy(w,c.neighbor,c.action);break;
 case 'levy':levy(w,c.accept);break;
 case 'decide': {
  const d=w.decisions.find(d=>d.id===c.id);resolveDecision(w,d,c.choice);w.decisions=w.decisions.filter(x=>x.id!==d.id);refresh(w);break;
 }
 }
 return {ok:true};
}
/** A messenger arrives. If things have changed since he left (the money spent, the office lost), he comes home with nothing done. */
function errand(w,e) {
 const c=e.data.command,issue=validate(w,c);
 if(issue)report(w,'region','An errand comes to nothing',issue.message,'significant');else if(governed(w))polityPerform(w,c,()=>apply(w,c),()=>validateOrder(w,c),polityBase(w));else apply(w,c);
}
let shares;
function release(w,q,key) {
 w.grain-=q;w.stats.grainLedger[key]+=q;
 const [a,b,c,d]=w.cohorts;
 const ptr=economy.distribute(q,key==='rations',a.count,b.count,c.count,d.count,a.wealth,b.wealth,c.wealth,d.wealth);
 shares??=new Float64Array(economy.memory.buffer,ptr,4);
 for(let i=0;i<4;i++)w.cohorts[i].inventory+=shares[i];
 report(w,'economy','Grain reaches households',q+' units transferred from the public reserve.');
}
function festival(w) {
 w.treasury-=100;w.lastFestival=w.day;w.festivalUntil=w.day+3;release(w,120,'festivals');
 w.factions[0].support=clamp(w.factions[0].support+6,0,100);w.factions[2].support=clamp(w.factions[2].support+10,0,100);
 for(const n of w.neighbors) n.trust=clamp(n.trust+2,0,100);
 schedule(w,w.day+3,7,'festivalEnd');refresh(w);
 report(w,'religion','The civic feast','Work pauses for three days. Shared food and visiting delegations strengthen civic ties; no divine favor is measured.','significant');
}
function construction(w,e,allocation) {
 const t=w.map.tiles[e.data.tile],b=t?.building;
 if(!b||b.progress===100) return;
 const work=newContracts(w)?allocation[e.data.tile]??0:w.festivalUntil>w.day?0:Math.max(1,Math.floor(6*Math.max(0,w.baseLabor-w.activeLevy+(w.society?.dailyLaborDelta??0))/Math.max(1,w.baseLabor)));
 b.work+=work;w.stats.constructionLabor+=work;b.progress=Math.min(100,Math.floor(b.work*100/b.required));
 if(b.progress<100) schedule(w,w.day+1,2,'construction',e.data);
 else {
  touchHousing(w);
  if(['road','bridge'].includes(role(w,b.type))) {t.road=true;t.building=null;touchBuilt(w);}
  if(!b.private)inscribe(w,b.type,role(w,b.type),t.id);
  if(b.private) w.stats.privateBuildings++;else w.stats.publicBuildings++;
  report(w,'construction',getBuildings(w)[b.type].name+' completed',b.private&&b.type!=='housing'&&w.constitution?'The boards are down, and the first customers look in.':'This improvement now serves the community.');refresh(w);
  if(role(w,b.type)==='road') privateInvestment(w);
 }
}
function chooseRoute(w,neighbor,q) {
 if(q<1)return null;
 const plan=regionalPlan(w,neighbor,q);if(!plan)return null;
 const id=Number(plan.edges[0].match(/^r(\d+):/)[1]);return {...w.routes[id],travelDays:plan.days,freight:plan.cost,plan};
}
const tradeCost=(n,r,q)=>economy.grain_price(q,n.price,r.freight??NaN,r.type==='road');
/** What a seller wants for a load. `asked` leaves out whether it is yours to buy: the page asks the town for that. */
export function contractQuote(w,i,quantity,terms,asked=false){
 const n=w.neighbors[i],route=chooseRoute(w,i,quantity),credit=terms==='credit';
 if(!route)return {reason:'No room on the route'};
 if(!complete(w,'market'))return {reason:'A working market is required.'};
 if(!asked&&(!w.authority.trade||!w.authority.spend))return {reason:notYours(w,'market')??'Only an office that may trade and spend for the town can do this.'};
 if(w.journal.some(e=>e.day===w.day&&['civic.bid','civic.contract'].includes(e.command.type)))return {reason:'Next offer tomorrow'};
 if(n.grain<quantity)return {reason:'Insufficient stock'};
 if(credit&&w.civic.roll.notes.some(p=>p.balance))return {reason:'Settle outstanding credit first'};
 if(credit&&n.trust<35)return {reason:'Seller requires cash'};
 // Freight is fixed. A seller with a glut accepts a lower price on a full load.
 const base=Math.ceil(quantity*n.price/100),freight=tradeCost(n,route,quantity)-base;
 const discount=Math.floor(n.trust/20)+(quantity===400?5:0)+(n.grain>quantity*10?4:0);
 const price=Math.ceil(base*(100-discount)/100);
 const now=freight+(credit?Math.ceil(price/3):price);
 const balance=credit?price+Math.ceil(price*.08)-Math.ceil(price/3):0;
 return {now,balance,days:route.travelDays,reason:w.treasury<now?'Short of cash':''};
}
export function brokerQuote(w,neighbor){
 const r=chooseRoute(w,neighbor,200);
 return r?{cost:tradeCost(w.neighbors[neighbor],r,200),days:r.travelDays}:null;
}
function visitorTrade(w,neighbor,q,buyer) {
 const estate=w.estates.find(e=>w.society.tenures.find(t=>t.estate===e.id).owner===buyer.id);
 const r=chooseRoute(w,neighbor,q);
 if(!estate||!r)return null;
 const cost=tradeCost(w.neighbors[neighbor],r,q);if(buyer.wealth<cost)return null;
 depart(w,neighbor,q,'market',estate);return {quantity:q,cost};
}
// Validate the entire manifest before touching stocks or booking a carrier.
// Only the distinct first edges are reserved. Onward capacity is contested.
function convoyLoads(w,c) {
 return graphPass(w,()=>w.routes.filter(r=>c['r'+r.id]).map(r=>{
  const quantity=c['r'+r.id],plan=charterPlan(w,r.id,quantity);
  return {...r,quantity,plan,travelDays:plan?.days,freight:plan?.cost};
 }));
}
function depart(w,neighbor,q,to,recipientEstate=null,carrier=null,discount=0,agreed=null) {
 const n=w.neighbors[neighbor],r=carrier??chooseRoute(w,neighbor,q),cost=agreed??Math.ceil(tradeCost(n,r,q)*(100-discount)/100);
 const estate=to==='market'?(recipientEstate??w.estates.find(e=>e.owner===3&&w.society.groups.find(g=>g.id===w.society.tenures.find(t=>t.estate===e.id).owner).wealth>cost+1000)):null;
 if(to==='market'&&!estate)return false;
 if(to==='city') w.treasury-=cost;else changeGroupWealth(w,w.society.tenures.find(t=>t.estate===estate.id).owner,-cost);
 n.wealth+=cost;n.grain-=q;w.stats.tradePaid+=cost;
 const s={id:w.nextShipment++,from:neighbor,to,quantity:q,arrival:w.day+r.travelDays,depart:w.day,route:r.id,status:'transit',commodity:'grain'};
 if(estate)s.estate=estate.id;
 w.shipments.push(s);launchLegacy(w,s,r.plan);
 // The original import command retains its checkpoint for old replay hashes.
 if(carrier)s.arrival=legacyNextDay(w,s);
 schedule(w,s.arrival,3,'arrival',{id:s.id});
 report(w,'region','Grain contracted',q+' grain leaves '+n.name+' by '+r.type+'; arrival in '+r.travelDays+' days.');
}
function arrival(w,e) {
 const s=w.shipments.find(s=>s.id===e.data.id);if(!s||s.status!=='transit') return;
 const firstCheck=w.logistics.legacy[s.id]?.path.length>1&&w.logistics.legacy[s.id]?.due===w.day;
 if(!stepLegacy(w,s)){
  if(firstCheck&&w.logistics.legacy[s.id].status==='held')
   report(w,'region','Grain held at the transfer',s.quantity+' grain from '+w.neighbors[s.from].name+' awaits passage. The carrier will try again tomorrow.','significant');
  s.arrival=legacyNextDay(w,s);schedule(w,s.arrival,3,'arrival',{id:s.id});return;
 }
 // Departed goods are already in the convoy. Closure prevents new departures; storms may delay existing cargo.
 if(!w.logistics.legacy[String(s.id)]&&waterState(w)==='storm'&&w.routes[s.route].type==='river'&&!s.delayed) {
  s.delayed=true;s.arrival=w.day+5;schedule(w,s.arrival,3,'arrival',{id:s.id});report(w,'region','River convoy delayed','Storm conditions force a convoy to shelter for five days.');return;
 }
 s.status='arrived';w.stats.imported+=s.quantity;
 if(s.to==='city') {w.grain+=s.quantity;w.stats.grainLedger.imports+=s.quantity;}
 else w.estates[s.estate??0].grain+=s.quantity;
 report(w,'region','Convoy safely arrived',s.quantity+' grain delivered to '+(s.to==='city'?'the public granary.':'private market stores.'));
}
function weather(w) {
 const year=Math.floor(w.day/360),anomaly=roll(w,'climate',year,61)-30;
 w.climateMemory=economy.climate_memory(w.climateMemory,anomaly);
 const result=economy.season_weather(w.climateMemory,climateBias(w),settlementLevel(w)>=6,roll(w,'storm',year,11)===0);
 w.harvestForecast=result&255;
 w.weather=['fair','dry','rain','storm'][result>>8];
 report(w,'agriculture',w.weather==='dry'?'A dry growing season':'The growing season', 'Farmers estimate a '+w.harvestForecast+'% harvest. This is a regional outlook and may change.',w.weather==='dry'?'significant':'info');
 schedule(w,(year+1)*360+1,1,'weather');
}
function harvest(w,regionalEconomy=true) {
 const {total,tax,labor}=harvestCrops(w);
 w.stats.harvestHistory.push({day:w.day,quantity:total,forecast:w.harvestForecast,labor});if(w.stats.harvestHistory.length>120) w.stats.harvestHistory.shift();
 for(const n of regionalEconomy?w.neighbors:[]) {
  const q=economy.harvest(n.population,w.harvestForecast);n.grain+=q;w.stats.regionalProduced+=q;n.price=economy.neighbor_price(n.grain);
 }
 const larder=larderNote(w);
 report(w,'agriculture','Harvest gathered',total+' grain from twenty estates; '+tax+' paid into the civic reserve. Labor available: '+labor+'%.'+larder.text,larder.short?'urgent':total<15000?'significant':'info');
 schedule(w,w.day+360,2,'harvest');
}
const privateStock=w=>w.estates.reduce((a,e)=>a+e.grain,0);
function buyFood(w,c,q,settlements) {
 if(!q)return 0;
 // A common market draws proportionally from actual offered stocks (under contracts farmers keep back their seed); estate ID
 // order must not turn one family's harvest into an arbitrary monthly windfall.
 const keep=newContracts(w),quantities=allocate(q,w.estates.map(e=>keep?Math.max(0,e.grain-e.seed):e.grain)),sales=[];
 for(const [i,e] of w.estates.entries()){const n=quantities[i];e.grain-=n;if(n)sales.push({owner:w.society.tenures.find(t=>t.estate===e.id).owner,n});}
 const bought=q,cost=Math.ceil(bought*w.price/100);c.wealth-=cost;
 if(cost){const shares=allocate(cost,sales.map(s=>s.n));for(const [i,s] of sales.entries())settlements.push({owner:s.owner,cost:shares[i]});}
 return bought;
}
function households(w) {
 const markets=complete(w,'market'),settlements=[];
 // Owned farms buy monthly craft/repair services from existing private cash.
 // This is not a tax or another minted wage: cash stays with its real recipient.
 reconcileSociety(w);const artisan=w.society.groups.find(g=>g.cohort===2);
 for(const e of w.estates){const owner=w.society.groups.find(g=>g.id===w.society.tenures.find(t=>t.estate===e.id).owner),paid=owner===artisan?0:Math.min(owner.wealth,e.labor*2);if(paid){changeGroupWealth(w,owner.id,-paid);changeGroupWealth(w,artisan.id,paid);w.society.ledger.fees+=paid;}}
 if(newContracts(w)){householdFoodMarket(w,{markets,well:complete(w,'well'),report:(...a)=>report(w,...a),context:societyContext(w)});return;}
 if(w.ration&&w.grain>0) release(w,Math.min(w.grain,w.population*2),'rations');
 // Prior purchasing power gives wealthy households first access to scarce market stock.
 for(const c of [...w.cohorts].reverse()) {
  // Farm cash now comes from actual title-owned sales, not a second imputed
  // agricultural income. Laborers retain their non-farm employment earnings.
  const need=c.count*3,wage=c.id===0?Math.floor(c.count*(markets?204:180)/100):c.id===1?c.count:c.id===2?c.count*5:c.count*15;
  c.wealth+=Math.floor(wage*Math.max(50,100-Math.floor(w.activeLevy*100/Math.max(1,w.baseLabor)))/100);
  const due=Math.floor(c.count*w.taxRate/20),tax=Math.min(c.wealth,due);c.wealth-=tax;w.treasury+=tax;w.stats.taxCollected+=tax;
  let fed=Math.min(need,c.inventory);c.inventory-=fed;
  const missing=need-fed,afford=Math.floor(c.wealth*100/w.price);
  let purchase=Math.min(missing,afford,privateStock(w));
  if(purchase<missing&&privateStock(w)>purchase) {
   const borrowed=Math.min(Math.ceil((missing-purchase)*w.price/100),Math.max(0,c.count*8-c.debt));
   c.debt+=borrowed;c.wealth+=borrowed;
   purchase=Math.min(missing,Math.floor(c.wealth*100/w.price),privateStock(w));
  }
  fed+=buyFood(w,c,purchase,settlements);w.stats.consumed+=fed;
  const access=need?Math.floor(fed*100/need):100;
  c.food=Math.floor((c.food+access*2)/3);
  if(c.debt&&c.wealth>c.count*5) {const pay=Math.min(c.debt,Math.floor(c.wealth/10));c.wealth-=pay;c.debt-=pay;w.cohorts[3].wealth+=pay;}
  // Prototype arrears ceiling: interest stops at four times the ordinary credit line.
  // Migration does not forgive existing principal, but cannot restart runaway compounding.
  if(c.debt) c.debt+=Math.min(Math.floor(c.debt/100),Math.max(0,c.count*32-c.debt));
  c.health=clamp(c.health+(c.food>=85?1:-3)+(governed(w)?Math.floor(watered(w)/50)-1:complete(w,'well')?1:-2),10,100);
  if(c.food<35&&c.count>5) {const leaving=Math.max(1,Math.floor(c.count/100));c.count-=leaving;report(w,'population','Households leave','Persistent hunger drives '+leaving+' residents away.','urgent');}
 }
 // Settle the market together: one buyer's place in the loop must not let its
 // seller reuse this month's receipts before another household can bid.
 const payments=new Map();for(const s of settlements)payments.set(s.owner,(payments.get(s.owner)??0)+s.cost);
 for(const [owner,cost] of payments)changeGroupWealth(w,owner,cost);
 w.health=Math.floor(w.cohorts.reduce((a,c)=>a+c.health*c.count,0)/Math.max(1,w.population));
}
// Owners build when the town is crowded. Where its content says that lots were allotted (`settling`, in days), a family
// with the means also builds on its own lot once in that period, however much room the older houses have.
const settlingDue=w=>{const days=w.content.scenarios[w.options.scenario].initial.settling;return days>0&&w.day%days===0;};
function privateInvestment(w) {
 w.privateReviews++;
 const crowded=w.population*100>=w.housing*85;
 const settling=!!w.constitution?.arrivals.town||crowded&&lotsOpen(w);
 if(!crowded&&!settlingDue(w)&&!settling||w.labor<24||w.cohorts[3].wealth<400) return;
 if(builtTiles(w).filter(t=>t.building.private&&t.building.progress<100).length>=(w.constitution?.arrivals.town?4:1)) return;
 const starts=builtTiles(w).filter(t=>role(w,t.building.type)==='forum'&&t.building.progress===100&&t.building.condition>=25).flatMap(t=>[t.id,...adjacent(w,t).map(n=>n.id)]);
 const reached=connectedRoads(w.map,starts);
 const lot=t=>t.terrain==='grass'&&!t.building&&!t.road,ready=w.map.tiles.find(t=>t.owner==='private'&&lot(t)&&hasRoadAccess(w.map,t.id,reached));
 // Settlers with a house plot do not wait for a street or a contractor: they put up a first house of their own timber on the next lot marked out.
 if(settling&&(!ready||w.timber<getBuildings(w).housing.timber||w.stone<getBuildings(w).housing.stone)){settlerHouse(w,ready??allotted(w,starts,lot),crowded);return;}
 const t=ready,d=getBuildings(w).housing;if(!t||!int(d.days,1,1000)||!w.peers&&(!w.authority.spend||!w.authority.trade)||w.cohorts[3].wealth<d.cost||w.timber<d.timber||w.stone<d.stone||Object.entries(d.materials??{}).some(([k,q])=>stock(w,k)<q+(k==='timber'?d.timber:k==='stone'?d.stone:0))||d.terrain&&d.terrain!==t.terrain||d.adjacentTerrain&&!adjacent(w,t).some(n=>n.terrain===d.adjacentTerrain)) return;
 w.timber-=d.timber;w.stone-=d.stone;consumeCommodity(w,'timber',d.timber);consumeCommodity(w,'stone',d.stone);w.cohorts[3].wealth-=d.cost;w.treasury+=d.cost;w.stats.privateMaterialSales+=d.cost;
 for(const [k,q] of Object.entries(d.materials??{})){addStock(w,k,-q);consumeCommodity(w,k,q);}
 raisePrivate(w,t,'housing');
 report(w,'population','A private courtyard takes shape',crowded?'Crowding and road access draw private investment. Municipal timber and stone must be bought.':'A family builds on the lot allotted to it, now that a street reaches it. It buys timber and stone from the town.');
}
/** Under a constitution townspeople keep taverns, bakeries and schoolrooms of their own. */
const keptPrivately=(w,b)=>!!w.constitution&&!!b.private&&Object.hasOwn(SHOPS,b.type);
/** Somebody builds for himself: the parcel is his, and the builders begin tomorrow. */
function raisePrivate(w,t,type) {
 t.owner='private';t.building={type,progress:0,level:1,condition:100,work:0,required:getBuildings(w)[type].days*6,started:w.day,private:true};touchBuilt(w);
 schedule(w,w.day+1,2,'construction',{tile:t.id});refresh(w);
}
/** The lot nearest the forum that nobody uses: town land given to a settler, a parcel at a time. */
function allotted(w,starts,lot){
 const f=w.map.tiles[starts[0]];if(!f)return null;
 const free=t=>lot(t)&&t.ground!=='marsh'&&t.estateId===undefined&&(t.owner==='private'||t.owner==='public'),span=t=>(t.x-f.x)**2+(t.y-f.y)**2;
 // A house stands back from the forum, and beside a street or another house.
 return w.map.tiles.reduce((best,t)=>free(t)&&span(t)>16&&span(t)<900&&(!best||span(t)<span(best))&&adjacent(w,t).some(n=>n.road||n.building?.type==='housing')?t:best,null);
}
function settlerHouse(w,t,crowded){
 if(!t)return;
 raisePrivate(w,t,'housing');
 report(w,'population','A settler builds',crowded?'The lodgings are full. A family puts up walls of clay and timber on the lot that was drawn for it.':'A family puts up a first house on the lot that was drawn for it, with timber it has cut itself.');
}
function resources(w) {monthlyLogistics(w,societyContext(w));}
function maintenance(w) {
 touchHousing(w);
 const upkeep=monthlyUpkeep(w);
 const paid=w.treasury>=upkeep;
 if(paid) {w.treasury-=upkeep;w.stats.maintenancePaid+=upkeep;}
 for(const t of builtTiles(w)) if(t.building.progress===100) {
  const b=t.building;b.condition=economy.condition(b.condition,t.owner==='private',paid,false);
 }
 for(const r of w.routes) r.condition=economy.condition(r.condition,false,paid,true);
 if(!paid&&w.day%90===0) report(w,'construction','Maintenance deferred','Without coin for repairs public structures and trade roads are deteriorating.','significant');
}
/** Under a constitution a raid is always put to those who must decide, however much else is waiting. */
const raidIn=(w,kind)=>!!w.constitution&&kind==='threat';
export function addDecision(w,kind,title,text,choices,days=90) {
 if(w.decisions.some(d=>d.kind===kind)||(kind!=='levy'&&w.decisions.length>=4&&!raidIn(w,kind))||(w.petitionHistory[kind]??-1000)>w.day-(w.constitution?between(kind):180)&&!raidIn(w,kind)) return;
 if(w.constitution){[title,text,choices]=asked(w,kind,title,text,choices);[title,text]=[title,text].map(agree);}
 const d={id:'petition-'+w.nextDecision++,kind,title,text,choices,expires:w.day+days};w.decisions.push(d);w.petitionHistory[kind]=w.day;
 schedule(w,d.expires,6,'decisionExpire',{id:d.id});
 report(w,'politics',title,text,'significant');
}
const choice=(id,label,description)=>({id,label,description});
function expireDecision(w,id) {
 const d=w.decisions.find(d=>d.id===id);if(!d||d.expires>w.day) return;
 remember(w,d,null);
 if(d.kind==='levy'&&w.levyDue>0) levy(w,false);
 else {
  let message=d.title+' has expired; the petitioners remember.';
  if(w.options.fiscalRevision){
   const [index,loss,cost,reason]=expiryTerms(d.kind);
   const faction=w.factions[index], drop=Math.min(loss,faction.support);
   const paid=Math.min(cost,w.treasury);
   faction.support-=drop;
   w.treasury-=paid;
   w.stats.emergencyPaid+=paid;
   message=d.title+'. '+faction.name+' lost '+drop+' support.';
   if(cost)message+=' The treasury paid '+paid+' of '+cost+' coins for '+reason+'.';
  } else w.factions[0].support=clamp(w.factions[0].support-2,0,100);
  report(w,'politics','A petition goes unanswered',message);
  if(w.settlement?.world)expireWorldDecision(w,d,{report:(...a)=>report(w,...a)});
 }
 w.decisions=w.decisions.filter(x=>x.id!==d.id);
}
function petitions(w) {
 const district=districtSize(w), year=Math.floor((w.day-1)/360);
 // Alternate spring and harvest feasts. A short reserve takes precedence.
 const season=year%2===0?90:240;
 const feastDue=!district||((w.day-1)%360+1===season&&w.grain>=w.population*3);
 // One fully cut stand matters even in a district with many distant woods.
 const pressure=district?w.logistics?.deposits.some(d=>d.commodity==='timber'&&d.capacity>0&&d.remaining*4<d.capacity):w.deposits.timber<1000;
 for(const d of [...w.decisions]) if(d.expires<=w.day) expireDecision(w,d.id);
 if(w.cohorts[0].debt>150) addDecision(w,'debt','A plea from indebted households','Laboring families report rising debts. Their grain needs and ability to pay are not the same.',[
  choice('relief','Fund debt relief · 180 coins','Pay creditors, reduce poor households’ debt by up to 180 and restore common support; landed patrons resent intervention.'),
  choice('defer','Leave contracts untouched','No public cost; common households lose support and debts continue.')]);
 // Under a constitution the farmers speak of a dry spring, and come before the harvest.
 const dry=settlementLevel(w)>=6?w.weather==='dry':w.harvestForecast<85,spring=w.day%360>=30&&w.day%360<120;
 if((!district||!w.ration)&&dry&&(spring||!w.constitution)) addDecision(w,'harvest','Farmers ask for a reserve policy','The dry outlook threatens both local farms and neighboring reserves.',[
  choice('ration','Open the civic ration','Monthly grain distributions use the actual public reserve.'),choice('watch','Watch the stores','Keep the reserve intact; households must continue to purchase their own grain.')]);
 if(feastDue&&w.day-w.lastFestival>=180&&complete(w,'temple')) addDecision(w,'festival',
  district?(year%2?'The last sheaf':'A feast before reaping'):'A feast for the community',
  district?(year%2?'With the sheaves in, the reapers ask to share a table with the families who hired them.':'The priests ask for bread and three days of games. Can the stores spare it before harvest?'):'The priesthood asks for a civic gathering with shared food and visiting neighbors.',[
  choice('fund','Fund the feast · 100 coins, 120 grain','Three days away from work, food distributed and improved regional ties.'),choice('postpone','Postpone this season','Preserve resources; the priesthood loses some confidence.')]);
 if((w.pasture<60||pressure)&&(!district||!w.conserve)) addDecision(w,'woodland','Commons under pressure','Woodcutters and herders are drawing down the same landscape.',[
  choice('protect','Protect woodland and grazing','Slower timber extraction, faster woodland and pasture recovery.'),choice('work','Keep existing access','Protect current output, but do not arrest ecological depletion.')]);
 if(w.population>w.housing*95/100) addDecision(w,'crowding','Room for new households','Households are crowded. Private builders need serviced land, materials and capital.',[
  choice('credit','Offer a building credit · 120 coins','A public grant to prospective private builders; road access remains necessary.'),choice('wait','Let owners invest','No public expenditure; building remains autonomous.')]);
}
function decisionIssue(w,d,c) {
 if(d.kind==='harvest'&&c==='ration') return validateOrder(w,{type:'ration',enabled:true});
 if(d.kind==='woodland'&&c==='protect') return validateOrder(w,{type:'conserve',enabled:true});
 if(d.kind==='levy') return !w.authority.levy?fail('AUTHORITY','Your office does not decide who goes to the army.'):levyIssue(w,c==='accept');
 if(Object.hasOwn(STORY_PETITIONS,d.kind)) return storyDecisionIssue(w,d,c);
 if(Object.hasOwn(WORLD_PETITION_CHOICES,d.kind)) return worldDecisionIssue(w,d,c);
 if(Object.hasOwn(REALM_PETITION_CHOICES,d.kind)) return realmDecisionIssue(w,d,c);
 if(Object.hasOwn(PEER_CHOICES,d.kind)) return peerDecisionIssue(w,d,c);
 if(['relief','fund','credit'].includes(c)&&!w.authority.spend) return fail('AUTHORITY','Your office cannot spend the town’s money.');
 if(d.kind==='debt'&&c==='relief'&&w.treasury<180) return fail('FUNDS','Debt relief requires 180 coins.');
 if(d.kind==='crowding'&&c==='credit'&&w.treasury<120) return fail('FUNDS','A building credit requires 120 coins.');
 if(d.kind==='festival'&&c==='fund') return validateOrder(w,{type:'festival'});
 if(Object.hasOwn(LIVING_PETITIONS,d.kind)) return livingDecisionIssue(w,d,c);
 return null;
}
function resolveDecision(w,d,c) {
 remember(w,d,c);
 switch(d.kind) {
 case 'levy':levy(w,c==='accept');break;
 case 'debt':if(c==='relief') {const p=Math.min(180,w.cohorts[0].debt);w.treasury-=180;w.cohorts[0].debt-=p;w.cohorts[3].wealth+=p;w.cohorts[0].wealth+=180-p;w.factions[0].support=clamp(w.factions[0].support+8,0,100);w.factions[1].support=clamp(w.factions[1].support-4,0,100);}else w.factions[0].support=clamp(w.factions[0].support-5,0,100);break;
 case 'festival':if(c==='fund') festival(w);else w.factions[2].support=clamp(w.factions[2].support-5,0,100);break;
 case 'harvest':if(c==='ration'){if(governed(w))release(w,Math.min(w.grain,w.population),'rations');else w.ration=true;}break;
 case 'woodland':if(c==='protect') w.conserve=true;break;
 case 'requisition':case 'tributum':case 'colonists':case 'frumentum':resolveLivingDecision(w,d,c,{refresh:()=>refresh(w)});break;
 case 'crowding':if(c==='credit') {w.treasury-=120;w.cohorts[3].wealth+=120;privateInvestment(w);}break;
 default:(Object.hasOwn(PEER_CHOICES,d.kind)?resolvePeerDecision:Object.hasOwn(REALM_PETITION_CHOICES,d.kind)?resolveRealmDecision:Object.hasOwn(WORLD_PETITION_CHOICES,d.kind)?resolveWorldDecision:resolveStoryDecision)(w,d,c,{report:(...a)=>report(w,...a),refresh:()=>refresh(w)});
 }
 report(w,'politics','The council answers',d.title+': '+d.choices.find(x=>x.id===c).label+'.');
}
function diplomacy(w,id,action) {
 const n=w.neighbors[id];
 if(action==='aid'&&newContracts(w)){
  dispatchRegionalAid(w,id);
  report(w,'region','Aid dispatched to '+n.name,'Two hundred grain leaves the civic reserve as paid regional cargo. The recipient receives grain and diplomatic credit only on actual arrival.');
  return;
 }
 if(action==='gift') {w.treasury-=100;n.wealth+=100;n.trust=clamp(n.trust+10,0,100);}
 if(action==='aid') {w.grain-=200;w.stats.grainLedger.aid+=200;n.grain+=200;n.trust=clamp(n.trust+15,0,100);}
 if(action==='road') {
  w.treasury-=120;w.timber-=8;w.stone-=12;consumeCommodity(w,'timber',8);consumeCommodity(w,'stone',12);
  const r=w.routes[id];r.capacity+=250;r.travelDays=Math.max(2,r.travelDays-1);r.condition=100;n.trust=clamp(n.trust+5,0,100);
 }
 n.memories.push({day:w.day,action});if(n.memories.length>20) n.memories.shift();
 report(w,'region','An agreement with '+n.name,action==='road'?'Joint repair increases road capacity and shortens freight journeys.':action==='aid'?'Two hundred grain leaves the civic reserve to assist a real neighboring community.':'A delegation brings a gift and improves trust.');
}
function levyIssue(w,accept) {
 const governanceIssue=governanceLevyIssue(w,accept);if(governanceIssue)return governanceIssue;
 if(accept&&w.grain<200) return fail('GRAIN','The men need 200 grain for the march.');
 if(!accept&&w.treasury<200) return fail('FUNDS','Rome takes 200 coins from a town that sends nobody.');
 return null;
}
function levy(w,accept) {
 if(accept&&republicanGovernance(w))departDilectus(w,societyContext(w));
 else if(accept) {
  const works=worksCount(w,k=>role(w,k));
  w.activeLevy=economy.levy_strength(w.baseLabor,w.logistics?.strategic.militaryDemandBp??10000,!!works.barracks,works.barracks?levyShareBp(works):0);w.stats.levied+=w.activeLevy;w.grain-=200;w.stats.grainLedger.aid+=200;w.stats.grainExported+=200;
  schedule(w,w.day+180,0,'returnLevy');report(w,'politics','Men called away',w.activeLevy+' workers leave for 180 days with 200 grain. Harvest and construction must share the remaining labor.','urgent');
 } else {
  const contribution=Math.min(w.treasury,200);w.treasury-=contribution;w.factions[1].support=clamp(w.factions[1].support-12,0,100);
  w.routes[0].closedUntil=Math.max(w.routes[0].closedUntil,w.day+120);
  for(const n of w.neighbors) n.trust=clamp(n.trust-5,0,100);
  report(w,'politics','A costly exemption','The town pays a contribution and loses standing; road access remains restricted.','significant');
 }
 w.levyDue=0;w.decisions=w.decisions.filter(d=>d.kind!=='levy');refresh(w);
}
function boundary(w) {
 // The colonies on the coast were free of the legions (Livy 27.38): no roll is called at Ostia as a matter of course.
 const exempt=w.options.constitutionRevision&&w.geography?.placeId==='ostia';
 const id=roll(w,'boundary-route',w.day,4),r=w.routes[id];r.closedUntil=w.day+90;w.disruptionUntil=w.day+90;
 if(exempt||newContracts(w)&&!getContent(w).offices[getContent(w).scenarios[w.options.scenario].office].capabilities.includes('levy')){
  report(w,'region','Regional transport disruption','The '+w.neighbors[id].name+' road is restricted for ninety days. '+(exempt?'Ostia sends no men: its charter keeps them at home (Livy 27.38). This recurring transport pressure is a gameplay assumption.':'The local grain delegation cannot recruit troops or negotiate a colonial exemption. This recurring transport pressure is a gameplay assumption.'),'significant');
 }else{
  w.levyDue=w.day+45;
  const recorded=datedLatinObligation(w)&&w.day===90;
  const title=recorded?'Fregellae’s recorded pledge, 209 BCE':w.constitution?'Rome calls for men':'A recruitment demand from Rome';
  const text=recorded?'Livy 27.9–10 places Fregellae among the eighteen Latin colonies continuing support; Marcus Sextilius speaks for them. This campaign lets the community administer that obligation. The request’s 90th game day, 200-grain contribution and 180-day service are authored; choosing exemption creates a local departure from the recorded pledge.':w.constitution?'The consuls have written how many men they want. They take 200 measures for the march and are away for half a year. Until the number is made up the '+w.neighbors[id].name+' road is kept for the army.':'Regional military preparations restrict the '+w.neighbors[id].name+' road. The town must supply men and grain or negotiate an expensive exemption.';
  addDecision(w,'levy',title,text,[
   choice('accept','Supply the dilectus · 200 grain',republicanGovernance(w)?'Dispatch a registered eligible contingent; its local labor returns after 180 game days.':'Lose one fifth of the available labor force for 180 days.'),choice('refuse','Negotiate exemption · 200 coins','Avoid labor loss; council confidence and regional trust suffer.')],45);
 }
 schedule(w,w.day+(w.historyMode==='chronology'?720:660+roll(w,'boundary-interval',w.day,121)),0,'boundary');
}
function hazard(w) {
 const water=complete(w,'well'),care=complete(w,'clinic'),watch=complete(w,'firewatch');
 if(economy.hazard(w.weather==='dry',!!water,w.population>w.housing,roll(w,'hazard',w.day,100))) {
  const damage=economy.damage(!!water,!!watch,!!care);
  w.stats.hazards++;
  if(roofState(w)==='rain'||roofState(w)==='storm') {
   const lost=Math.min(w.grain,Math.floor(w.grain/30));w.grain-=lost;w.stats.losses+=lost;w.stats.grainLedger.losses+=lost;
   for(const r of w.routes) if(r.type==='river') r.closedUntil=w.day+15;
   report(w,'environment','Flooded stores and swollen water',lost+' public grain spoiled. River departures pause for fifteen days.','significant');
  } else if(roll(w,'hazard-kind',w.day,2)===0) {
   const homes=builtTiles(w).filter(t=>t.building.type==='housing');
   if(hasSpatialFire(w)){if(homes.length)ignite(w,homes[roll(w,'fire-home',w.day,homes.length)].id,fireCtx(w));schedule(w,w.day+90,5,'hazard');return;}
   if(homes.length) {touchHousing(w);const t=homes[roll(w,'fire-home',w.day,homes.length)];t.building.condition=Math.max(0,t.building.condition-(damage&255));}
   const lost=Math.min(w.grain,damage>>16);w.grain-=lost;w.stats.losses+=lost;w.stats.grainLedger.losses+=lost;
   report(w,'environment','Fire in a courtyard',water?'A nearby well limits the damage, but repairs will be needed.':'Dry timber and distant water allow flames to damage a home.','significant');
  } else {
   for(const c of w.cohorts) c.health=Math.max(10,c.health-((damage>>8)&255));
   report(w,'population','Fever among households',care?'Charitable care limits illness.':'Food stress, crowding and water access shape recovery; a care house could limit harm.','significant');
  }
 }
 schedule(w,w.day+90,5,'hazard');
}
function month(w,regionalEconomy=true) {
 const old=w.price;w.price=economy.market_price(w.population,privateStock(w),old);
 if(w.price>180&&old<=180) report(w,'economy','Grain is becoming dear','Stocks and purchasing power are driving prices upward.','significant');
 households(w);
 for(const n of regionalEconomy?w.neighbors:[]) {const meals=economy.meals(n.population,n.grain);n.grain-=meals;w.stats.regionalConsumed+=meals;n.price=economy.neighbor_price(n.grain);}
 // Private merchants use their own capital and the same finite stock and routes.
 if(privateStock(w)<w.population*12) for(const n of w.neighbors) {
  const q=Math.min(350,n.grain),r=chooseRoute(w,n.id,q);
  if(q>0&&r&&w.cohorts[3].wealth>tradeCost(n,r,q)+1000) {depart(w,n.id,q,'market');break;}
 }
 const crowded=Math.max(0,w.grain-(townSupply(w)?.room??Infinity)),loss=economy.spoilage(w.grain,!!complete(w,'granary'),crowded);
 if(crowded>=10&&w.day%90===0)report(w,'economy','Grain spoils outside the granary',Math.floor(crowded/10)+' units a month rot under awnings. A granary keeps 6,500 dry.','significant');
w.grain-=loss;w.stats.losses+=loss;w.stats.grainLedger.losses+=loss;
 w.stats.priceHistory.push({day:w.day,price:w.price});w.stats.populationHistory.push({day:w.day,count:w.population});
 if(w.stats.priceHistory.length>240) w.stats.priceHistory.shift();if(w.stats.populationHistory.length>240) w.stats.populationHistory.shift();
 resources(w);maintenance(w);{const works=worksCount(w,k=>role(w,k));if(works.shipyard||works.fishery){const timber=w.timber;monthlyWorks(w,works);consumeCommodity(w,'timber',timber-w.timber);}}if(w.settlement)monthlySettlement(w,{report:(...a)=>report(w,...a),refresh:()=>refresh(w),addDecision:(...a)=>addDecision(w,...a)});refresh(w);privateInvestment(w);petitions(w);
 if(w.living)monthlyLiving(w,{report:(...a)=>report(w,...a),refresh:()=>refresh(w),addDecision:(...a)=>addDecision(w,...a),choice});
 else if(w.day%90===0&&w.cohorts[0].food>=85&&w.population+3<w.housing&&w.health>=70) {w.cohorts[0].count+=2;w.cohorts[2].count++;report(w,'population','New households arrive','Three residents join a community with room, food and work.');}
 refresh(w);schedule(w,w.day+30,4,'month');
}
const inspectionDays=new WeakMap();
export function inspectionPending(w){return inspectionDays.has(w);}
export function inspectQueue(w){return structuredClone(w.queue).sort(compareEvents);}
function dispatchEvent(w,e,allocation,options){
  if(e.type==='construction') construction(w,e,allocation);
  else if(e.type==='furrow')workTick(w,e.data,schedule,report);
  else if(e.type==='signal')report(w,'region','Signal watch ends','The lookouts leave parcel '+(e.data.tile+1)+'. Check the relay to the forum.');
  else if(e.type==='water')report(w,'population','Water round ends','Carriers at parcel '+(e.data.tile+1)+' are free for hire again.');
  else if(e.type==='fair')deliver(w,e,report);
  else if(e.type==='quarter') report(w,'environment',duties[e.data.duty].name+' ends','The crew at parcel '+(e.data.tile+1)+' is free for another assignment.');
  else if(e.type==='retainer') report(w,'region','Carrier released',w.neighbors[w.routes[e.data.route].from].name+' · standard freight rates resume.');
  else if(e.type==='field') finishFieldWork(w,e.data,report);
  else if(e.type==='festivalEnd') refresh(w);
  else if(e.type==='weather') weather(w);
  else if(e.type==='harvest') harvest(w,options.regionalEconomy!==false);
  else if(e.type==='month') month(w,options.regionalEconomy!==false);
  else if(e.type==='arrival') arrival(w,e);
  else if(e.type==='errand') errand(w,e);
  else if(e.type==='hazard') hazard(w);
  else if(e.type==='decisionExpire') expireDecision(w,e.data.id);
  else if(e.type==='boundary') boundary(w);
  else if(e.type==='returnLevy') {if(republicanGovernance(w))returnDilectus(w,societyContext(w));else {w.activeLevy=0;refresh(w);report(w,'politics','The men return','Returning workers restore the town’s labor supply.');}}
}
function openDay(w,options){
 const day=++w.day;
 const reserved=newContracts(w)?refresh(w):null;
 if(reserved)constructionReservations.set(w,reserved.remaining);
 advanceAgriculturalWork(w,reserved?.remaining);
 const c={day,options,allocation:reserved?.allocations,cropsRun:!w.logistics.crops.some(a=>harvestDayOf(w,w.content.crops[a.crop],a.crop)===(day-1)%360+1)};
 inspectionDays.set(w,c);return c;
}
function runCrops(w,c){if(!c.cropsRun){harvestCrops(w);c.cropsRun=true;}}
const fireCtx=w=>({report:(...a)=>report(w,...a)});
// Nundinae: every eighth day country people crowd the market (Macrobius, Sat. 1.16.34);
// stall-holders, the town's artisans and traders, pay the town a fee for each working market (at most two).
// Friendly peoples from across the border come with them (border-trade.js).
export {NUNDINAE};
function nundinae(w){
 const markets=complete(w,'market');if(!markets)return;
 borderMarket(w,(...a)=>report(w,...a));
 reconcileSociety(w);const g=w.society.groups.find(x=>x.cohort===2);if(!g)return;
 const fee=economy.market_fee(g.wealth,markets,g.count);if(!fee)return;
 changeGroupWealth(w,g.id,-fee);w.treasury+=fee;w.settlement.fees+=fee;
}
// Older worlds count days in their reports; a town under a constitution writes the date.
const onDay=(w,day)=>w.constitution?dayText(w,day):'day '+day;
// Freeze the readings before any change in support can affect a target.
function judgePromise(w){
 const status=pledgeStatus(w,w.promise.pledge);
 w.promise.values=status.targets.map(t=>t.value);
 const delta=status.kept?promiseReward:-promisePenalty;
 const changes=w.factions.map(f=>{
  const before=f.support;
  f.support=clamp(before+delta,0,100);
  return f.name+' '+(f.support>before?'+':'')+(f.support-before);
 });
 if(w.constitution)changes.push(wordKept(w,status.kept));
 report(w,'politics','Public promise '+(status.kept?'kept':'broken'),status.name+' · '+changes.join(', ')+'.','significant');
}
function beforeCivic(w,c,rules){
 runCrops(w,c);w.day=c.day;advanceLogistics(w,societyContext(w));
 if(appointed(w))w.civic.marks+=appraisalScore(w,rules);
 dailySociety(w);advanceGovernance(w,societyContext(w));advanceEconomy(w);
 if(w.settlement?.realm)dailyRealm(w,{report:(...a)=>report(w,...a),refresh:()=>refresh(w)});
 if(w.settlement?.world?.threats.length){dailyWorld(w,{report:(...a)=>report(w,...a),refresh:()=>refresh(w)});refresh(w);}
 if(w.settlement&&w.day%NUNDINAE===0)nundinae(w);
 if(w.fires){dailyFire(w,k=>role(w,k),fireCtx(w));refresh(w);}
 if(w.promise&&!w.promise.values&&w.day===promiseDeadline(w))judgePromise(w);
}
function afterCivic(w){
 if(w.civic)syncHomes(w);
 if(w.peers){peersDay(w,{...societyContext(w),addDecision:(...a)=>addDecision(w,...a)});refresh(w);}
 constructionReservations.delete(w);inspectionDays.delete(w);
 if(governed(w)){if(w.living)chronicle(w,{report:(...a)=>report(w,...a),refresh:()=>refresh(w),addDecision:(...a)=>addDecision(w,...a),choice});polityDay(w,polityBase(w));syncHomes(w);}}
function closeDay(w,c){
 beforeCivic(w,c,null);
 if(w.civic)civicDay(w,societyContext(w));
 afterCivic(w);
}
function runEvent(w,c,inspect=false){
 const e=popEvent(w.queue);w.day=e.day;if(e.phase>2)runCrops(w,c);
 dispatchEvent(w,e,c.allocation,c.options);
 if(inspect)return structuredClone(e);
}
export function stepOneEvent(w){
 for(let n=0;n<36000;n++){
  const c=inspectionDays.get(w)||openDay(w,{});
  if(w.queue.length&&w.queue[0].day<=c.day){
   const event=runEvent(w,c,true),dayComplete=!(w.queue.length&&w.queue[0].day<=c.day);
   if(dayComplete){closeDay(w,c);refresh(w);}
   return {event,dayComplete};
  }
  closeDay(w,c);
 }
 throw new Error('No event within inspection horizon');
}
export function advance(w,days=1,options={}) {
 if(!int(days,0,360000)||!int(w.day+days,0,1000000000))throw new Error('Advance requires a nonnegative whole number of days, at most 360000');
 if(!options||typeof options!=='object'||Object.keys(options).some(k=>k!=='regionalEconomy')||(options.regionalEconomy!==undefined&&typeof options.regionalEconomy!=='boolean'))throw new Error('Invalid advance options');
 const target=w.day+days;trackBuilt(w,true);
 try{
  if(inspectionDays.has(w)){const c=inspectionDays.get(w);while(w.queue.length&&w.queue[0].day<=c.day)runEvent(w,c);closeDay(w,c);}
  if(w.civic&&w.day<target){
   const engine=civicCore().civic;
   let current;
   const phase=()=>w.queue.length&&w.queue[0].day<=current.day?w.queue[0].phase:-1;
   const ctx=societyContext(w);
   const base=polityBase(w);
   engine.run(w,target-w.day,{
    ...civicBindings(w,ctx),
    begin(){current=openDay(w,options);return phase();},
    dispatch(harvest){
     const e=popEvent(w.queue);
     w.day=e.day;
     if(harvest)runCrops(w,current);
     dispatchEvent(w,e,current.allocation,options);
     return phase();
    },
    provision(pending){
     if(pending)runCrops(w,current);
     w.day=current.day;
     advanceLogistics(w,ctx);
     if(appointed(w))w.civic.marks+=appraisalScore(w,engine.rules);
    },
    society:()=>dailySociety(w),
    governance:()=>advanceGovernance(w,ctx),
    economy(){
     advanceEconomy(w);
     return (w.settlement?.realm?1:0)|(w.settlement?2:0)|(w.fires?4:0)
      |(w.promise&&!w.promise.values?8:0)|(w.peers?16:0);
    },
    realm:()=>dailyRealm(w,base),
    threats:()=>!!w.settlement?.world?.threats.length,
    world(){dailyWorld(w,base);refresh(w);},
    market:()=>nundinae(w),
    fire(){dailyFire(w,k=>role(w,k),fireCtx(w));refresh(w);},
    promise_day:()=>promiseDeadline(w),
    judge:()=>judgePromise(w),
    homes:()=>syncHomes(w),
    peers(){peersDay(w,{...ctx,addDecision:(...a)=>addDecision(w,...a)});refresh(w);},
    release_day(){
     constructionReservations.delete(w);inspectionDays.delete(w);
     return (governed(w)?1:0)|(w.living?2:0);
    },
    chronicle:()=>chronicle(w,{...base,addDecision:(...a)=>addDecision(w,...a),choice}),
    polity:()=>polityDay(w,base),
   });
  }else while(w.day<target){const c=openDay(w,options);while(w.queue.length&&w.queue[0].day<=c.day)runEvent(w,c);closeDay(w,c);}
  w.day=target;refresh(w);return w;
 }finally{trackBuilt(w,false);}
}

function requireState(condition,message) { if(!condition) throw new Error('Invalid save: '+message); }
function safeTree(value,depth=0,budget={nodes:1000000}) {
 requireState(--budget.nodes>=0,'state node budget exceeded');
 requireState(depth<30,'state nesting exceeds limit');
 if(typeof value==='number') requireState(Number.isSafeInteger(value)&&Math.abs(value)<=1000000000000,'noninteger, unsafe or out-of-bounds number');
 else if(typeof value==='string') requireState(value.length<=500000,'oversized string');
 else if(Array.isArray(value)) {requireState(value.length<=100000,'oversized collection');for(const v of value) safeTree(v,depth+1,budget);}
 else if(value&&typeof value==='object') for(const [k,v] of Object.entries(value)) {
  requireState(!['__proto__','constructor','prototype'].includes(k),'unsafe object key');safeTree(v,depth+1,budget);
 } else requireState(value===null||typeof value==='boolean','unsupported value');
}
// Closed schemas are deliberate: unknown fields require a versioned migration, not silent acceptance.
function record(value,required,optional='') {
 requireState(value!==null&&typeof value==='object'&&!Array.isArray(value),'expected record');
 const keys=required?required.split(' '):[],allowed=new Set([...keys,...(optional?optional.split(' '):[])]);
 requireState(keys.every(k=>Object.hasOwn(value,k))&&Object.keys(value).every(k=>allowed.has(k)),'record fields');
}
const PETITION_CHOICES={levy:['accept','refuse'],debt:['relief','defer'],harvest:['ration','watch'],festival:['fund','postpone'],woodland:['protect','work'],crowding:['credit','wait'],...LIVING_PETITIONS,...STORY_PETITIONS,...WORLD_PETITION_CHOICES,...REALM_PETITION_CHOICES,...PEER_CHOICES};
function validateSchema(w) {
 record(w,'version contentHash seed startYearBCE options day treasury grain timber stone iron ore tools price population housing labor baseLabor weather harvestForecast taxRate ration conserve historyMode health activeLevy levyDue festivalUntil lastFestival climateMemory disruptionUntil authority cohorts estates neighbors routes shipments factions herds pasture petitionHistory privateReviews deposits events decisions journal queue nextSeq nextEvent nextShipment nextDecision stats map content inventory society logistics','origin geography living governance economy fires settlement promise civic peers battles constitution desk agenda people obligations country familia fate');
 if(Object.hasOwn(w,'promise')){
  record(w.promise,'pledge values');
  const {pledge,values}=w.promise;
  requireState(w.settlement&&w.options.information!=='strict'&&promiseDeadline(w)>0&&int(pledge,1,2),'public promise');
  requireState(w.day<promiseDeadline(w)?values===null:Array.isArray(values)&&values.length===2&&values.every(v=>Number.isSafeInteger(v)),'promise readings');
 }
 record(w.options,'historyMode climate scenario','rules evidenceProfile contractRevision populationRevision governanceRevision economyRevision chronicleRevision hazardRevision settlementRevision difficulty information founding era opens civicRevision fiscalRevision constitutionRevision');validateFounding(w.options);validateFiscalOptions(w.options);validateContractRevision(w.options);validatePopulationOptions(w.options);validateGovernanceOptions(w.options);validateNativeEconomyOptions(w.options);validateChronicleOptions(w.options);evidenceProfileOf(w);record(w.authority,'construct spend tax trade ritual levy');
 record(w.map,'width height tiles');requireState(Array.isArray(w.map.tiles),'tiles');
 for(const t of w.map.tiles) {
  record(t,'id x y terrain owner road building fertility',settlementLevel(w)>=2?'estateId ground elevation':'estateId');
  if(Object.hasOwn(t,'estateId')) requireState(int(t.estateId,0,19),'parcel estate');
  if(t.building!==null) {
   const b=t.building;record(b,'type progress level condition',(newContracts(w)?'work required started private priority crew funding':'work required started private')+(settlementLevel(w)>=2?' of':''));
   requireState(Object.hasOwn(getBuildings(w),b.type),'building definition');
   const project=['work','required','started','private'].some(k=>Object.hasOwn(b,k));
   if(project) {
    requireState(['work','required','started','private'].every(k=>Object.hasOwn(b,k)),'project fields');
    requireState(int(b.required,1,10000)&&b.required===getBuildings(w)[b.type].days*6&&int(b.work,0,b.required+6)&&int(b.started,0,w.day)&&typeof b.private==='boolean','project accounting');
    requireState(b.progress===Math.min(100,Math.floor(b.work*100/b.required)),'project progress');
    requireState((b.private&&t.owner==='private'&&['housing','producer'].includes(role(w,b.type))||keptPrivately(w,b))||(!b.private&&t.owner==='public'&&getBuildings(w)[b.type].placeable),'project ownership');
    }
    if(['priority','crew','funding'].some(k=>Object.hasOwn(b,k)))requireState(newContracts(w)&&project&&!b.private&&int(b.priority,0,10)&&int(b.crew,0,24)&&['municipal','benefaction'].includes(b.funding),'project controls/funding');
   requireState(t.owner!=='private'||['housing','farm','producer'].includes(role(w,b.type))||keptPrivately(w,b),'public work on private property');
   requireState(t.owner!=='sacred'||role(w,b.type)==='temple','sacred use');
  }
 }
 requireState(w.map.tiles.filter(t=>t.estateId!==undefined).length===20&&new Set(w.map.tiles.filter(t=>t.estateId!==undefined).map(t=>t.estateId)).size===20,'complete unique estate parcel references');
 for(const k of ['cohorts','estates','neighbors','routes','herds','factions','events','decisions','shipments','queue','journal']) requireState(Array.isArray(w[k]),'collection '+k);
 for(const c of w.cohorts) {record(c,'id name status count wealth debt food health inventory');requireState(int(c.count,0,1000000),'cohort size');}
 for(const e of w.estates) {record(e,'id name area labor grain owner soil seed');requireState(typeof e.name==='string','estate name');}
 for(const n of w.neighbors) {
  record(n,'id name population grain trust price distance wealth memories');requireState(typeof n.name==='string'&&int(n.population,0,1000000)&&Array.isArray(n.memories)&&n.memories.length<=20,'neighbor metadata');
  let previous=0;for(const m of n.memories) {record(m,'day action');requireState(int(m.day,previous,w.day)&&['gift','road','aid'].includes(m.action),'diplomatic memory');previous=m.day;}
 }
 for(const r of w.routes) record(r,'id from to type open travelDays capacity condition closedUntil');
 for(const [i,f] of w.factions.entries()) {record(f,'id name support');requireState(f.id===['people','landowners','priests'][i]&&typeof f.name==='string','faction identity');}
 for(const [i,h] of w.herds.entries()) {record(h,'id species count pasture owner');requireState(h.species===['cattle','sheep'][i]&&h.owner==='private','herd identity/owner');}
 record(w.deposits,'stone iron timber');
 record(w.stats,'harvest lastHarvest consumed produced imported losses regionalProduced regionalConsumed grainExported initialGrain privateBuildings publicBuildings levied constructionLabor grainLedger resourceProduced harvestHistory priceHistory populationHistory taxCollected tradePaid householdImports maintenancePaid privateMaterialSales hazards wool meat commodityProduced',w.options.fiscalRevision?'emergencyPaid':'');
 if(w.options.fiscalRevision)requireState(int(w.stats.emergencyPaid,0,Number.MAX_SAFE_INTEGER),'emergency spending');
 record(w.stats.grainLedger,'initial harvest imports releases rations festivals aid losses');record(w.stats.resourceProduced,'stone timber iron tools');
 for(const [key,fields,period,limit] of [['harvestHistory','day quantity forecast labor',360,120],['priceHistory','day price',30,240],['populationHistory','day count',30,240]]) {
  const rows=w.stats[key];requireState(Array.isArray(rows)&&rows.length<=limit,'history collection');
  let previous=-1;for(const row of rows) {
   record(row,fields);requireState(int(row.day,previous+1,w.day)&&row.day%period===(key==='harvestHistory'?(w.options.rules===LIVING_RULES?120:240):0),'history date');previous=row.day;
   for(const field of fields.split(' ').filter(k=>k!=='day')) requireState(int(row[field],field==='price'?1:0,field==='forecast'?200:field==='labor'?100:1000000000000),'history value');
  }
 }
 requireState(w.petitionHistory!==null&&typeof w.petitionHistory==='object'&&!Array.isArray(w.petitionHistory),'petition history');
 for(const [kind,day] of Object.entries(w.petitionHistory)) requireState(Object.hasOwn(PETITION_CHOICES,kind)&&int(day,0,w.day),'petition history entry');
 const reportIds=new Set();for(const e of w.events) {
  record(e,'id day category severity title text','provenance');
  if(Object.hasOwn(e,'provenance')){validateChronicleProvenance(w,e.provenance,[...CHRONICLE,...LOCAL_CHRONICLE],chronicleTiming,requireState);requireState(e.day===e.provenance.reportedDay,'chronicle report day');}
  if(evidenceProfileOf(w)===EVIDENCE_PROFILE&&e.category==='politics'&&CHRONICLE.some(c=>c.title===e.title&&c.text===e.text))requireState(Object.hasOwn(e,'provenance'),'missing chronicle provenance');requireState(!reportIds.has(e.id)&&['administration','construction','economy','region','agriculture','population','politics','religion','environment'].includes(e.category)&&['info','significant','urgent'].includes(e.severity),'report metadata');reportIds.add(e.id);
 }
 const kinds=new Set();for(const d of w.decisions) {
  record(d,'id kind title text choices expires');
  requireState(Object.hasOwn(PETITION_CHOICES,d.kind)&&!kinds.has(d.kind)&&Array.isArray(d.choices)&&d.choices.length===PETITION_CHOICES[d.kind].length&&int(d.expires,w.day+1,w.day+90),'petition lifetime/kind');kinds.add(d.kind);
  requireState(typeof d.id==='string'&&/^petition-\d+$/.test(d.id)&&int(Number(d.id.slice(9)),0,w.nextDecision-1),'petition identity');
  requireState(Object.hasOwn(w.petitionHistory,d.kind),'petition history reference');
  for(const [i,c] of d.choices.entries()) {record(c,'id label description');requireState(c.id===PETITION_CHOICES[d.kind][i],'petition response');}
  requireState(w.queue.filter(e=>e.type==='decisionExpire'&&e.data?.id===d.id&&e.day===d.expires).length===1,'petition expiration event');
 }
 requireState((w.levyDue===0&&!kinds.has('levy'))||w.decisions.some(d=>d.kind==='levy'&&d.expires===w.levyDue),'recruitment demand');
 for(const s of w.shipments) {
  record(s,'id from to quantity arrival depart route status commodity','delayed estate');
  if(s.to==='market')requireState(int(s.estate,0,19),'private cargo estate destination');
  else requireState(!Object.hasOwn(s,'estate'),'public cargo destination');
  if(Object.hasOwn(s,'delayed')) requireState(s.delayed===true&&w.routes[s.route]?.type==='river','shipment delay');
  requireState(s.status==='transit'||s.arrival<=w.day,'completed shipment from future');
 }
 for(const e of w.queue) {
  record(e,'day phase priority seq type data');
  record(e.data,e.type==='furrow'?'estate task water score elapsed':['water','signal'].includes(e.type)?'tile':e.type==='fair'?'slot':e.type==='quarter'?e.data.to===undefined?'tile duty':'tile duty to':e.type==='retainer'?'route':e.type==='field'?'estate task':['construction'].includes(e.type)?'tile':['arrival','decisionExpire'].includes(e.type)?'id':e.type==='errand'?'command sent':'');
  if(e.type==='errand') requireState(syntax({type:'errand',command:e.data.command},w)&&int(e.data.sent,0,w.day)&&e.day>w.day&&e.day===e.data.sent+errandDays(w,e.data.command),'errand on the road');
  if(e.type==='construction') requireState(e.day===w.day+1,'construction schedule');
  if(e.type==='decisionExpire') requireState(typeof e.data.id==='string'&&/^petition-\d+$/.test(e.data.id)&&int(Number(e.data.id.slice(9)),0,w.nextDecision-1)&&e.day<=w.day+90,'expiration identity');
 }
 const work=tendJobs(w);
 requireState(work.length<=2&&new Set(work.map(e=>e.data.estate)).size===work.length,'field crew limit');
 for(const {day,data:d} of work)requireState(canTend(w)&&day===w.day+1&&typeof d.task==='string'&&Object.hasOwn(practices,d.task)&&int(d.estate,0,w.estates.length-1)&&int(d.water,0,100)&&int(d.elapsed,-6,furrowTerm-1)&&int(d.score,0,Math.max(0,d.elapsed*2)),'field crew work');
 const firesites=w.queue.filter(e=>e.type==='signal');
 requireState(firesites.length<=3&&new Set(firesites.map(e=>e.data.tile)).size===firesites.length&&firesites.every(e=>canSignal(w)&&int(e.data.tile,0,w.map.tiles.length-1)&&e.day<=w.day+signalTerm),'signal posts');
 const water=w.queue.filter(e=>e.type==='water');
 requireState(water.length<=2&&new Set(water.map(e=>e.data.tile)).size===water.length&&water.every(e=>waterAvailable(w)&&int(e.data.tile,0,w.map.tiles.length-1)&&e.day<=w.day+waterTerm),'water carriers');
 const orders=w.queue.filter(e=>e.type==='fair');
 requireState(orders.length<=1&&orders.every(e=>canFair(w)&&int(e.data.slot,0,3)&&e.day===nextFair(w)),'market order');
 const posts=w.queue.filter(e=>e.type==='quarter');
 requireState(posts.length<=2&&new Set(posts.map(e=>e.data.tile+'/'+e.data.duty)).size===posts.length,'duplicate quarter crews');
 for(const e of posts)requireState(typeof e.data.duty==='string'&&canPost(w,e.data.duty)&&(e.data.to===undefined||governed(w)&&e.data.duty==='fire'&&int(e.data.to,0,w.map.tiles.length-1))&&int(e.data.tile,0,w.map.tiles.length-1)&&e.day<=w.day+watchDays+1,'quarter duty');
 const carriers=w.queue.filter(e=>e.type==='retainer');
 requireState(carriers.length<=1&&carriers.every(e=>newContracts(w)&&int(e.data.route,0,w.routes.length-1)&&e.day<=w.day+carrierTerm),'carrier contract');
 const contracts=fieldJobs(w);
 requireState(contracts.length<=3&&new Set(contracts.map(j=>j.data.estate)).size===contracts.length,'duplicate or excess field work');
 for(const j of contracts)requireState(newContracts(w)&&int(j.data.estate,0,19)&&['hands','manure'].includes(j.data.task)&&j.day<=w.day+(j.data.task==='hands'?15:25),'field contract');
 for(const entry of w.journal) record(entry,'day command');
 for(const [type,day] of Object.entries(recurring(w))) requireState(w.queue.filter(e=>e.type===type&&e.day===day).length===1,'next '+type+' event');
 requireState(w.queue.filter(e=>e.type==='boundary'&&e.day<=w.day+780).length===1,'next boundary event');
 requireState(w.activeLevy<=w.baseLabor&&w.queue.every(e=>e.type!=='returnLevy'||e.day<=w.day+180),'levy bounds');
 requireState(w.queue.filter(e=>e.type==='festivalEnd').length===(w.festivalUntil>w.day?1:0)&&w.queue.every(e=>e.type!=='festivalEnd'||e.day===w.festivalUntil),'festival end');
 for(const s of w.shipments) requireState(w.queue.filter(e=>e.type==='arrival'&&e.data.id===s.id).length===(s.status==='transit'?1:0),'shipment event cardinality');
}
const EVENT_PHASES={furrow:2,signal:0,water:7,fair:2,quarter:0,retainer:1,field:1,weather:1,month:4,harvest:2,boundary:0,hazard:5,construction:2,arrival:3,festivalEnd:7,returnLevy:0,decisionExpire:6,errand:2};
export function validateWorld(w) { return validateSnapshot(w,false); }
// A portable starting state deliberately has no journal. This is not a
// recovery fallback: an ordinary save must account for its orders.
export function validateAuthored(w) {
 requireState(!w.origin&&w.journal?.length===0,'recursive/nonempty authored state');
 return validateSnapshot(w,true);
}
function validateSnapshot(w,baseline) {
 safeTree(w);requireState(w&&typeof w==='object'&&!Array.isArray(w),'missing world');
 validateSchema(w);validateEconomy(w);validateFires(w,requireState,int);validateSettlement(w,requireState,int);if(Object.hasOwn(w.options,'hazardRevision'))requireState(w.options.hazardRevision===HAZARD_REVISION,'hazard revision');
 validateContent(w.content);requireState(w.version===VERSION&&w.contentHash===w.content.hash,'unsupported simulation/content version');
 record(w.inventory,Object.keys(w.content.commodities).filter(k=>!ROOT_COMMODITIES.includes(k)).join(' '));for(const q of Object.values(w.inventory))requireState(int(q),'commodity inventory');
 requireState(Object.hasOwn(w.content.scenarios,w.options.scenario)&&(!Object.hasOwn(w.options,'era')||int(w.options.era,1)&&!!eraOf(w.options))&&opensRightly(w.options)&&daysPlayed(w)>=0&&w.startYearBCE===startYear(w.options,w.content.scenarios[w.options.scenario]),'scenario reference/date');
 requireState(w.stats.commodityProduced&&typeof w.stats.commodityProduced==='object'&&!Array.isArray(w.stats.commodityProduced),'commodity production ledger record');
 for(const [key,q] of Object.entries(w.stats.commodityProduced))requireState(Object.hasOwn(w.content.commodities,key)&&int(q,0,Number.MAX_SAFE_INTEGER),'commodity production ledger');
 requireState(int(w.seed,0,4294967295)&&int(w.day,0,1000000000),'invalid seed/day');
 requireState(['grounded','chronology','counterfactual'].includes(w.historyMode)&&w.options?.historyMode===w.historyMode&&['normal','dry','wet'].includes(w.options.climate),'scenario options');
 for(const k of ['treasury','grain','timber','stone','iron','ore','tools','population','housing','labor','baseLabor','activeLevy','nextSeq','nextEvent','nextShipment','nextDecision','levyDue','festivalUntil','disruptionUntil','privateReviews']) requireState(int(w[k],0,Number.MAX_SAFE_INTEGER),k+' must be nonnegative');
 requireState(int(w.taxRate,0,20)&&int(w.price,1,10000)&&int(w.harvestForecast,0,200)&&int(w.health,0,100)&&int(w.pasture,0,100),'invalid rate/health/price');
 requireState(typeof w.ration==='boolean'&&typeof w.conserve==='boolean'&&['fair','dry','rain','storm'].includes(w.weather),'policies/weather');
 requireState(int(w.lastFestival,-360,w.day)&&int(w.climateMemory,-25,25),'calendar/climate');
 for(const k of ['construct','spend','tax','trade','ritual','levy']) requireState(typeof w.authority?.[k]==='boolean','authority');
 const mapSize=w.content.scenarios[w.options.scenario].initial.mapSize??28;
 requireState(w.map?.width===mapSize&&w.map.height===mapSize&&w.map.tiles?.length===mapSize*mapSize,'map dimensions');
 if(mapSize>=64){const atlas=w.content.scenarios[w.options.scenario].initial.atlasId;record(w.geography,'atlasId placeId','like');requireState(w.geography.atlasId===atlas&&w.geography.like===likeness(w).like&&ATLAS_IDS.includes(atlas)&&w.geography.placeId===placeOfAtlas(atlas),'world geography');}
 else requireState(!Object.hasOwn(w,'geography'),'legacy geography');
 for(const [i,t] of w.map.tiles.entries()) {
  requireState(t.id===i&&t.x===i%mapSize&&t.y===Math.floor(i/mapSize),'parcel identity');
  requireState(['public','private','sacred'].includes(t.owner)&&['grass','forest','water','hill','field'].includes(t.terrain)&&typeof t.road==='boolean'&&int(t.fertility,0,100),'parcel fields');
  requireState(t.terrain!=='water'||!t.building||role(w,t.building.type)==='bridge','work built in water');
  if(t.building) {
   const b=t.building;requireState(Object.hasOwn(getBuildings(w),b.type)&&int(b.progress,0,100)&&int(b.level,1,100)&&int(b.condition,0,100),'building data');
   if(b.progress<100) requireState(int(b.work)&&int(b.required,1)&&b.work<b.required&&int(b.started,0,w.day)&&typeof b.private==='boolean','construction accounting');
  }
 }
 requireState(w.cohorts?.length===4&&w.estates?.length===20&&w.neighbors?.length===4&&w.routes?.length===8&&w.herds?.length===2&&w.factions?.length===3,'entity collections');
 for(const [i,c] of w.cohorts.entries()) {requireState(c.id===i&&typeof c.name==='string'&&typeof c.status==='string','cohort identity');for(const k of ['count','wealth','debt','inventory']) requireState(int(c[k],0,Number.MAX_SAFE_INTEGER),'cohort '+k);requireState(int(c.food,0,100)&&int(c.health,0,100),'cohort access');}
 requireState(w.population===w.cohorts.reduce((a,c)=>a+c.count,0)&&w.baseLabor===(w.living?livingLabor(w):Math.floor(w.population*55/100))&&w.housing===(w.settlement?housingCapacity(w):complete(w,'housing')*28),'demographic totals');
 const expectedLabor=newContracts(w)?constructionAllocation(w).remaining:Math.max(0,w.baseLabor-w.map.tiles.filter(t=>t.building&&t.building.progress<100).length*6-w.activeLevy-(w.festivalUntil>w.day?12:0)+(w.society?.dailyLaborDelta??0));
 requireState(w.labor===expectedLabor,'labor accounting');
 for(const [i,e] of w.estates.entries()) requireState(e.id===i&&int(e.area,1,1000)&&int(e.labor,0,1000)&&int(e.grain,0,Number.MAX_SAFE_INTEGER)&&int(e.owner,0,3)&&int(e.soil,0,100)&&int(e.seed),'estate');
 for(const [i,n] of w.neighbors.entries()) requireState(n.id===i&&int(n.population)&&int(n.grain,0,Number.MAX_SAFE_INTEGER)&&int(n.trust,0,100)&&int(n.price,1,10000)&&int(n.distance,1)&&int(n.wealth,0,Number.MAX_SAFE_INTEGER)&&Array.isArray(n.memories),'neighbor');
 for(const [i,r] of w.routes.entries()) requireState(r.id===i&&int(r.from,0,3)&&r.to==='city'&&['road','river','sea'].includes(r.type)&&typeof r.open==='boolean'&&int(r.travelDays,1,360)&&int(r.capacity,1)&&int(r.condition,0,100)&&int(r.closedUntil),'route');
 if(w.geography?.atlasId==='ostia-castrum')for(const r of w.routes)requireState(r.from===r.id%4&&(r.from===3?r.type!=='sea':r.type==='road'),'atlas inland access');
 for(const f of w.factions) requireState(typeof f.id==='string'&&int(f.support,0,100),'faction');
 for(const [i,h] of w.herds.entries()) requireState(h.id===i&&['cattle','sheep'].includes(h.species)&&int(h.count)&&int(h.pasture,0,100),'herd');
 for(const k of ['stone','iron','timber']) requireState(int(w.deposits?.[k]),'deposit');
 requireState(w.stats&&typeof w.stats==='object'&&!Array.isArray(w.stats),'statistics');
 for(const k of ['harvest','lastHarvest','consumed','produced','imported','losses','regionalProduced','regionalConsumed','grainExported','initialGrain','privateBuildings','publicBuildings','levied','constructionLabor','taxCollected','tradePaid','householdImports','maintenancePaid','privateMaterialSales','hazards','wool','meat']) requireState(int(w.stats[k],0,Number.MAX_SAFE_INTEGER),'missing or negative statistic '+k);
 for(const k of ['stone','timber','iron','tools']) requireState(int(w.stats.resourceProduced?.[k],0,Number.MAX_SAFE_INTEGER),'resource production counter');
 for(const k of ['harvestHistory','priceHistory','populationHistory']) requireState(Array.isArray(w.stats[k])&&w.stats[k].length<=240,'statistic history');
 requireState(w.petitionHistory&&typeof w.petitionHistory==='object'&&!Array.isArray(w.petitionHistory),'petition history');
 for(const [k,v] of Object.entries(w.stats)) if(typeof v==='number') requireState(int(v,0,Number.MAX_SAFE_INTEGER),'negative statistic '+k);
 const l=w.stats.grainLedger;requireState(l&&['initial','harvest','imports','releases','rations','festivals','aid','losses'].every(k=>int(l[k],0,Number.MAX_SAFE_INTEGER)),'grain ledger fields');
 requireState(w.grain===l.initial+l.harvest+l.imports-l.releases-l.rations-l.festivals-l.aid-l.losses,'grain ledger does not reconcile');
 requireState(Array.isArray(w.queue)&&w.queue.length<10000,'event queue');
 const seqs=new Set();for(const [i,e] of w.queue.entries()) {
  requireState(Object.hasOwn(EVENT_PHASES,e.type)&&e.phase===EVENT_PHASES[e.type]&&int(e.day,w.day+1,1000000000)&&int(e.priority,-100,100)&&int(e.seq,0,w.nextSeq-1)&&!seqs.has(e.seq)&&e.data&&typeof e.data==='object'&&!Array.isArray(e.data),'pending event');seqs.add(e.seq);
  if(i) requireState(compareEvents(w.queue[(i-1)>>1],e)<=0,'event heap order');
  if(e.type==='construction') requireState(int(e.data.tile,0,w.map.tiles.length-1)&&w.map.tiles[e.data.tile].building?.progress<100,'construction target');
  if(e.type==='arrival') requireState(int(e.data.id,0,w.nextShipment-1)&&e.day<=w.day+360,'shipment reference');
  if(e.type==='decisionExpire') requireState(typeof e.data.id==='string','decision expiration');
 }
 for(const type of ['weather','month','harvest','boundary','hazard']) requireState(w.queue.filter(e=>e.type===type).length===1,'missing or duplicated recurring event '+type);
 requireState(w.queue.find(e=>e.type==='weather').day%360===1&&w.queue.find(e=>e.type==='harvest').day%360===(w.options.rules===LIVING_RULES?120:240)&&w.queue.find(e=>e.type==='month').day%30===0&&w.queue.find(e=>e.type==='hazard').day%90===0,'calendar schedule');
 for(const t of w.map.tiles) if(t.building?.progress<100) requireState(w.queue.filter(e=>e.type==='construction'&&e.data.tile===t.id).length===1,'construction event missing/duplicated');
 requireState(Array.isArray(w.shipments),'shipments');const ids=new Set();
 // A shipment may enter a regional route at an intermediate node (e.g. Rome → Ostia).
 // Bind its origin to an actual directed edge, not the route's outer endpoint.
 const shipmentEdges=logisticsGraph(w).edges;
 for(const [index,s] of w.shipments.entries()) {
  requireState(s.id===index&&int(s.id,0,w.nextShipment-1)&&!ids.has(s.id)&&int(s.from,0,3)&&['city','market'].includes(s.to)&&int(s.quantity,1)&&int(s.route,0,7)&&shipmentEdges.some(e=>e.id.startsWith('r'+s.route+':')&&e.from==='n'+s.from)&&int(s.depart,0,w.day)&&int(s.arrival,s.depart+1)&&['transit','arrived','lost'].includes(s.status)&&s.commodity==='grain','shipment');ids.add(s.id);
  if(s.status==='transit') requireState(s.arrival>w.day&&w.queue.filter(e=>e.type==='arrival'&&e.data.id===s.id&&e.day===s.arrival).length===1,'arrival event missing/duplicated');
 }
 requireState(w.queue.every(e=>e.type!=='arrival'||w.shipments.some(s=>s.id===e.data.id&&s.status==='transit')),'orphan arrival');
 requireState((w.activeLevy===0&&w.queue.every(e=>e.type!=='returnLevy'))||(w.activeLevy>0&&w.queue.filter(e=>e.type==='returnLevy').length===1),'levy return');
 requireState(Array.isArray(w.events)&&w.events.length<=150,'reports');for(const e of w.events) requireState(int(e.id,0,w.nextEvent-1)&&int(e.day,0,w.day)&&typeof e.title==='string'&&typeof e.text==='string','report');
 requireState(Array.isArray(w.decisions)&&w.decisions.length<=(w.constitution?6:5),'petitions');const decisions=new Set();for(const d of w.decisions) {
  requireState(typeof d.id==='string'&&!decisions.has(d.id)&&Object.hasOwn(PETITION_CHOICES,d.kind)&&Array.isArray(d.choices)&&d.choices.length===PETITION_CHOICES[d.kind].length&&int(d.expires,1)&&typeof d.title==='string'&&typeof d.text==='string','petition');decisions.add(d.id);
  requireState(d.choices.every(c=>typeof c.id==='string'&&typeof c.label==='string'&&typeof c.description==='string'),'petition choices');
 }
 validateSociety(w);validateLogistics(w);validateGovernance(w,requireState);requireState(w.options.rules===undefined||w.options.rules===LIVING_RULES,'rules profile');validateLiving(w,requireState);
 requireState(w.society.lastDay===w.day,'society daily clock');
 if(!governed(w))for(const cap of Object.keys(w.authority))requireState(w.authority[cap]===w.society.offices.some(o=>sitsIn(w,o,w.society.player)&&o.capabilities.includes(cap)),'office authority accounting');
 const religion=w.society.religion;requireState(w.society.dailyLaborDelta===(religion.workUntil>w.day?-(religion.activeWork??0):0)+religion.visitors.filter(v=>v.depart>w.day).reduce((n,v)=>n+v.labor,0),'society labor accounting');
 validateJournal(w.journal,w.day,w);
 if(w.civic?.roll)requireState(validStoryHistory(w),'inconsistent story journal');
 validateCivic(w,requireState,int,record,baseline);validatePeers(w,requireState,record);validatePolity(w,requireState,record);
 let promised=baseline?w.promise?.pledge:w.origin?.state?.promise?.pledge;
 for(const entry of w.journal)if(entry.command.type==='promise'){
  requireState(!promised&&entry.day<promiseDeadline(w),'promise already made or too late');
  promised=entry.command.choice;
 }
 requireState(promised===w.promise?.pledge,'promise and journal disagree');
 if(w.origin){record(w.origin,'state');const s=w.origin.state;requireState(!s.origin&&s.journal?.length===0&&s.day<=w.day&&s.seed===w.seed&&s.contentHash===w.contentHash&&canonicalHash(s.options)===canonicalHash(w.options)&&canonicalHash(s.migration??null)===canonicalHash(w.migration??null),'authored origin');validateAuthored(s);}
 return true;
}
function validateJournal(journal,day,w) {
 requireState(Array.isArray(journal)&&journal.length<=100000,'command journal');let previous=0;
 for(const e of journal) {record(e,'day command');requireState(int(e.day,previous,day)&&syntax(located(w,e.command),w),'journal command/timestamp');previous=e.day;}
}
function parsePortable(text) {
 if(typeof text!=='string'||text.length>16000000) throw new Error('Save/replay exceeds the portable format size limit');
 const data=JSON.parse(text);safeTree(data);return data;
}
export function saveWorld(w) {return snapshot(w).text;}
export function snapshot(w) {
 if(inspectionPending(w))throw new Error('Finish the inspected day before saving a snapshot');
 validateWorld(w);
 const base=stateHash(w);
 return {base,text:JSON.stringify({format:'ager-romanus-save',version:VERSION,checksum:base,state:w})};
}
/** Brings a governed campaign of 3.3 to 4.0 up to the present rules: the parts it did not have yet, and the days on which the news and the wars fall. */
function renew(w) {
 completePolity(w);if(w.constitution.version!==1)return;
 w.governance.institution=institutionalProfile(w);redateWar(w);
 redateNews(w,r=>{try{validateChronicleProvenance(w,r.provenance,[...CHRONICLE,...LOCAL_CHRONICLE],chronicleTiming,requireState);return true;}catch{return false;}});
 w.constitution.version=2;
}
export function loadWorld(text) {
 const e=parsePortable(text);
 record(e,'format version checksum state');
 requireState(e.format==='ager-romanus-save','unsupported save format');
 requireState(e.version===VERSION,'unsupported save version');
 requireState(e.state&&typeof e.state==='object'&&e.checksum===stateHash(e.state),'integrity checksum mismatch');
 // Campaigns of 2.5 and earlier were governed by rules that this version no longer has. They still open in the release that made them.
 if(/^civic-v[1-6]$/.test(e.state.options?.civicRevision))throw new Error('This campaign was begun in version 2.5 or earlier, under rules this version no longer has. Open it with the release that made it.');
 // A campaign of the release before this one has no estate book, no leaders next door and no rules of its own yet.
 for(const w of [e.state,e.state.origin?.state])if(w?.constitution)renew(w);
validateWorld(e.state);deepFreeze(e.state.content);return e.state;
}
// The government borrows the simulation's own checks and hands, so that nobody has rules of his own.
connect({validate:validateOrder,apply,raise:(w,id,type)=>raisePrivate(w,w.map.tiles[id],type),decisionIssue:(w,d,id)=>decisionIssue(w,d,id),resolveDecision:(w,d,id)=>resolveDecision(w,d,id),romeDays:romeTravelDays});
export function exportReplay(w) {
 validateWorld(w);replayBudget(w.day,w.journal);
 const data={format:'ager-romanus-replay',version:VERSION,contentHash:w.contentHash,content:w.content,seed:w.seed,options:w.options,day:w.day,journal:w.journal,origin:w.origin??null,finalHash:stateHash(w)};
 return JSON.stringify({...data,checksum:canonicalHash(data)});
}
export function playReplay(text) {
 const e=parsePortable(text),{checksum,...data}=e;
 record(e,'format version contentHash content seed options day journal origin finalHash checksum');
 record(e.options,'historyMode climate scenario','rules evidenceProfile contractRevision populationRevision governanceRevision economyRevision chronicleRevision hazardRevision settlementRevision difficulty information founding era opens civicRevision fiscalRevision constitutionRevision');validateFounding(e.options);validateFiscalOptions(e.options);validateContractRevision(e.options);validatePopulationOptions(e.options);validateGovernanceOptions(e.options);validateNativeEconomyOptions(e.options);validateChronicleOptions(e.options);replayBudget(e.day,e.journal);
 requireState(e.format==='ager-romanus-replay'&&e.version===VERSION&&e.contentHash===e.content.hash&&int(e.day,0,1000000000),'unsupported replay');
 validateContent(e.content);requireState(checksum===canonicalHash(data),'replay checksum');
 let w;
 if(e.origin){record(e.origin,'state');requireState(!e.origin.state.origin&&e.origin.state.journal?.length===0,'recursive/nonempty replay origin');validateAuthored(e.origin.state);w=structuredClone(e.origin.state);requireState(w.seed===e.seed&&w.contentHash===e.contentHash&&canonicalHash(w.options)===canonicalHash(e.options)&&w.day<=e.day,'replay origin mismatch');w.origin=structuredClone(e.origin);deepFreeze(w.content);}
 else w=createWorld(e.seed,{...e.options,content:e.content});
 validateJournal(e.journal,e.day,w);
 const until=day=>{requireState(day>=w.day,'replay before authored origin');while(w.day<day)advance(w,Math.min(360000,day-w.day));};
 for(const entry of e.journal){until(entry.day);const r=command(w,entry.command);requireState(r.ok,'replayed command rejected: '+r.message);}
 until(e.day);requireState(stateHash(w)===e.finalHash,'replay final state mismatch');return w;
}
function replayBudget(day,journal) {
 requireState(int(day,0,36000)&&Array.isArray(journal)&&journal.length<=10000,'replay work budget exceeded (100 years / 10000 commands)');
}

