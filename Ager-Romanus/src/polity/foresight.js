// What a careful steward can reckon today: how many mouths there will be, what the jars, estates and farms hold, and in
// which month it runs out. He counts on an ordinary crop, and on no ship that has not been sent for. Nothing here is
// rolled, and nothing is known to him that a man with a tablet could not find out: he asks what was carried in at the
// last harvest, he does not see the next one.
import { cropOutlook } from '../climate.js';
import { YEAR, fit } from './state.js';
import { arrivingIn, MARKET_DAYS, spareOf, worked } from './country.js';
import { districtYield, harvestDay } from './fields.js';
import { sumHouseholds } from './purposes.js';

const MONTH = 30, AHEAD = 20, EATS = 3, PER_HOUSEHOLD = 4;
/** What the estates round the town bring in, before there is a harvest to go by. */
const FIRST_CROP = 9000;
/** A month in which so much of the bread is lacking, in the hundred, is a hungry one. */
const HUNGRY = 15;
const stocks = w => ({ jars: w.cohorts.reduce((n, c) => n + c.inventory, 0), estates: w.estates.reduce((n, e) => n + Math.max(0, e.grain - e.seed), 0), farms: w.country.reduce((n, d) => n + d.grain, 0), store: w.grain });
/** The crop of the estates in a year of so many hundredths. */
function estateCrop(w, outlook) { const last = w.stats.harvestHistory.at(-1); return last ? Math.floor(last.quantity * outlook / Math.max(1, Math.round(last.forecast * cropOutlook(w) / Math.max(1, w.harvestForecast)))) : Math.floor(FIRST_CROP * outlook / 100); }
/**
 * Month by month to the harvest after next: `day` when bread begins to run short (null when it does not), `lacking` until the
 * harvest that ends it, `mouths` in town and `homes` on the land by then, and what is `held` today.
 */
export function foresight(w) {
  const held = stocks(w), farms = w.country.map(d => ({ d, grain: d.grain, homes: sumHouseholds(d) })), a = { ...w.constitution.arrivals }; let stock = held.estates + held.jars, people = w.population, day = null, lacking = 0, mouths = people, homes = 0, relief = null;
  for (let m = 1; m <= AHEAD; m++) {
    const at = w.day + m * MONTH, before = at - MONTH, reaped = Math.floor((at - harvestDay(w)) / YEAR) > Math.floor((before - harvestDay(w)) / YEAR);
    if (reaped) {
      if (day !== null) { relief = at; break; }
      const outlook = Math.floor(at / YEAR) === Math.floor(w.day / YEAR) ? cropOutlook(w) : 100; stock += estateCrop(w, outlook);
      for (const f of farms) f.grain += Math.floor(worked(f.d) * f.homes / Math.max(1, sumHouseholds(f.d)) * outlook * districtYield(w, f.d, 100) / 10000);
    }
    const come = arrivingIn(w, a, at); a.town -= come.town; a.country -= come.land; people += come.town * PER_HOUSEHOLD;
    let sold = 0; const need = people * EATS;
    for (const f of farms) { f.homes += come.land / farms.length; f.grain -= Math.min(f.grain, f.homes * EATS); for (let i = 0; i < MARKET_DAYS && sold < need; i++) { const q = Math.min(need - sold, spareOf(f.d, f.grain, f.homes)); f.grain -= q; sold += q; } }
    const eaten = Math.min(stock, need - sold); stock -= eaten; const missing = need - sold - eaten;
    if (missing * 100 > need * HUNGRY) { day ??= before; lacking += missing; }
    if (day === null || lacking) { mouths = people; homes = farms.reduce((n, f) => n + f.homes, 0); }
  }
  return { day, lacking: Math.floor(lacking), mouths: Math.floor(mouths), homes: Math.floor(homes), held, relief };
}
/** The reckoning of the month, kept with the campaign: everybody who can count sees the same figures. `press` is how much it troubles a council, 0 to 25. */
export function reckon(w) { const f = foresight(w); w.constitution.gap = f.day === null ? null : { day: f.day, lacking: f.lacking, mouths: f.mouths, homes: f.homes, made: w.day, press: fit(8 + f.lacking * 20 / Math.max(1, w.population * 6), 8, 25) }; }
/** How long the steward wants to know of it beforehand. */
export const WARN = 180;
export function validateGap(w, must, record, int) { const { gap: g, held } = w.constitution; must(int(held, 0, 1e9) && (w.constitution.shown === null || int(w.constitution.shown, 0, w.day)), 'arrivals held'); if (g === null) return; record(g, 'day lacking mouths homes made press'); must(int(g.day, 0, 1e9) && int(g.lacking, 0, 1e9) && int(g.mouths, 0, 1e9) && int(g.homes, 0, 1e9) && int(g.made, 0, w.day) && int(g.press, 0, 25), 'gap'); }
