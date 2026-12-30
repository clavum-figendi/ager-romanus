// Advisors' reading of the town: each note interprets live figures with the rule behind
// them and points at the screen where the player can act. Read-only presentation.
import { tally } from './number-words.js';
import { officeAdvice } from './office-advice.js';
import { getBuildings } from './content.js';
import { cropOutlook } from './climate.js';
import { foodSummary } from './view.js';
import { roomAdvice } from './town-feedback.js';
import { harvestDayOf } from './living.js';
import { COMITIA_COST } from './republican-governance.js';
import { hunger, lowest } from './polity-ui.js';
import { talk } from './polity/regard.js';
import { PURPOSES } from './polity/purposes.js';
import { dayLabel } from './view.js';

const months = n => (n >= 24 ? `${tally(Math.floor(n / 12), 'years')}` : `${n} month${n === 1 ? '' : 's'}`);

const TONES = { bad: 0, warn: 1, good: 2 }, ranked = notes => notes.sort((a, b) => TONES[a.tone] - TONES[b.tone]);
/** Under a constitution nobody orders bread or money out alone: the notes say what is wrong and which decree would mend it. */
function townNotes(w) {
  const notes = officeAdvice(w), food = hunger(w), chest = lowest(w);
  const add = (tone, icon, title, text, action) => notes.push({ tone, icon, title, text, action });
  if (food.short) add('bad', 'bread', 'Some go hungry', food.text, { panel: 'books', label: 'Accounts & stores' });
  if (chest.low < 0) add('bad', 'coin', 'The chest will not last', `More goes out each month than comes in. At this rate it is empty on ${dayLabel(w, chest.day)}.`, { panel: 'books', label: 'Accounts & stores' });
  for (const t of talk(w).filter(t => t.value < t.plain).slice(0, 4)) add(t.value < 35 ? 'bad' : 'warn', 'council', t.name, t.text, { panel: 'government', label: t.purpose ? PURPOSES[t.purpose].name : 'Who decides' });
  return ranked(notes);
}
/** Notes ranked by urgency (bad, warn, then good), each with an icon, a reading and an action. */
export function advisorNotes(w) {
  if (w.constitution) return townNotes(w);
  const defs = getBuildings(w), tiles = w.map.tiles, notes = officeAdvice(w);
  const add = (tone, icon, title, text, action) => notes.push({ tone, icon, title, text, action });
  const role = t => defs[t.building?.type]?.role;
  const publicWorks = tiles.filter(t => t.owner !== 'private' && t.building?.progress === 100);
  const upkeep = 8 + publicWorks.length * 3 + Math.floor(tiles.filter(t => t.road).length / 8);

  const reserve = Math.floor(w.grain / Math.max(1, w.population * 3)), food = foodSummary(w);
  if (food < 80) add('bad', 'bread', 'Households are going hungry', `Only ${food}% of households can buy enough food. Distribute public grain, open rations, or import from a neighbour before hunger turns to sickness and flight.`, { panel: 'economy', label: 'Accounts' });
  if (reserve < 2) add('bad', 'grain', 'The granary is nearly empty', `The public reserve would feed the town for less than ${months(Math.max(1, reserve))}. A single poor harvest or blockade would leave nothing to distribute. Buy grain while prices are calm.`, { panel: 'region', label: 'Buy grain' });
  else if (reserve < 6) add('warn', 'grain', 'A thin reserve', `${w.grain.toLocaleString('en')} grain would feed every resident for about ${months(reserve)} if the market failed. Advisors like at least six months in hand before the harvest.`, { panel: 'region', label: 'Buy grain' });
  else add('good', 'grain', 'The reserve is sound', `${w.grain.toLocaleString('en')} grain would feed the town for about ${months(reserve)}: room to answer a bad season or a dilectus.`, { panel: 'economy', label: 'Accounts' });

  if (w.price > 180) add('bad', 'amphora', 'Grain is dear', `Market grain costs ${(w.price / 100).toFixed(2)} times its usual price. Poor households cannot afford a full ration and borrow; a public distribution or imports bring the price down.`, { panel: 'economy', label: 'Distribute' });
  else if (w.price > 130) add('warn', 'amphora', 'Grain prices are rising', `Grain sells at ${(w.price / 100).toFixed(2)} times the usual price, set by private stocks against the town’s demand. The poorest households feel it first.`, { panel: 'people', label: 'Households' });
  const crop = w.content.crops?.grain, untilHarvest = crop ? (harvestDayOf(w, crop, 'grain') - (w.day % 360) + 360) % 360 || 360 : null;
  if (untilHarvest !== null && (w.weather === 'dry' || (!w.settlement && w.harvestForecast < 85))) add('warn', 'drought', 'A poor harvest is coming', `Farmers expect ${cropOutlook(w)}% of the crop this country usually gives, in ${tally(untilHarvest, 'days')}. Prices will rise; import or conserve early while neighbours still have grain to sell.`, { panel: 'economy', label: 'Grain outlook' });

  const covered = Math.floor(w.treasury / upkeep);
  if (covered < 3) add('bad', 'coin', 'Upkeep will soon go unpaid', `Upkeep is ${tally(upkeep, 'coins')} a month (8 base, 3 for each public work, 1 per 8 street parcels). The treasury covers ${months(covered)}; unpaid, every work loses 2% condition a month and closes at 25%.`, { panel: 'economy', label: 'Accounts' });
  else if (covered < 12) add('warn', 'coin', 'Watch the treasury', `The treasury covers ${months(covered)} of upkeep at ${tally(upkeep, 'coins')} a month. New works each add 3 coins; taxes and fees must keep pace.`, { panel: 'economy', label: 'Accounts' });

  if (w.population > w.housing) add('warn', 'housing', 'The town is overcrowded', `${tally(w.population.toLocaleString('en'), 'people')} share room for ${w.housing.toLocaleString('en')}. ${roomAdvice(w)}`, { overlay: 'access', label: 'Street access' });
  else if (w.housing - w.population < w.population / 20) add('warn', 'housing', 'Little room to grow', `Only ${(w.housing - w.population).toLocaleString('en')} places are free. ${roomAdvice(w)}`, { overlay: 'access', label: 'Street access' });

  // The comitia at Rome: an invitation to act while the voters have not yet left.
  const comitia = w.governance?.comitia;
  if (comitia?.status === 'announced' && !comitia.funded) add('warn', 'laurel', 'Comitia called at Rome', `Roman citizens set out for the consular elections in ${tally(comitia.depart - w.day, 'days')}. Paying the poorer voters' journey sends half as many again; if the town's voters carry enough weight, the new consuls lighten its dilectus.`, { command: 'comitia', label: `Pay the journey · ${tally(COMITIA_COST, 'coins')}` });

  const health = Math.round(w.cohorts.reduce((s, c) => s + c.health * c.count, 0) / Math.max(1, w.cohorts.reduce((s, c) => s + c.count, 0)));
  const wells = publicWorks.filter(t => ['well', 'cistern'].includes(role(t)) && t.building.condition >= 25).length;
  if (!wells) add('bad', 'well', 'No working well', `Without fresh water households lose 2 health a month instead of gaining 1, and fires and disasters strike harder. A well near the houses is the first work of any colony.`, { panel: 'resources', label: 'Works' });
  else if (health < 70) add('warn', 'health', 'Sickness is spreading', `Average health is ${health}%. Hunger and crowding drive it down; wells, somebody to nurse the sick and full bellies bring it back.`, { panel: 'people', label: 'Households' });

  const worn = publicWorks.filter(t => t.building.condition < 60).length;
  if (worn) add(worn > 2 ? 'warn' : 'good', 'tools', `${worn} public work${worn === 1 ? ' is' : 's are'} wearing out`, 'Condition recovers 2% each month the upkeep is paid. Works below 25% stop serving the town until repaired.', { panel: 'economy', label: 'Maintenance' });


  if (w.labor < 24) add('warn', 'people', 'Few free hands', `${w.labor} workers are free. Construction crews of six and worksite crews draw on the same pool, so new projects will crawl until levies return or the town grows.`, { panel: 'people', label: 'Households' });

  return ranked(notes);
}
