// What a decree may be for. `wanted` says how each interest looks on it before anyone has spoken; `need` how much the town
// needs it today, 0 to 25; `works` the kinds of building a works decree covers. All amounts are game values.
import { waterOf } from '../water-measure.js';
import { builtTiles, functioning } from '../built.js';
import { getBuildings, roleTable } from '../content.js';
import { yearNow } from './state.js';

const standing = (w, roles) => { const table = roleTable(w); let n = 0; for (const t of builtTiles(w)) if (roles.includes(table.get(t.building.type)) && functioning(t)) n++; return n; };
const poorFood = w => { const gs = w.society.groups.filter(g => g.cohort < 2 && g.count); return gs.length ? Math.floor(gs.reduce((n, g) => n + g.food * g.count, 0) / gs.reduce((n, g) => n + g.count, 0)) : 100; };
/** How many people one public well or cistern serves: a game value. */
export const WELL_SERVES = 160;
export const sources = w => standing(w, ['well', 'cistern']);
/** Within how many days of it a town notices by itself that bread will run short, and how long it remembers having been shown. */
const NOTICED = 20, REMEMBERED = 240;
/** How the coming gap in the bread presses on the council, 0 to 25: early if somebody has laid the reckoning before it, and otherwise when everybody can see the bottom of the jars. */
const pressing = w => { const { gap, shown } = w.constitution; return gap && (gap.day - w.day <= NOTICED || shown !== null && w.day - shown <= REMEMBERED) ? gap.press : 0; };
const lowReserve = w => w.grain < w.population * 4;
// The Liris watch draws public rations even when private stores cover all
// household needs. In war, let officers propose buying local surplus at the
// usual reserve threshold. They still need a vote, money and willing sellers.
export const provisioningWatch = w => w.constitution?.id === 'fregellae-328' && w.living?.war && w.price < 160 && lowReserve(w);
function stockNeed(w) {
  if (w.price >= 160) return 0;
  if (provisioningWatch(w)) return 22;
  return pressing(w) ? 18 : 0;
}
/** Another well for so many people who have no water near. */
const thirst = w => Math.ceil(w.population * (100 - waterOf(w).share) / 100 / WELL_SERVES) * 8;
const p = (affair, name, text, budget, days, wanted, more = {}) => Object.freeze({ affair, name, text, budget, grain: 0, days, wanted, need: () => 0, works: null, ...more });
export const PURPOSES = Object.freeze({
  running: p('spend', 'Running costs', 'Repairs, clerks, carriers and messengers for the year.', 300, 360, { landed: 4, traders: 4 }, { need: () => 12 }),
  seed: p('spend', 'Seed on loan', 'Grain from the store to families without a harvest, returned with a tenth after the next one.', 40, 120, { new: 20, smallholders: 16, tenants: 12, landed: -6, old: -8, traders: -4 }, { grain: 300, need: w => w.country.some(d => d.grain < sumHouseholds(d) * 4) ? 15 : 0 }),
  store: p('spend', 'Open the public store', 'A stated amount for those on a list, at the ordinary price, until a set day. What they pay comes back to the chest.', 60, 90, { labourers: 22, tenants: 14, smallholders: 8, freed: 10, landed: -10, traders: -12 }, { grain: 400, need: w => poorFood(w) < 60 ? 25 : poorFood(w) < 80 ? 14 : 0 }),
  stock: p('spend', 'Lay in part of the harvest', 'Grain bought from the farms and estates while it is cheap, and put under the town’s seal for the winter.', 500, 210, { labourers: 14, tenants: 10, smallholders: 6, women: 8, landed: -6, traders: -12 }, { need: stockNeed }),
  embassy: p('spend', 'Envoys', 'Two councillors, their mules and their lodging.', 90, 90, { landed: 8, veterans: 4 }),
  relief: p('spend', 'Relief for debtors', 'The chest pays part of what poor households owe.', 180, 60, { smallholders: 14, tenants: 14, labourers: 12, landed: -14 }),
  water: p('works', 'Wells and cisterns', 'By contract: drawing, price, sureties, half in advance, sworn inspection.', 260, 240, { new: 14, labourers: 8, women: 12, smallholders: 6, old: -4 }, { works: ['well', 'cistern', 'aqueduct', 'baths'], need: thirst }),
  streets: p('works', 'Streets and bridges', 'Paving, drains and crossings.', 140, 240, { traders: 12, smallholders: 6, tenants: 4 }, { works: ['road', 'bridge'], need: () => 6 }),
  trade: p('works', 'Market and stores', 'Stalls, store-houses and landing places.', 380, 300, { traders: 16, landed: 8, freed: 8, labourers: 4 }, { works: ['market', 'macellum', 'granary', 'landing', 'harbor', 'emporium', 'shipyard', 'warehouse', 'fishery'], need: w => !standing(w, ['market', 'macellum']) || !standing(w, ['granary']) ? 22 : 0 }),
  walls: p('works', 'Walls and towers', 'Stone or earth, and a place to stand on it.', 420, 300, { veterans: 14, old: 8, landed: 4, soldiers: 14, labourers: -2 }, { works: ['wall', 'tower', 'barracks', 'firewatch'], need: w => w.settlement.world.threats.length ? 24 : w.living.war && !standing(w, ['wall', 'tower']) ? 16 : 0 }),
  temple: p('works', 'Temples and public halls', 'A house for a god or for the town’s business.', 520, 360, { women: 12, landed: 8, veterans: 4, labourers: 4, traders: -4 }, { works: ['temple', 'forum', 'basilica', 'curia', 'comitium', 'theatre', 'shrine', 'monument', 'necropolis'], need: w => standing(w, ['temple']) ? 0 : 14 }),
  yards: p('works', 'Public yards and pits', 'Woodcutters and quarrymen paid by the month, so that the town and those who build houses have timber and stone. Or one pit, workshop or shop that the town builds.', 240, 360, { landed: 6, labourers: 10, traders: 8, new: 8, tenants: 4 }, { works: null, need: w => w.timber < 40 || w.stone < 40 ? 16 : 0 }),
  plots: p('lease', 'Mark out plots', 'Surveyors, stones and a list of names.', 120, 180, { new: 24, veterans: 14, tenants: 10, labourers: 10, old: -18, landed: -12 }, { need: w => w.country.some(d => d.households.waiting > 0) ? 14 : 0 }),
  rents: p('lease', 'Let the public land', 'Pasture and lots at a yearly rent, five years at most.', 20, 360, { landed: 10, old: 6, traders: 6, tenants: -4 }, { need: () => 12 }),
  measures: p('market', 'Stalls and measures', 'One set of measures, a fee for each stall, and somebody to look at the scales.', 60, 360, { labourers: 8, smallholders: 8, traders: -4 }, { need: () => 8 }),
  purchase: p('market', 'Buy grain abroad', 'A dealer is sent to a neighbour or over the sea with the town’s money.', 380, 120, { labourers: 12, tenants: 8, traders: 8, landed: -8 }, { need: w => pressing(w) || (poorFood(w) < 75 ? 18 : lowReserve(w) ? 10 : 0) }),
  dealers: p('market', 'Free grain ships from dues', 'Whoever brings grain pays nothing at the landing or the gate, and is unloaded first, for a year. Dealers come sooner, and more of them.', 60, 360, { traders: 14, labourers: 12, tenants: 8, freed: 8, women: 6, landed: -14, old: -6 }, { need: w => pressing(w) }),
  levy: p('tax', 'A special levy', 'Once, by property, for a stated purpose.', 0, 60, { labourers: 4, landed: -20, traders: -14, smallholders: -10, old: -8, new: -8 }, { need: w => w.treasury < 150 ? 25 : w.treasury < 500 ? 12 : 0 }),
  strike: p('coin', 'Strike bronze', 'In whose name, and how light?', 80, 120, { traders: 10, landed: 4, veterans: 4 }),
  contingent: p('levy', 'The town’s contingent', 'Men, a commander and a paymaster.', 200, 200, { veterans: 4, landed: 0, smallholders: -10, tenants: -6 }, { grain: 200, need: () => 20 }),
  watch: p('alarm', 'Call men to arms', 'Men on the wall and the gates until the danger has passed.', 120, 90, { veterans: 14, soldiers: 14, landed: 8, labourers: -4, tenants: -4 }, { need: w => w.settlement.world.threats.length ? 25 : 0 }),
  treaty: p('foreign', 'Envoys to a neighbour', 'To ask, to warn, or to bind.', 120, 180, { traders: 8, landed: 4, veterans: 2 }),
  suits: p('justice', 'Hear lawsuits', 'The magistrate sits in the forum.', 0, 360, { smallholders: 4, landed: 4 }),
  charge: p('capital', 'Bring a charge', 'Announced four times, then thirty days before judgement.', 0, 90, {}),
  poll: p('elections', 'Hold the vote', 'The assembly is called for a day fit for business.', 0, 60, {}),
  roll: p('census', 'Draw up the roll', 'Households, property, and who sits in the council.', 40, 90, { new: 10, old: -4, landed: 4 }),
  hold: p('admission', 'Ask Rome to send the next families later', 'No new families for a year, so that those who are here can eat. The list is not lost.', 40, 60, { landed: 8, old: 14, smallholders: 4, labourers: 4, new: -16, traders: -8 }, { need: w => w.constitution.arrivals.town + w.constitution.arrivals.country > 0 && w.day > w.constitution.held ? Math.trunc(pressing(w) * 2 / 3) : 0 }),
  settlers: p('admission', 'Ask for settlers', 'Envoys to the senate with a request for new households.', 90, 300, { new: 8, landed: -4, smallholders: 2, traders: 8, old: -6 }, { need: w => w.population < w.housing / 2 ? 18 : 0 }),
  feast: p('rites', 'A public festival', 'Victims, bread and three days without work.', 120, 90, { women: 12, labourers: 12, tenants: 8, freed: 8, landed: -2 }, { grain: 120, need: w => w.day - w.lastFestival > 330 ? 14 : 0 }),
  vow: p('rites', 'A vow or a dedication', 'Words, cost, debtor, witness and the day it falls due.', 300, 360, { women: 10, veterans: 8, landed: 2 }),
});
const sumHouseholds = d => Object.values(d.households).reduce((a, b) => a + b, 0);
export const purposesOf = affair => Object.keys(PURPOSES).filter(id => PURPOSES[id].affair === affair);
/** The purpose a building falls under. */
export function purposeOfWork(w, type) { const role = roleTable(w).get(type) ?? type; return Object.keys(PURPOSES).find(id => PURPOSES[id].works?.includes(role)) ?? 'yards'; }
/** The kinds of building a decree may be spent on, or null where it is for something else. The yards take whatever no other purpose names: pits, quarries, workshops and shops. */
export const worksOf = (w, purpose) => PURPOSES[purpose].affair !== 'works' ? null : PURPOSES[purpose].works ?? [...new Set(Object.values(getBuildings(w)).filter(d => d.placeable && purposeOfWork(w, d.role) === purpose).map(d => d.role))];
export { poorFood, standing, sumHouseholds, yearNow };
