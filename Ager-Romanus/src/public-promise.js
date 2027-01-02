import { foodSummary } from './food-summary.js';
import { aimsOf } from './aims.js';
import { closingDay } from './lessons.js';
import { recordOf } from './polity/state.js';

export const promiseDeadline = w => closingDay(w) || 0;
export const promiseReward = 6, promisePenalty = 9;

const metrics = {
  grain: ['grain in reserve', w => w.grain],
  coins: ['coins in the treasury', w => w.treasury],
  homes: ['private buildings completed', w => w.stats.privateBuildings],
  works: ['public works completed', w => w.stats.publicBuildings],
  sold: ['goods exported', w => Object.values(w.settlement.exported).reduce((a,b) => a+b,0)],
  received: ['grain imported', w => w.stats.imported],
  distributed: ['grain distributed by order', w => w.stats.grainLedger.releases],
  aided: ['grain sent away as aid, levies or exports', w => w.stats.grainExported],
  people: ['common household support', w => w.factions.find(f => f.id === 'people').support],
  council: ['landed council support', w => w.factions.find(f => f.id === 'landowners').support],
  health: ['town health', w => w.health],
  fed: ['percent of households fed', foodSummary],
  population: ['residents', w => w.population],
};
export const mandates = {
  colony: ['Who eats first at the Tiber mouth?', ['Supply Rome','aided',600,'grain',2500], ['Feed the port','distributed',900,'fed',95]],
  harbor: ['What will the harbour earn?', ['A commercial quay','sold',250,'coins',6000], ['An assured supply','received',3500,'fed',95]],
  'wartime-218': ['A port at war', ['Honour requisitions','aided',600,'grain',1500], ['Protect the porters','distributed',800,'health',65]],
  'cosa-218': ['How much can Cosa spare?', ['Stand by Rome','aided',400,'population',600], ['Keep the farms occupied','homes',3,'fed',93]],
  'tarracina-329': ['Who can live on two iugera?', ['Keep the smallholders fed','distributed',600,'fed',92], ['Make the beach pay','received',700,'coins',2750]],
  'fregellae-328': ['What will hold the Liris?', ['Fill the settlement','homes',3,'population',500], ['Provision the watch','grain',3800,'council',60]],
  'fregellae-209': ['Whose crossing is the Liris?', ['Fund the public roads','works',14,'council',65], ['Settle new households','homes',3,'people',65]],
  'sicily-agyrium': ['The tithe and the hungry', ['Keep a reserve','grain',5000,'coins',7500], ['Relieve the poorest','distributed',1200,'people',70]],
  'alba-fucens-303': ['Winter in the mountains', ['Provision the heights','grain',4500,'health',65], ['Expand the settlement','works',12,'population',675]],
  'paestum-273': ['The coast and the marshes', ['Safer quarters','health',75,'fed',93], ['Profit from the coast','sold',250,'coins',5500]],
  'placentia-218': ['A colony under pressure', ['Keep the roads supplied','received',1200,'grain',2500], ['Keep settlers at home','population',620,'health',65]],
  'brundisium-244': ['The Adriatic crossing', ['Load the merchants','sold',400,'coins',5000], ['Secure the return cargo','received',2000,'grain',4000]],
  'aquileia-181': ['A new frontier market', ['Attract households','homes',4,'population',625], ['Establish trade','sold',300,'received',1000]],
  'tarraco-218': ['The Scipios need supplies', ['Supply the expedition','aided',500,'received',1200], ['Protect the depot','grain',5000,'fed',90]],
  'puteoli-194': ['A port for whom?', ['Build up the quay','works',16,'received',1500], ['Reward merchants','sold',350,'council',65]],
  'carteia-171': ['Who prospers from the fish trade?', ['Share the proceeds','distributed',800,'people',70], ['Build a trading house','sold',300,'coins',4500]],
  'narbo-118': ['A market on the Domitian road', ['Provision travellers','grain',5000,'works',14], ['Back the exporters','sold',350,'coins',6000]],
  'corinth-44': ['Rebuilding Corinth', ['Restore public life','works',18,'people',65], ['Reopen commerce','sold',400,'population',650]],
  'carthage-122': ['A lasting foundation', ['Plant a community','homes',4,'fed',95], ['Secure the treasury','coins',7000,'grain',4000]],
  'palma-123': ['An island dependent on ships', ['Stockpile imports','received',2200,'grain',3500], ['Pay for the crossings','sold',300,'coins',5000]],
  'sinope-45': ['The Black Sea trade', ['Supply the coast','sold',350,'grain',4200], ['Feed the harbour','distributed',900,'health',70]],
  'lugdunum-43': ['A city at the confluence', ['Settle both banks','homes',4,'works',15], ['Broker river trade','sold',300,'received',1800]],
  'luna-177': ['The plain under the hills', ['Settle the lots','homes',4,'grain',4500], ['Open the harbour','works',14,'received',1200]],
  'copia-193': ['A third of the land lies empty', ['Bring people in','population',640,'fed',93], ['Bring it under the plough','grain',5000,'sold',300]],
  'turris-41': ['Whose corn is it?', ['Fill the barns','grain',4500,'fed',92], ['Load the ships','sold',300,'received',1200]],
  'buthrotum-43': ['Two peoples, one channel', ['Share the town','people',65,'council',60], ['Work the water','sold',300,'works',14]],
  'aleria-81': ['Soldiers with ploughs', ['Settle the lots','homes',4,'grain',4500], ['Open the river port','sold',300,'works',14]],
  'equestris-45': ['A lot for every rider', ['Settle the lots','homes',4,'grain',4500], ['Trade across the lake','sold',300,'works',14]],
  'muranum-132': ['A bed, a mule and a loaf', ['Settle the lots','homes',4,'grain',4200], ['Serve the road','sold',260,'works',12]],
};

/** The question of a town and its two ways: a governed town’s are those of its own year (aims.js), unless its house once gave its word on the older ones. */
export const mandateOf = w => w.constitution && !w.promise?.pledge ? aimsOf(recordOf(w).id) : mandates[w.options.scenario];
export function pledgeStatus(w, choice) {
  const values = w.promise?.pledge === choice ? w.promise.values : null;
  const path = mandateOf(w)?.[choice];
  if (!path || ![1,2].includes(choice)) return null;
  const [name, a, x, b, y] = path;
  const targets = [[a,x],[b,y]].map(([key,target], i) => {
    const [label,read] = metrics[key];
    return {label,target,value:values?.[i] ?? read(w)};
  });
  return {name,targets,kept:targets.every(t => t.value >= t.target)};
}
