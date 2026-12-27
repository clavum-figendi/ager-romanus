import { civicEngine } from '../civic-engine.js';
// The country: farms and estates beyond the map, kept as districts with real numbers. Market days bring its people and
// its food to town; levies, raids and hunger are felt there first. A visit shows a district as it is; without one you
// have the bailiff's word.
import { tally } from '../number-words.js';
import { counted, roll } from '../kernel.js';
import { cropOutlook } from '../climate.js';
import { TOWNS } from '../towns.js';
import { YEAR, affairs, fit, recordOf, yearNow, you } from './state.js';
import { sumHouseholds } from './purposes.js';
import { divided } from './people.js';
import { openDecrees } from './decrees.js';
import { districtYield, harvestDay, reap, seedFields } from './fields.js';
import { garner } from './estate.js';

const PER_HOUSEHOLD = 4;
/** What the households of a district are, one and many. */
export const KINDS = Object.freeze({ voters: ['citizen farm', 'citizen farms'], settlers: ['new farm', 'new farms'], neighbours: ['older inhabitant', 'older inhabitants'], tenants: ['tenant', 'tenants'], estates: ['estate farm', 'estate farms'], waiting: ['family without a plot', 'families without a plot'] });
const NAMES = Object.freeze({
  cosa: [['The hill slopes', 0], ['The lagoon shore', 1], ['The near valley', 1], ['Val d’Oro', 1], ['The lower Albegna', 1], ['The road to Vulci', 2], ['The upper Albegna', 2], ['The far allotments', 2]],
  ostia: [['The river fields', 0], ['The salt pans', 0], ['The Laurentum road', 1], ['The pine wood', 1], ['The road to Rome', 1], ['The dune pastures', 1], ['Beyond the lagoon', 2], ['The Lavinium road', 2]],
});
/** The families of one group of the record, once its people are counted by the four. */
const families = g => Math.floor(g.count / PER_HOUSEHOLD);
const arriving = g => /^New settlers|^New families/.test(g.name);
export function seedCountry(w) {
  const rec = recordOf(w), out = rec.people.filter(g => g.lives === 'country'), place = w.geography?.placeId, clusters = TOWNS[w.options.scenario]?.landscape?.clusters ?? ['River farms', 'Hill farms', 'Plain farms', 'Road farms'];
  const names = NAMES[place] ?? clusters.flatMap((n, i) => [[n, i % 2], [`The far ${/^(Natiso|Trebia|Arar|Iberian)/.test(n) ? n : n.replace(/^./, x => x.toLowerCase())}`, 2]]).sort((a, b) => a[1] - b[1]);
  w.country = names.map(([name, days], id) => ({ id, name, daysFromTown: days, households: { voters: 0, settlers: 0, neighbours: 0, tenants: 0, estates: 0, waiting: 0 }, grain: 0, men: 0, debt: 0, mood: 55, lastSeen: 0 }));
  for (const g of out) {
    if (arriving(g)) { w.constitution.arrivals.country += families(g); continue; }
    const kind = g.votes ? 'voters' : 'neighbours';
    share(families(g), w.country.map(d => kind === 'neighbours' ? 1 + d.daysFromTown : 4 - d.daysFromTown)).forEach((n, i) => { w.country[i].households[kind] += n; });
  }
  for (const g of rec.people) if (g.lives === 'town' && arriving(g)) w.constitution.arrivals.town += families(g);
  // One farm in six belongs to somebody who lives elsewhere, and one family in eight pays rent. Both shares are invented.
  for (const d of w.country) { const v = d.households.voters; d.households.tenants = Math.floor(v / 8); d.households.estates = Math.floor(v / 12); d.households.voters = v - d.households.tenants - d.households.estates; d.grain = sumHouseholds(d) * 20; count(d); }
  seedFields(w);
}
const share = (n, weights) => { const all = weights.reduce((a, b) => a + b, 0) || 1, out = weights.map(x => Math.floor(n * x / all)); let rest = n - out.reduce((a, b) => a + b, 0); for (let i = 0; rest > 0; i = (i + 1) % out.length, rest--) out[i]++; return out; };
/** Men of an age to fight or reap: one from each household, less those away. */
const count = d => { d.men = sumHouseholds(d); };

