// An imagined town: what it is, when, and how it was begun. A colony is led out (deductio) by three commissioners, who
// settle its charter, how the surveyors orient the grid, and whether to wait for favourable auspices before the founding
// furrow is ploughed. An older town, a post or a Greek city is entered as it stands. Applied once, at creation.
// Livy 34.45.1 gives 300 settlers each at Puteoli, Volturnum and Liternum. The household count is imagined.
// Citizens received 6 iugera at Potentia and Pisaurum (Livy 39.44),
// Latin colonies larger lots and a class of richer colonists (Livy 35.9 and 35.40 give 20 and 40 iugera at Copia, 15 and
// 30 at Vibo). The numbers below are scaled to the game's town of about 480 people. The government of each kind is in
// content/constitutions, with the town it is modelled on; nothing about an imagined town is ever called attested.
import { roll, clamp } from './kernel.js';

export const LAND_REVISION = 'land-v1';
const FOUNDING_SCENARIO = 'generated-colony';
/** `years`: when such a town can begin, the first by default, each with the real towns of that kind. `profile`: whose citizens they are. `land`: which part of the world it lies in. `like`: the place whose houses and countryside it borrows. `picture`: what is shown of a town that stands already. */
export const CHARTERS = Object.freeze({
  citizen: Object.freeze({ name: 'Roman citizen colony', picture: 'charter-citizen', founds: true, land: 'italy', profile: 'citizen-colony', counts: [130, 300, 30, 20], smallLot: 5, largeLot: 9, landedEvery: 5, status: 'Roman citizen colonists', support: { people: 8, landowners: -4, priests: 0 },
    years: Object.freeze({ 194: 'with Puteoli, Salernum and six more on the coast', 184: 'with Potentia and Pisaurum' }) }),
  latin: Object.freeze({ name: 'Latin colony', picture: 'charter-latin', founds: true, land: 'italy', profile: 'latin-colony', counts: [200, 180, 50, 50], smallLot: 12, largeLot: 20, landedEvery: 4, status: 'Latin colonists', support: { people: -4, landowners: 10, priests: 0 },
    years: Object.freeze({ 194: 'with Copia, a year later', 268: 'with Ariminum and Beneventum', 241: 'with Spoletium', 189: 'with Bononia' }) }),
  guard: Object.freeze({ name: 'coast guard colony', picture: 'charter-guard', founds: true, land: 'italy', profile: 'citizen-colony', counts: [120, 310, 25, 15], smallLot: 3, largeLot: 7, landedEvery: 6, status: 'Roman citizen colonists', support: { people: 6, landowners: -2, priests: 0 },
    years: Object.freeze({ 264: 'with Castrum Novum', 247: 'with Alsium', 283: 'with Sena Gallica' }) }),
  mature: Object.freeze({ name: 'old citizen colony', picture: 'charter-mature', founds: false, land: 'italy', profile: 'citizen-colony', counts: [210, 150, 80, 40], smallLot: 6, largeLot: 30, landedEvery: 4, status: 'Roman citizen farmers', support: { people: 0, landowners: 4, priests: 0 },
    years: Object.freeze({ 105: 'the year of the wall contract at Puteoli', 125: 'the year Fregellae rose', 95: 'four years before the war with the allies' }) }),
  caesarian: Object.freeze({ name: 'colony of veterans', picture: 'charter-caesarian', founds: false, land: 'italy', profile: 'citizen-colony', counts: [180, 190, 80, 30], smallLot: 10, largeLot: 25, landedEvery: 5, status: 'Veterans of Caesar', support: { people: 4, landowners: 0, priests: 0 },
    years: Object.freeze({ 44: 'with Urso', 40: 'after Philippi' }) }),
  post: Object.freeze({ name: 'command post in Spain', picture: 'charter-post', noun: 'post', founds: false, land: 'spain', like: 'tarraco', tongue: 'iberian', profile: 'appointed-commission', counts: [290, 110, 55, 25], smallLot: 6, largeLot: 12, landedEvery: 5, status: 'Iberian farmers', support: { people: -8, landowners: 0, priests: 0 },
    neighbours: Object.freeze(['Turris Alta', 'Ad Fontes', 'Castellum Novum', 'Forum Vetus']), years: Object.freeze({ 197: 'the year of the two provinces', 189: 'after the victory over Antiochus', 180: 'the year Gracchus came out to govern' }) }),
  greek: Object.freeze({ name: 'Greek city of Sicily', picture: 'charter-greek', noun: 'city', founds: false, land: 'sicily', like: 'agyrium', tongue: 'greek', classes: Object.freeze([['Rural labouring households', 'Sicilian labouring families'], ['Tenant cultivators', 'Sicilian leaseholders'], ['Craft and carrying households', 'Artisans and freed persons'], ['Landed civic families', 'Sicilian landholders']]), family: Object.freeze({ aelia: 'Philistion Phalakros', valeria: 'Damatra', marcius: 'Herakleidas' }), houses: Object.freeze([['Philinos son of Dion', 'grain', 'colonist'], ['Eumenes son of Lysis', 'wool', 'colonist'], ['Sosias son of Archias', 'oil', 'colonist'], ['Damon son of Menon', 'wine', 'colonist'], ['Nikon son of Philon', 'amphorae', 'colonist'], ['Timon son of Kallias', 'cloth', 'colonist']]), profile: 'provincial-city', counts: [210, 160, 65, 45], smallLot: 8, largeLot: 40, landedEvery: 4, status: 'Sicilian leaseholders', support: { people: 0, landowners: 4, priests: 0 },
    neighbours: Object.freeze(['Ano Kome', 'Palaia Agora', 'Neon Teichos', 'Hiera Pege']), years: Object.freeze({ 90: 'under a governor who left no name', 120: 'after the first slave war', 60: 'ten years after Verres' }) }),
});
export const RITES = Object.freeze({
  terrain: Object.freeze({ name: 'Follow the land', soil: 4, priests: 0 }),
  cardinal: Object.freeze({ name: 'Orient to the heavens', soil: 0, priests: 8 }),
});
const AUSPICES = Object.freeze({ proceed: 'Found today', wait: 'Wait for clear signs' });
const KEYS = ['charter', 'rite', 'auspices'];
/** What kind of imagined town a campaign has, or null. */
export const charterOf = options => CHARTERS[options?.founding?.charter] ?? null;
/** An imagined town as it is called on a page (`title`) and in a sentence (`place`), or null for a recorded town. */
export const imagined = options => { const c = charterOf(options); return c && { title: `An imagined ${c.name}`, place: `the ${c.noun ?? 'colony'}` }; };
/** Whether the town is a Greek city of Sicily under a Roman governor. */
export const sicilian = w => w.options?.scenario === 'sicily-agyrium' || w.options?.founding?.charter === 'greek';
/** Whether the town lies in Italy. The scenarios of the older rules all do. */
export const abroad = w => { const land = charterOf(w.options)?.land; return !!land && land !== 'italy'; };
/** The first year of an imagined town, or undefined for a recorded one. */
export const foundingYear = options => options.founding && (options.founding.year ?? DEFAULT[options.founding.charter]);
/** The years an imagined town of a kind can begin in, the default first. */
export const yearsOf = charter => { const list = Object.keys(CHARTERS[charter].years).map(Number), first = DEFAULT[charter]; return [first, ...list.filter(y => y !== first).sort((a, b) => b - a)]; };
/** All the years between which an imagined town can lie. */
export const IMAGINED_SPAN = (years => `${Math.max(...years)} to ${Math.min(...years)} BCE`)(Object.values(CHARTERS).flatMap(c => Object.keys(c.years).map(Number)));
const DEFAULT = Object.freeze({ citizen: 194, latin: 194, guard: 264, mature: 105, caesarian: 44, post: 197, greek: 90 });

