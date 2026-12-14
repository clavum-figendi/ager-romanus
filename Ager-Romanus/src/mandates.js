// Local objectives use the same client-side progress record as campaign milestones.
// A pledge is judged at the term boundary, so an early surplus alone cannot win it.
import { foodSummary, escapeHTML as e } from './view.js';
import { ico } from './icons.js';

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
};

export function pledgeStatus(w, choice) {
  const path = mandates[w.options.scenario]?.[choice];
  if (!path || ![1,2].includes(choice)) return null;
  const [name, a, x, b, y] = path;
  const targets = [[a,x],[b,y]].map(([key,target]) => {
    const [label,read] = metrics[key];
    return {label,target,value:read(w)};
  });
  return {name,targets,kept:targets.every(t => t.value >= t.target)};
}

export function pledgePanel(w, record, deadline) {
  const mandate = mandates[w.options.scenario];
  if (!mandate || !w.settlement || w.options.information === 'strict') return '';
  const ended = w.day > deadline, chosen = record.pledge;
  if (!chosen && ended) return '';
  const paths = (chosen ? [chosen] : [1,2]).map(choice => {
    const status = ended ? record.verdict : pledgeStatus(w, choice);
    if (!status) return '';
    const targets = status.targets.map(t => `<li>${ico(t.value >= t.target ? 'check' : 'target',18)} ${t.value.toLocaleString('en')} of ${t.target.toLocaleString('en')} ${e(t.label)}</li>`).join('');
    return `<article><strong>${e(status.name)}</strong><ul>${targets}</ul>${chosen ? '<b>' + (ended ? status.kept ? 'Promise kept' : 'Promise broken' : status.kept ? 'On course' : 'Still to do') + '</b>' : '<button class="secondary" data-pledge="' + choice + '">Make this promise</button>'}</article>`;
  });
  return `<h3>${e(mandate[0])}</h3><p>${chosen ? 'Your public promise is judged at the end of your term.' : 'Choose one additional objective for this campaign. Both targets must hold at the end. The choice is final.'}</p><div class="pledges">${paths.join('')}</div>`;
}
