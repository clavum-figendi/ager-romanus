// Founding a colony (deductio). The three commissioners for leading out the colony settle its
// charter, how the surveyors orient the grid, and whether to wait for favourable auspices before
// the founding furrow is ploughed. Applied once, at creation, to the new-foundation scenario.
// Charters follow the colonies of the 190s and 180s BCE: Roman citizen colonies of about 300
// families with small allotments (Livy 34.45; 6 iugera at Potentia and Pisaurum, 39.44), and Latin colonies with larger lots and a class of richer
// colonists (Livy 35.9 and 35.40 give 20 and 40 iugera at Copia, 15 and 30 at Vibo). The
// numbers below are scaled to the game's town of about 480 people.
import { roll, clamp } from './kernel.js';

const FOUNDING_SCENARIO = 'generated-colony';
export const CHARTERS = Object.freeze({
  citizen: Object.freeze({ name: 'Roman citizen colony', counts: [130, 300, 30, 20], smallLot: 5, largeLot: 9, landedEvery: 5, status: 'Roman citizen colonists', support: { people: 8, landowners: -4, priests: 0 } }),
  latin: Object.freeze({ name: 'Latin colony', counts: [200, 180, 50, 50], smallLot: 12, largeLot: 20, landedEvery: 4, status: 'Latin colonists', support: { people: -4, landowners: 10, priests: 0 } }),
});
export const RITES = Object.freeze({
  terrain: Object.freeze({ name: 'Follow the land', soil: 4, priests: 0 }),
  cardinal: Object.freeze({ name: 'Orient to the heavens', soil: 0, priests: 8 }),
});
const AUSPICES = Object.freeze({ proceed: 'Found today', wait: 'Wait for clear signs' });
const KEYS = ['charter', 'rite', 'auspices'];

/** Throws unless `founding` is a well-formed choice for the new-foundation scenario. */
export function validateFounding(options) {
  if (!Object.hasOwn(options, 'founding')) return;
  const f = options.founding;
  if (!f || typeof f !== 'object' || Array.isArray(f) || Object.keys(f).length !== 3 || !KEYS.every(k => Object.hasOwn(f, k))
    || !Object.hasOwn(CHARTERS, f.charter) || !Object.hasOwn(RITES, f.rite) || !Object.hasOwn(AUSPICES, f.auspices)) throw new Error('Unknown founding');
  if ((options.scenario ?? 'colony') !== FOUNDING_SCENARIO) throw new Error('Only a new foundation can be founded');
}

/** Whether the birds favour founding today (fixed by the seed, so waiting is a real choice). */
export const auspicesFavourable = w => roll(w, 'auspices', 0, 100) >= 35;

/** Applies the founding choices to a world under creation, before estates become tenures. */
export function applyFounding(w, founding) {
  const charter = CHARTERS[founding.charter], rite = RITES[founding.rite], support = { ...charter.support };
  charter.counts.forEach((n, i) => { w.cohorts[i].count = n; });
  w.cohorts[1].status = charter.status; w.cohorts[0].name = 'Landless households';
  w.population = charter.counts.reduce((s, n) => s + n, 0);
  for (const e of w.estates) {
    const landed = e.id % charter.landedEvery === charter.landedEvery - 1;
    e.owner = landed ? 3 : 1; e.area = landed ? charter.largeLot : charter.smallLot + e.id % 3; e.soil = Math.min(100, e.soil + rite.soil);
  }
  support.priests += rite.priests;
  if (founding.auspices === 'wait') { w.grain -= 300; support.priests += 6; support.people -= 4; }
  else support.priests += auspicesFavourable(w) ? 2 : -8;
  for (const f of w.factions) f.support = clamp(f.support + support[f.id], 0, 100);
}
