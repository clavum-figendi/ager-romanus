// Roman census classes, derived each time from a household group's property; nothing is stored.
// Thresholds follow Livy 1.43 (asses: 100,000 / 75,000 / 50,000 / 25,000 / 11,000), scaled 1:250 to
// game coins. Equestrian centuries need free birth and a higher rating. Century counts are the
// "Servian" comitia centuriata (193 centuries). Turnout is the share of households sending their head
// to vote at Rome: men of property with friends there went; the poorest rarely could, and their
// single century almost never voted before the result was settled.
import { HOUSEHOLD, inCoins } from './measures.js';
export const CENSUS_CLASSES = Object.freeze([
  { id: 'equites', name: 'Equites', min: 1000, centuries: 18, turnoutBp: 7000, weight: 6 },
  { id: 'prima', name: 'First class', min: 400, centuries: 80, turnoutBp: 5000, weight: 4 },
  { id: 'secunda', name: 'Second class', min: 300, centuries: 20, turnoutBp: 3000, weight: 2 },
  { id: 'tertia', name: 'Third class', min: 200, centuries: 20, turnoutBp: 1500, weight: 1 },
  { id: 'quarta', name: 'Fourth class', min: 100, centuries: 20, turnoutBp: 800, weight: 1 },
  { id: 'quinta', name: 'Fifth class', min: 44, centuries: 30, turnoutBp: 400, weight: 1 },
  { id: 'proletarii', name: 'Proletarii (capite censi)', min: 0, centuries: 1, turnoutBp: 100, weight: 0 }
].map(Object.freeze));
/** Livy’s ratings in asses, for campaigns that reckon by the one table of money (measures.js): what a whole household owns, at twenty-five asses a coin. The horsemen’s rating is inferred. */
const ASSES = Object.freeze({ equites: 250000, prima: 100000, secunda: 75000, tertia: 50000, quarta: 25000, quinta: 11000, proletarii: 0 });
/** Coins of assessed value per unit of estate area at full soil quality. */
const LAND_COINS = 30;
/** Only Roman citizens are enrolled; Latins, allies, provincials and the enslaved are not. */
export const romanCitizens = g => g.citizenship === 'roman' && g.legalCondition !== 'enslaved' && g.count > 0;
/** Assessed property per household: cash plus owned estates. */
export function censusRating(w, g) {
  let land = 0;
  for (const t of w.society.tenures) if (t.owner === g.id) { const e = w.estates.find(x => x.id === t.estate); land += e.area * e.soil; }
  return Math.floor((g.wealth + Math.floor(land * LAND_COINS / 100)) / g.count);
}
export function censusClass(w, g) {
  if (!romanCitizens(g)) return null;
  const r = censusRating(w, g) * (w.constitution ? HOUSEHOLD : 1);
  return CENSUS_CLASSES.find(c => r >= (w.constitution ? inCoins(ASSES[c.id]) : c.min) && (c.id !== 'equites' || g.legalCondition === 'freeborn'));
}