/** Throws unless `founding` is a well-formed choice for the new-foundation scenario. */
export function validateFounding(options) {
  if (!Object.hasOwn(options, 'founding')) return;
  const f = options.founding;
  if (!f || typeof f !== 'object' || Array.isArray(f) || Object.keys(f).some(k => k !== 'year' && k !== 'local' && !KEYS.includes(k)) || !KEYS.every(k => Object.hasOwn(f, k))
    || Object.hasOwn(f,'local') && (f.local !== LAND_REVISION || !options.constitutionRevision)
    || !Object.hasOwn(CHARTERS, f.charter) || !Object.hasOwn(RITES, f.rite) || !Object.hasOwn(AUSPICES, f.auspices)
    || Object.hasOwn(f, 'year') && !Object.hasOwn(CHARTERS[f.charter].years, f.year) || !CHARTERS[f.charter].founds && (f.rite !== 'terrain' || f.auspices !== 'proceed')) throw new Error('Unknown founding');
  if ((options.scenario ?? 'colony') !== FOUNDING_SCENARIO) throw new Error('Only a new foundation can be founded');
}

/** Whether the birds favour founding today (fixed by the seed, so waiting is a real choice). */
export const auspicesFavourable = w => roll(w, 'auspices', 0, 100) >= 35;

/** Applies the founding choices to a world under creation, before estates become tenures. */
export function applyFounding(w, founding) {
  const charter = CHARTERS[founding.charter], rite = RITES[founding.rite], support = { ...charter.support };
  charter.counts.forEach((n, i) => { w.cohorts[i].count = n; });
  w.cohorts[1].status = charter.status; w.cohorts[0].name = 'Landless households'; charter.classes?.forEach(([name, status], i) => Object.assign(w.cohorts[i], { name, status }));
  w.population = charter.counts.reduce((s, n) => s + n, 0);
  for (const e of w.estates) {
    const landed = e.id % charter.landedEvery === charter.landedEvery - 1;
    e.owner = landed ? 3 : 1; e.area = landed ? charter.largeLot : charter.smallLot + e.id % 3; e.soil = Math.min(100, e.soil + rite.soil);
  }
  support.priests += rite.priests;
  if (!charter.founds) { if (!charter.classes) w.cohorts[0].name = 'Labouring households'; } else if (founding.auspices === 'wait') { w.grain -= 300; support.priests += 6; support.people -= 4; }
  else support.priests += auspicesFavourable(w) ? 2 : -8;
  for (const f of w.factions) f.support = clamp(f.support + support[f.id], 0, 100);
}