/** Whether the reapers are about to start or are at work: whoever rides out now stays until the threshing floor is swept. */
export const reaping = w => { const left = harvestDay(w) - w.day % YEAR; return left >= 0 && left <= HARVEST_VISIT; };
const HARVEST_VISIT = 8;
/** How long a visit to a district takes, in parts of a day. */
export const visitParts = (w, d) => reaping(w) ? 8 : d.daysFromTown ? 4 : 2;
/** What the farms of a district bear in an ordinary year on ordinary ground: a new farm less than an old one, an estate more. Families without a plot sow nothing. */
export const worked = ({ households: h }) => (h.voters + h.tenants + h.neighbours) * 70 + h.estates * 105 + h.settlers * 58;
/** The crop comes in: by the ground of each field, the rain, the hands there were in the dry week, and how long the land has been worked. */
export function countryHarvest(w, ctx) {
  const outlook = cropOutlook(w); let owed = 0, own = 0; const watched = d => d.lastSeen > 0 && w.day - d.lastSeen <= HARVEST_VISIT;
  const away = w.constitution.muster?.away, help = w.constitution.reapers && w.day - w.constitution.reapers.day < 30 ? w.constitution.reapers : { own: 0, all: 0 };
  for (const d of w.country) {
    const h = d.households, luck = 90 + roll(w, 'district-harvest', w.day * 16 + d.id, 21), hands = Math.min(110, Math.max(30, 100 - Math.floor((away?.[d.id] ?? 0) * 100 / Math.max(1, d.men))) + help.all + (watched(d) ? 8 : 0)), ground = districtYield(w, d, hands);
    d.grain += Math.floor(worked(d) * outlook * luck * ground / 1000000);
    own += Math.floor(reap(w, d, hands) * (100 + help.own) / 100);
    if (watched(d)) { d.mood = fit(d.mood + 5, 0, 100); ctx.report('agriculture', `The floor is swept at ${d.name}`, `You were there when they carried the last sheaves in. There was one threshing floor and nobody quarrelled about the turns, and little was left lying in the fields. Bread for ${tally(breadMonths(d), 'months')}, and you have seen it with your own eyes.`, 'significant'); }
    // Ground that has been cleared and ploughed for two years bears like any other.
    if (w.day > 2 * YEAR && h.settlers) { const n = Math.ceil(h.settlers / 5); h.settlers -= n; h.voters += n; }
    if (d.debt && d.grain > sumHouseholds(d) * 30) { const q = Math.min(d.debt, Math.floor(d.grain / 8)); d.debt -= q; d.grain -= q; owed += q; }
  }
  if (own) garner(w, own, ctx);
  const back = Math.min(owed, w.constitution.seedOwed);
  if (back) { w.constitution.seedOwed -= back; w.grain += back; w.stats.grainLedger.imports += back; ctx.report('agriculture', 'Seed is returned', `${back} grain comes back to the store from the farms that borrowed it.`); }
  if (owed > back) w.cohorts[3].inventory += owed - back;
}
/** What each stratum would buy today if it could: bread for three months in the jar. */
export const wanted = w => w.cohorts.map(c => Math.max(0, c.count * 3 - c.inventory));
/** What a stratum buys of what is offered: as much as it wants and can pay for. Moves the grain, and returns what was bought and paid. */
export function buy(w, c, offered, want) { const q = Math.max(0, Math.min(offered, want, Math.floor(Math.max(0, c.wealth - c.count) * 100 / w.price))), cost = Math.ceil(q * w.price / 100); c.wealth -= cost; c.inventory += q; return { q, cost }; }
/** Market days in a month, near enough. */
export const MARKET_DAYS = 4;
/** What a district can spare on one market day: what it holds beyond four months’ bread, brought in slowly from far off. */
export const spareOf = (d, grain = d.grain, homes = sumHouseholds(d)) => Math.max(0, Math.floor((grain - homes * 12) / (12 + d.daysFromTown * 6)));
/** Every eighth day the near districts bring what they can spare. Households buy it in the open market, and what they pay goes first to what the farms owe. */
export function marketDay(w) {
  const shut = w.routes.every(r => r.closedUntil > w.day);
  const engine = civicEngine(w);
  if (engine) {
    const data = engine.ledger(2 + 3*w.cohorts.length + 4*w.country.length);
    let at = 2;
    for (const c of w.cohorts) { data[at++] = c.count; data[at++] = c.wealth; data[at++] = c.inventory; }
    for (const d of w.country) {
      data[at++] = d.grain; data[at++] = d.debt; data[at++] = sumHouseholds(d); data[at++] = d.daysFromTown;
    }
    engine.rules.civic_market(w.price, shut, w.cohorts.length);
    at = 2;
    for (const c of w.cohorts) { at++; c.wealth = data[at++]; c.inventory = data[at++]; }
    for (const d of w.country) { d.grain = data[at++]; d.debt = data[at++]; at += 2; }
    w.constitution.dealt = { day: w.day, country: data[0], dealers: 0, short: data[1] };
    return data[0];
  }
  const hungry = wanted(w); let sold = 0;
  for (const d of w.country) {
    if (shut && d.daysFromTown > 1) continue;
    let spare = spareOf(d);
    for (const c of w.cohorts) {
      const { q, cost } = buy(w, c, spare, hungry[c.id]); if (!q) continue;
      d.grain -= q; spare -= q; hungry[c.id] -= q; sold += q;
      const debt = Math.min(d.debt, cost); d.debt -= debt; w.cohorts[3].wealth += debt; w.cohorts[2].wealth += cost - debt;     // the rest is spent on tools and cloth before they go home
    }
  }
  w.constitution.dealt = { day: w.day, country: sold, dealers: 0, short: hungry.reduce((a, b) => a + b, 0) };
  return sold;
}
function rustDistricts(w, engine) {
  const data = engine.ledger(11*w.country.length);
  for (let i=0; i<w.country.length; i++) {
    const d = w.country[i], h = d.households, at = i*11, id = w.day*16 + d.id;
    data[at] = d.grain; data[at+1] = d.debt; data[at+2] = d.mood; data[at+3] = sumHouseholds(d);
    data[at+4] = h.settlers; data[at+5] = h.tenants; data[at+6] = h.voters;
    // Rolls are keyed by district and date. Their order never advances a random stream.
    data[at+7] = roll(w, 'district-leave', id, 100);
    data[at+8] = roll(w, 'district-foreclose', id, 6);
  }
  engine.rules.civic_districts(!!w.activeLevy && w.day % 60 === 0);
  for (let i=0; i<w.country.length; i++) {
    const d = w.country[i], h = d.households, at = i*11;
    d.grain = data[at]; d.debt = data[at+1]; d.mood = data[at+2];
    h.settlers = data[at+4]; h.tenants = data[at+5]; h.voters = data[at+6];
    w.constitution.left += data[at+9]; w.constitution.foreclosed += data[at+10];
    count(d);
  }
}
export function countryMonth(w, ctx) {
  const engine = civicEngine(w);
  if (engine) rustDistricts(w,engine);
  else for (const d of w.country) {
    const homes = sumHouseholds(d), need = homes * 3, ate = Math.min(d.grain, need); d.grain -= ate;
    const short = need ? Math.floor((need - ate) * 100 / need) : 0;
    d.mood = fit(d.mood + (short > 40 ? -6 : short > 10 ? -2 : d.mood < 55 ? 1 : 0) - (d.debt > homes * 30 ? 2 : 0) - (w.activeLevy && w.day % 60 === 0 ? 1 : 0), 0, 100);
    if (short > 40) { d.debt += homes * 2; if (homes > 12 && roll(w, 'district-leave', w.day * 16 + d.id, 100) < short / 4) { const kind = d.households.settlers ? 'settlers' : d.households.tenants ? 'tenants' : 'voters', n = Math.min(d.households[kind], 1 + Math.floor(homes / 40)); d.households[kind] -= n; w.constitution.left += n; } }
    // Debt moves land from small farms to large ones.
    if (d.debt > homes * 40 && d.households.voters + d.households.settlers > 4 && roll(w, 'district-foreclose', w.day * 16 + d.id, 6) === 0) { const kind = d.households.settlers ? 'settlers' : 'voters'; if (d.households[kind]) { d.households[kind]--; d.households.tenants++; d.debt = Math.floor(d.debt * 9 / 10); w.constitution.foreclosed++; } }
    count(d);
  }
  arrivals(w, ctx);
  const homes = w.country.reduce((n, d) => n + d.households.voters + d.households.settlers, 0);
  w.constitution.thinSince = homes < 40 ? w.constitution.thinSince ?? w.day : null;
}
/** The families due in the month that ends on a day: nobody in the first two months, nor while Rome has been asked to wait. */
export function arrivingIn(w, a, day) {
  const month = Math.floor(day / 30), come = n => Math.min(n, Math.max(1, Math.ceil(n / Math.max(1, 60 - month))));
  return month < 2 || day <= w.constitution.held ? { land: 0, town: 0 } : { land: a.country && come(a.country), town: a.town && come(a.town) };
}
/** Settlers come in parties over five years: some to house plots in town, most to the land. */
function arrivals(w, ctx) {
  const a = w.constitution.arrivals, { land, town: named } = arrivingIn(w, a, w.day); if (!land && !named) return;
  const room = Math.max(0, Math.floor((w.housing - w.population) / PER_HOUSEHOLD)), town = Math.min(named, room + 1);
  const free = openDecrees(w, 'lease', 'plots').length || affairs(w).lease.decide.some(x => ['commissioners', 'founders'].includes(x));
  a.country -= land; a.town -= town;
  // Plots are given out only as fast as they are marked out.
  share(land, w.country.map(d => d.daysFromTown === 0 ? 1 : 3)).forEach((n, i) => { w.country[i].households[free ? 'settlers' : 'waiting'] += n; w.country[i].grain += n * 12; });
  if (free) for (const d of w.country) { const n = Math.min(d.households.waiting, 6); d.households.waiting -= n; d.households.settlers += n; }
  if (town) { const people = town * PER_HOUSEHOLD, small = Math.floor(people * 3 / 4); w.cohorts[0].count += small; w.cohorts[0].wealth += small * 36; w.cohorts[0].inventory += small * 5; w.cohorts[1].count += people - small; w.cohorts[1].wealth += (people - small) * 40; w.cohorts[1].inventory += (people - small) * 5; w.constitution.newcomers += town; ctx.refresh(); }
  if (land + town && w.day % 90 === 0) ctx.report('population', 'A party of settlers', `${counted(land + town, 'family has', 'families have')} come this month: ${town || 'none'} to house plots in town, ${land || 'none'} to the land. ${a.town + a.country ? `${a.town + a.country} more on the list.` : 'The list is empty.'}`, 'significant');
}
/** For how many months a district has bread. */
export const breadMonths = d => Math.floor(d.grain / Math.max(1, sumHouseholds(d) * 3));
/** What you know of a district: as it was on the day you saw it, or as the bailiff tells it. */
export function reportOn(w, d) {
  const days = w.day - d.lastSeen, seen = d.lastSeen > 0 && days <= 45, bias = seen ? 0 : roll(w, 'bailiff', Math.floor(w.day / 30) * 16 + d.id, 31) - 8, months = breadMonths(d);
  return { seen, days, bread: seen ? months : Math.max(0, months + Math.trunc(bias / 8)), mood: fit(d.mood + bias, 0, 100), source: seen ? `Seen by you ${tally(days, 'days')} ago` : 'By the bailiff’s word' };
}
export const divide = (w, side, n, d) => { const h = w.country[d].households, from = side === 'old' ? 'settlers' : 'voters', to = side === 'old' ? 'voters' : 'settlers', q = Math.min(n, h[from]); h[from] -= q; h[to] += q; return q; };
/** Raids fall on the farms first; the families that run come to the gate. */
export function countryRaid(w, strength, ctx) {
  const d = w.country[roll(w, 'district-raid', w.day, w.country.length)], taken = Math.floor(d.grain * Math.min(60, strength) / 150), fled = Math.min(d.households.settlers + d.households.voters, Math.floor(strength / 20));
  d.grain -= taken; d.mood = fit(d.mood - 10, 0, 100); d.debt += taken;
  if (fled) { const kind = d.households.settlers >= fled ? 'settlers' : 'voters', q = Math.min(fled, d.households[kind]); d.households[kind] -= q; d.households.waiting += q; }
  ctx.report('region', `${d.name} is raided`, `${taken} grain and the beasts are gone.${fled ? ` ${tally(fled, 'families')} have come in with what they could carry.` : ''}`, 'significant');
}
export { YEAR, divided, harvestDay, yearNow, you };
