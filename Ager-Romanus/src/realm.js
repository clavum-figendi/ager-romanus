// The realm (settlementRevision 'settlement-v6'): the town's boats and caravans, trade routes with its
// neighbours, fish and the new industries, the garrison and the emergency levy, the peoples on its
// borders, its gods and vows, and its friends at Rome. Pure state transitions through the monthly
// step, realm commands and realm petitions; the Rust core ports every rule (realm.rs).
//
// Historical frame: a colony's magistrates could levy and garrison, buy, sell and send envoys, but war
// and treaties belonged to the senate. A prefect in the field (Tarraco) could treat with the peoples
// round him; elsewhere a punitive raid answers only a recent raid unless Rome has sanctioned war.
import { NATIVE, familyName, hers, latinName, tongueName } from './onomastics.js';
import { clamp, roll } from './kernel.js';
import {touchHousing, functioning } from './built.js';
import { getBuildings } from './content.js';
import { changePublic, consumeCommodity, produceCommodity, publicStock } from './logistics.js';
import { daysPlayed, openingDay, peoplesOf, townOf } from './towns.js';
import { EMPORIA, earlyPortNotes } from './emporia.js';
import { harbourOf, mishap, sailing, servesPort } from './seaways.js';
import { isNeighbour } from './neighbourhood.js';
import { validateGuests } from './border-trade.js';
import { nameOf, bump, working } from './settlement-story.js';
import { chronicleEntry, chronicleTiming } from './living.js';
import { foeOf } from './settlement-world.js';
import { splitTenantFamily, termOf } from './society.js';
import { createTownHouses, validateTownHouses, housesOf } from './town-houses.js';
import { validateInscriptions } from './inscriptions.js';
import { mayTreat } from './polity/decrees.js';
import { rested } from './polity/voice.js';
import { recordOf } from './polity/state.js';
import { greekCity, createHouse, houseIssue, executeHouse, houseYear, houseDay, HOUSE_ACTS, SACRA, sacraIssue, executeSacra, sacraDay, enrolIssue, executeEnrol, enfranchise, incolae, validateHouse, purse, pay } from './house.js';

const YEAR = 360;
export const yearOf = w => w.startYearBCE - Math.floor(w.day / YEAR);

// ── Catalogue ─────────────────────────────────────────────────────────────
export const VESSELS = Object.freeze({
  fishing: { name: 'Fishing boat', coins: 60, timber: 20, days: 15, yard: 'landing', cap: 8, hold: 0 },
  barge: { name: 'River barge', coins: 90, timber: 30, days: 20, yard: 'landing', cap: 4, hold: 150 },
  merchant: { name: 'Merchant ship', coins: 240, timber: 80, days: 40, yard: 'shipyard', cap: 4, hold: 200 },
  warship: { name: 'Trireme', coins: 420, timber: 140, days: 60, yard: 'shipyard', cap: 2, hold: 0 },
});
/** No small town kept triremes. Where a constitution governs, it keeps light boats of the kind the pirates use, and Rome asks for ships when it wants them. */
const PATROL = Object.freeze({ name: 'Patrol boat', coins: 110, timber: 40, days: 25, yard: 'landing', cap: 3, hold: 0 });
export const vesselOf = (w, kind) => kind === 'warship' && w.constitution ? PATROL : VESSELS[kind];
/** Which vessel or animals carry a cargo on each kind of route. */
export const CARRIERS = Object.freeze({ sea: 'merchant', river: 'barge', road: 'caravan' });
export const CARAVAN_HOLD = 120;
/** Goods a voyage or caravan may carry from the public stores. */
export const CARGO = Object.freeze(['wine', 'oil', 'cloth', 'tiles', 'amphorae', 'salt', 'fish', 'garum', 'arms', 'leather', 'timber', 'stone', 'iron', 'tools', 'bronze', 'finecloth', 'amber', 'copper', 'tin', 'dye']);
/** Goods a carrier may bring home from a market that offers them. */
export const IMPORTS = Object.freeze(['wine', 'oil', 'salt', 'cloth', 'copper', 'tin', 'dye', 'amber']);
export const HIRED_HOLD = Object.freeze({ road: 120, river: 150, sea: 150 });
export const MAX_VOYAGES = 6;
/** Whose a port was, by the year: [until the year BCE, inclusive, and what was so].
 * A null interval leaves the historical overview on its own, e.g. during sieges and changes of ruler. */
const MASTERS = Object.freeze({
  Massalia: [[50, 'A free city and Rome’s ally.'], [49, null], [1, 'Caesar took its arsenal, its ships and most of its land after the siege of 49.']],
  Carthage: [[202, 'The Punic republic, with its fleet and its empire.'], [150, 'Bound by the peace of 201: ten warships, no war without Rome’s leave, and tribute for fifty years.'], [146, null], [123, 'A field of ruins, under a curse.'], [121, null], [45, 'A field of ruins, under a curse.'], [1, 'A colony of Caesar’s settlers.']],
  Rhodes: [[168, 'A free republic that polices the sea.'], [1, 'Poorer since Rome made Delos a free port in 167–166.']],
  Syracuse: [[264, null], [216, 'Under King Hiero, Rome’s ally.'], [211, null], [1, 'The seat of the Roman governor.']],
  Tarentum: [[272, null], [213, 'An ally of Rome that keeps its Greek ways.'], [210, null], [1, 'Plundered by Fabius in 209, and never what it was.']],
  Gades: [[206, 'In Carthaginian hands.'], [50, 'An ally of Rome by treaty since 206.'], [1, 'Its people were made Roman citizens by Caesar in 49.']],
  Athens: [[197, null], [89, 'A free city, Rome’s friend.'], [86, null], [1, 'Its walls and the Piraeus were burned by Sulla in 86.']],
  Delos: [[167, 'Apollo’s island, governed by its own people.'], [1, 'Given to Athens in 167–166 as a free port.']],
  Ephesus: [[245, null], [198, 'Held by the Ptolemies.'], [197, null], [191, 'Held by King Antiochus.'], [188, null], [133, 'Under the kings of Pergamum.'], [129, null], [89, 'In the Roman province of Asia.'], [85, null], [1, 'In the Roman province of Asia.']],
  Alexandria: [[31, 'The capital of the Ptolemies.']],
  // Demetrius kept Tyre after Ipsus until about 287. Antiochus III held it from 219 until after Raphia in 217 (Polybius 5.61–62, 5.86–87).
  Tyre: [[287, null], [220, 'Under the Ptolemies.'], [217, null], [201, 'Under the Ptolemies.'], [127, 'Under the Seleucid kings, since about 200.'], [1, 'Independent of the Seleucids since 126.']],
});
export { EMPORIA };
/** What a shipmaster would say of a port in this year. */
export const portNote = (e, year) => { const now = MASTERS[e.name]?.find(([until]) => year >= until)?.[1]; return now ? `${e.note} ${now}` : e.note; };
/** What each neighbour sends along an open route, by position. */
export const SPECIALTIES = Object.freeze(['wine', 'oil', 'salt', 'cloth']);
// What a cult does for a town is told as what its people do. The game never says whether a god is pleased.
export const GODS = Object.freeze({
  jupiter: { name: 'Jupiter Optimus Maximus', gift: 'A Capitolium on the Roman pattern. Visitors from the city notice it, and your friends there speak of the town more often.' },
  juno: { name: 'Juno', gift: 'The matrons keep her festival and look to mothers and the newborn among the poor.' },
  minerva: { name: 'Minerva', gift: 'The craftsmen meet at her temple and pay their dues to the town there.' },
  mars: { name: 'Mars', gift: 'The dilectus musters at his altar. Men called out in an emergency go with less grumbling.' },
  ceres: { name: 'Ceres', gift: 'The plebs keep her cult and her games, and the common households count the temple as theirs.' },
  neptune: { name: 'Neptune', gift: 'Fishermen and boat-owners keep his feast and mend their boats together before the season.' },
  mercury: { name: 'Mercury', gift: 'Traders swear their bargains at his altar and tithe on a good venture.' },
  hercules: { name: 'Hercules', gift: 'Merchants passing on the roads leave him a tenth, as they do at the Great Altar in Rome.' },
  diana: { name: 'Diana', gift: 'Neighbouring towns send delegations to a shared grove, as the Latins did at Aricia.' },
  aesculapius: { name: 'Aesculapius', gift: 'The sick sleep in his precinct and attendants nurse them. His cult came to Rome in 291 BCE.', fromYearBCE: 291 },
});
// The same ten cults under the names a Greek city of Sicily gives them. Agyrium honoured Heracles as a god, with
// Iolaus beside him, in yearly sacrifice and games (Diodorus 4.24); all Sicily is Demeter's and Kore's (Cicero,
// Verrines 2.4.106).
export const GREEK_GODS = Object.freeze({
  jupiter: { name: 'Zeus', gift: 'The city’s greatest temple. The governor’s people and visiting Romans notice it, and your friends at Rome speak of the town more often.' },
  juno: { name: 'Hera', gift: 'The married women keep her festival and look to mothers and the newborn among the poor.' },
  minerva: { name: 'Athena', gift: 'The craftsmen meet at her temple and pay their dues to the city there.' },
  mars: { name: 'Ares', gift: 'Men called out in an emergency muster at his altar and go with less grumbling.' },
  ceres: { name: 'Demeter and Kore', gift: 'The two goddesses of the island. The common households count the temple as theirs.' },
  neptune: { name: 'Poseidon', gift: 'Fishermen and boat-owners keep his feast and mend their boats together before the season.' },
  mercury: { name: 'Hermes', gift: 'Traders swear their bargains at his altar and tithe on a good venture.' },
  hercules: { name: 'Heracles', gift: 'The city’s own god since he passed this way with the cattle of Geryon: yearly sacrifice and games, and Iolaus honoured beside him. Travellers on the roads stop at his precinct.' },
  diana: { name: 'Artemis', gift: 'Neighbouring towns send delegations to a shared sanctuary and its festival.' },
  aesculapius: { name: 'Asklepios', gift: 'The sick sleep in his precinct and attendants nurse them.' },
});
/** A cult as the town names it. */
export const godOf = (w, id) => (greekCity(w) ? GREEK_GODS : GODS)[id];
/** Named tenant households that hold leases when a campaign opens, by place. Composite names. */
export const TENANT_FAMILIES = Object.freeze({
  default: ['Aelia’s family', 'The household of Dama', 'Lucius’ household'], agyrium: ['Thaleia’s household', 'The family of Damon', 'Myrto’s family'],
  aquileia: ['Vesna’s family', 'The household of Attius', 'Tertia’s household'], paestum: ['The family of Nika', 'The household of Statius', 'Mara’s family'],
  tarraco: ['The household of Bilos', 'Tertia’s family', 'The family of Edekon'], carteia: ['The household of Hanno', 'Tertia’s family', 'The family of Attenes'], narbo: ['The family of Bitu', 'The household of Marcus', 'Litavia’s family'], carthage: ['The household of Bodmelqart', 'Arishat’s family', 'The family of Lucius'], palma: ['The household of Caecilius', 'Paulla’s family', 'The family of Bilistages'], lugdunum: ['The family of Togirix', 'The household of Sextus', 'Litugena’s family'], sinope: ['The household of Pharnakes', 'Kleopatra’s family', 'The family of Diogenes'], corinth: ['The household of Philinos', 'Eutychia’s family', 'The family of Babbius'], luna: ['The family of Moco', 'The household of Larth', 'Secunda’s family'], copia: ['The family of Pakis', 'Philinna’s family', 'The household of Gaius'], turris: ['The family of Torbenius', 'The household of Epaphra', 'Secunda’s family'], buthrotum: ['The household of Boiskos', 'Phila’s family', 'The family of Lucius'], aleria: ['The family of Arnth', 'The household of Philo', 'Tertulla’s family'], equestris: ['The family of Nammeius', 'The household of Sextus', 'Banna’s family'], muranum: ['The family of Statis', 'Ovia’s family', 'The household of Gaius'], placentia: ['The family of Banna', 'The household of Gaius', 'Secunda’s family'],
});
export const GOD_IDS = Object.freeze(Object.keys(GODS));
export const ROMANS = Object.freeze(['Marcus Claudius', 'Lucius Aemilius', 'Publius Sempronius', 'Gnaeus Fulvius', 'Titus Quinctius', 'Gaius Valerius', 'Aulus Postumius', 'Quintus Caecilius']);
/** Friends at Rome in a governed town: invented men of houses that were heard in the senate about that time, none of them one whom the sources know. */
const SENATORS = Object.freeze([[219, ['Marcus Atilius', 'Numerius Fabius', 'Spurius Postumius', 'Lucius Lutatius', 'Publius Manlius', 'Aulus Atilius', 'Quintus Aurelius', 'Gaius Otacilius']], [181, ['Aulus Furius', 'Quintus Quinctius', 'Publius Porcius', 'Gaius Villius', 'Lucius Sulpicius', 'Numerius Aelius', 'Marcus Baebius', 'Aulus Livius']], [131, ['Publius Popillius', 'Aulus Aemilius', 'Marcus Mummius', 'Numerius Annius', 'Lucius Laelius', 'Publius Octavius', 'Spurius Fulvius', 'Quintus Hostilius']], [91, ['Aulus Caecilius', 'Numerius Opimius', 'Quintus Rutilius', 'Publius Domitius', 'Marcus Mucius', 'Aulus Papirius', 'Spurius Cassius', 'Publius Livius']], [0, ['Aulus Calpurnius', 'Publius Scribonius', 'Marcus Hortensius', 'Numerius Marcius', 'Quintus Asinius', 'Aulus Servilius', 'Lucius Perperna', 'Publius Volcacius']]]);
/** Three of them, chosen by the town, the year and the seed. */
function strangers(w, year) { const list = SENATORS.find(([until]) => year >= until)[1], k = roll(w, `realm-friend-${w.options.scenario}-${year}`, 0, list.length); return [k, k + 3, k + 6].map(i => list[i % list.length]); }
/** Patrons who are not at Rome as the campaign opens: Scipio in Spain, Metellus on Palma, Plancus in Gaul. */
const AFIELD = Object.freeze({ 'tarraco-218': year => year > 211, 'palma-123': () => true, 'lugdunum-43': () => true });
export const REQUESTS = Object.freeze({
  relief: { cost: 25, label: 'Send troops', text: 'A praetor’s cohort guards the town for 60 days: defence +40.' },
  grain: { cost: 15, label: 'Send grain', text: '600 grain from the public stores at Rome.' },
  colonists: { cost: 30, label: 'Enrol colonists', text: 'Forty new settling families.' },
  funds: { cost: 20, label: 'Grant funds', text: '500 coins for public works.' },
  sanction: { cost: 30, label: 'Sanction war and treaties', text: 'For two years you may make war, peace and alliances with the peoples on your borders.' },
});
export const PEOPLE_ACTS = Object.freeze(['gifts', 'parley', 'raid', 'demand', 'trade', 'enlist', 'alliance', 'war', 'peace', 'dues-light', 'dues-custom', 'dues-heavy', 'hear', 'works', 'settle', 'hospitium']);
/** Acts open only towards the villages that lie within the town's own territory. */
export const HAMLET_ACTS = Object.freeze(PEOPLE_ACTS.slice(9));
/** What can be done about an army or a band. */
const PARTY_ACTS = Object.freeze(['gifts', 'parley', 'raid', 'war', 'peace']);
/** Grain a subject village of strength 10 brings in each month at light, customary and heavy dues, and what each does to its temper. */
export const DUES = Object.freeze([{ grain: 5, temper: 2 }, { grain: 10, temper: 0 }, { grain: 20, temper: -3 }]);
export const HOSPITIUM = 150, SETTLERS = 10, SETTLE_COST = 40, QUARTERED_DEFENCE = 40;
export const STANCES = Object.freeze(['hostile', 'truce', 'friendly', 'tributary', 'ally']);
export const MAX_GARRISON = 200;
const TUMULTUS_DAYS = 30;
/** Days a dated petition waits for the council to be free of other business before it is lost. */
const SCRIPTED_WINDOW = 120;
/** Openings and decrees that the older list sets months too early: the day of the year, by the sun, on which a governed town hears of them. Null: the town has it told otherwise. */
const IN_SEASON = Object.freeze({ 'open-cosa': 247, 'open-placentia': 100, 'open-tarraco': null, 'open-fregellae': null, 'open-aquileia': null, 'open-paestum': null, 'open-brundisium': null, 'quakes-217': 124, 'placentia-218': 296 });
/** Condition a building loses to an earthquake, flood or gale. */
const DAMAGE = 40;

// ── State ─────────────────────────────────────────────────────────────────
export function initializeRealm(w) {
  const patron = nameOf(w, 'patron'), year = w.startYearBCE, governed = Object.hasOwn(w.options, 'constitutionRevision');
  // Your patron is your first friend at Rome, unless he is with the army or the colony he leads.
  const friends = [{ name: governed && AFIELD[w.options.scenario]?.(year) ? strangers(w, year)[2] : patron, favour: 40 }], pool = governed ? strangers(w, year) : ROMANS;
  for (let i = 0, k = governed ? 0 : roll(w, 'realm-friend', 0, pool.length); friends.length < 3; i++) { const name = pool[(k + i * (governed ? 1 : 3)) % pool.length]; if (!friends.some(f => f.name === name)) friends.push({ name, favour: friends.length === 1 ? 20 : 10 }); }
  w.settlement.realm = {
    fleet: { fishing: landing(w) ? 2 : 0, barge: 0, merchant: 0, warship: 0 },
    yard: [], voyages: [], nextVoyage: 0, routes: [], glut: Array(w.neighbors.length + EMPORIA.length).fill(0),
    garrison: 0, auxilia: 0, auxiliaUntil: 0, tumultusUntil: 0, tumultusLast: -YEAR, reliefUntil: 0, sanctionUntil: 0, lent: { men: 0, until: 0 }, quartered: 0, enrolled: 0, municipium: false, sacra: 'customary',
    peoples: peoplesOf(w.options).map(({ stance, strength }, i) => ({ id: i, stance, strength, truceUntil: stance === 'truce' ? w.day + YEAR : 0, raided: -YEAR, trade: false, dues: 1, temper: 50, heard: -YEAR, worked: -YEAR, client: false })),
    rome: { influence: 20, friends, envoy: -YEAR },
    houses: createTownHouses(w),
    inscriptions: [],
    dedications: [], vow: null, event: null,
    tally: { catch: 0, voyages: 0, caravans: 0, visitors: 0, dues: 0, raids: 0 }, book: [],
  };
  initializeTenants(w);
  w.settlement.realm.house = createHouse(w);
  // From here the town counts by the civil calendar: the first term runs to the same civil date next year.
  for (const o of w.society.offices) o.nextElection = o.termStart + termOf(w, o, o.termStart);
}
export const peopleDef = (w, i) => peoplesOf(w.options)[i] ?? null;
/** The peoples who are there now: not those who have yet to come, or are gone. */
export const peoplesHere = w => w.settlement.realm.peoples.filter(p => p.strength > 0);
/** Days a mounted party needs to a neighbouring town and back: some thirty Roman miles a day on hired mules, and a day of talk. */
export const ridingDays = (w, neighbor) => Math.ceil(w.neighbors[neighbor].distance / 15) + 1;
/** Days before business done at a distance takes effect: the round trip, or the notice a festival needs. */
export function errandDays(w, c) {
  switch (c.type) {
    case 'realm.rome': return 2 * (townOf(w.options.scenario)?.romeDays ?? 3);
    case 'realm.people': { const from = peopleDef(w, c.people).from; return from === 'sea' ? 12 : ridingDays(w, from) + 2; }
    case 'festival': return 8;
    default: return ridingDays(w, c.neighbor);
  }
}
/** Vessels of a kind not away on a voyage. */
export const idle = (w, kind) => w.settlement.realm.fleet[kind] - w.settlement.realm.voyages.filter(v => v.carrier === kind).length;
export const muleBusy = w => w.settlement.realm.voyages.filter(v => v.carrier === 'caravan').reduce((n, v) => n + Math.ceil(Math.max(v.quantity, v.backQuantity) / 20), 0);
const deity = (w, id) => w.settlement.realm.dedications.some(d => d.god === id);
/** A temple dedicated to the god stands and works. */
const favoured = (w, id) => w.settlement.realm.dedications.some(d => d.god === id && functioning(w.map.tiles[d.tile]));
export const treatyAuthority = w => w.constitution ? mayTreat(w) || w.settlement.realm.sanctionUntil > w.day : !!townOf(w.options.scenario)?.treaty || w.settlement.realm.sanctionUntil > w.day;
/** Men kept from the fields by the garrison and the emergency levy. */
// Hands away from work: the garrison, men lent to Rome, the levy in a tumult, and men sent out against a band.
export const realmLabor = w => { const r = w.settlement?.realm; return r ? r.garrison + (r.lent.until > w.day ? r.lent.men : 0) + (r.tumultusUntil > w.day ? Math.floor(w.baseLabor / 2) : 0) + (w.settlement.world?.threats[0]?.sally ?? 0) : 0; };
/** The realm's defence against a threat, part by part: garrison, auxiliaries, arms, walls, relief, levy, Mars, a vow, warships at sea and allies. */
export function defenceParts(w, t) {
  const r = w.settlement?.realm; if (!r) return [];
  return [['garrison', Math.floor(r.garrison / 2)], ['auxilia', r.auxiliaUntil > w.day ? r.auxilia : 0], ['arms', Math.min(20, Math.floor(publicStock(w, 'arms') / 10))], ['wall', 8 * Math.min(5, working(w, ['wall']))],
    ['relief', r.reliefUntil > w.day ? 40 : 0], ['tumultus', r.tumultusUntil > w.day ? 60 : 0], ['warship', t?.from === 'sea' ? (w.constitution ? 6 : 15) * r.fleet.warship : 0],
    ['allies', 10 * r.peoples.filter(p => p.stance === 'ally').length], ['army', r.quartered > w.day ? QUARTERED_DEFENCE : 0], ['enrolled', Math.min(10, Math.floor(r.enrolled / 20))],
    ['villages', 5 * r.peoples.filter(p => p.temper >= 70 && p.stance !== 'hostile' && peopleDef(w, p.id).subject).length]];
}
export const realmDefence = (w, t) => defenceParts(w, t).reduce((n, [, v]) => n + v, 0);
export const markets = w => working(w, ['market', 'macellum']) + 2 * working(w, ['emporium']);
export const landing = w => working(w, ['landing', 'harbor', 'fishery']) > 0;
/** Coins a cargo fetches at a neighbour: distance, an open route and Mercury raise the price. */
/** A market by index: the neighbours first, then the distant emporia. */
export function marketOf(w, m) {
  const n = w.neighbors.length;
  if (m < n) return { name: w.neighbors[m].name, offers: [SPECIALTIES[m % 4]], seeks: [], distant: false };
  const e = EMPORIA[m - n], year = yearOf(w);
  const early = w.options.scenario === 'tarracina-329' && year > 273;
  return { ...e, note: !servesPort(w, e) ? '' : early ? earlyPortNotes[e.name] : portNote(e, year), distant: true };
}
export const marketCount = w => w.neighbors.length + EMPORIA.length;
export const listedMarket = (w, m) => m < w.neighbors.length || servesPort(w, EMPORIA[m - w.neighbors.length]);
/** Days one way to a market by this kind of route, or null when no carrier can get there now. */
export function passage(w, m, mode) {
  if (m < w.neighbors.length) return routeTo(w, m, mode)?.travelDays ?? null;
  const e = EMPORIA[m - w.neighbors.length], year = yearOf(w);
  if (!servesPort(w, e)) return null;
  // Under a constitution a voyage goes water by water, each open or shut and slow or quick by itself; and one city has one record.
  if (w.constitution) return mode !== 'sea' || isNeighbour(w, e.name) || e.closed.some(([from, to]) => year <= from && year >= to) ? null : sailing(w, e);
  return mode === 'sea' && w.routes.some(r => r.type === 'sea' && r.open && r.closedUntil <= w.day) && !e.closed.some(([from, to]) => year <= from && year >= to) ? e.days[w.options.scenario] ?? e.days.default : null;
}
/** Coins a cargo fetches: distance, an open route, a buyer who seeks it and Mercury raise the price; a glutted market lowers it. */
export function cargoValue(w, m, good, quantity) {
  const r = w.settlement.realm, n = w.neighbors[m], e = marketOf(w, m);
  const markup = (n ? 120 + Math.min(60, Math.floor(n.distance / 4)) + (r.routes.includes(m) ? 15 : 0) : 150 + (e.seeks.includes(good) ? 40 : 0)) + (favoured(w, 'mercury') ? 10 : 0) - r.glut[m];
  return Math.floor(quantity * w.logistics.market.prices[good] * Math.max(40, markup) / 100);
}
/** Coins paid at the market for a return cargo: goods are cheaper where they are made. */
export const importCost = (w, good, quantity) => Math.floor(quantity * w.logistics.market.prices[good] * 7 / 10);
/** A hired carrier's fee, paid on departure. */
export const carrierFee = (w, m, load) => 12 + Math.ceil(load * (m < w.neighbors.length ? 2 : 3) / 10);
/** The route a carrier of this kind would take to a neighbour, if one is open. */
const routeTo = (w, neighbor, type) => w.routes.find(r => r.from === neighbor && r.type === type && r.open && r.closedUntil <= w.day) ?? null;

// ── Commands ──────────────────────────────────────────────────────────────
const int = (v, a, b) => Number.isSafeInteger(v) && v >= a && v <= b;
const fail = (code, message) => ({ ok: false, code, message });
export function realmSyntax(c, w) {
  const keys = Object.keys(c).sort().join(), n = w.neighbors.length, peoples = w.settlement?.realm?.peoples.length ?? 0;
  switch (c.type) {
    case 'realm.vessel': return keys === 'kind,type' && Object.hasOwn(VESSELS, c.kind);
    case 'realm.voyage': return keys === 'back,backQuantity,good,hired,market,mode,quantity,type' && Object.hasOwn(CARRIERS, c.mode) && int(c.market, 0, n + EMPORIA.length - 1) && typeof c.hired === 'boolean'
      && (c.good === '' ? c.quantity === 0 : CARGO.includes(c.good) && int(c.quantity, 10, 200)) && (c.back === '' ? c.backQuantity === 0 : IMPORTS.includes(c.back) && int(c.backQuantity, 10, 200)) && c.quantity + c.backQuantity > 0;
    case 'realm.route': return keys === 'neighbor,type' && int(c.neighbor, 0, n - 1);
    case 'realm.garrison': return keys === 'size,type' && int(c.size, 0, MAX_GARRISON);
    case 'realm.tumultus': return keys === 'type';
    case 'realm.people': return keys === 'act,people,type' && int(c.people, 0, peoples - 1) && PEOPLE_ACTS.includes(c.act);
    case 'realm.dedicate': return keys === 'god,tile,type' && GOD_IDS.includes(c.god) && int(c.tile, 0, w.map.tiles.length - 1);
    case 'realm.vow': return keys === 'act,type' && ['make', 'fulfil'].includes(c.act);
    case 'realm.rome': return keys === 'act,friend,type' && ['gift', 'envoy', ...Object.keys(REQUESTS)].includes(c.act) && int(c.friend, 0, 2);
    case 'realm.house': return keys === 'act,house,member,type' && HOUSE_ACTS.includes(c.act) && Number.isSafeInteger(c.member) && c.member >= -1 && c.member < 100000 && typeof c.house === 'string' && c.house.length <= 40;
    case 'realm.sacra': return keys === 'plan,type' && SACRA.includes(c.plan);
    case 'realm.enrol': return keys === 'count,type' && int(c.count, 5, 200) && c.count % 5 === 0;
    default: return false;
  }
}
export function realmIssue(w, c) {
  const r = w.settlement.realm, a = w.authority;
  switch (c.type) {
    case 'realm.vessel': {
      const v = vesselOf(w, c.kind);
      if (!a.construct || !a.spend) return fail('AUTHORITY', 'Your office cannot commission boats.');
      if (c.kind === 'warship' && !a.levy) return fail('AUTHORITY', `Only an office that can levy men may fit out a ${v.name.toLowerCase()}.`);
      if (!working(w, v.yard === 'shipyard' ? ['shipyard'] : ['landing', 'harbor', 'shipyard', 'fishery'])) return fail('YARD', v.yard === 'shipyard' ? 'Sea-going ships need a working shipyard.' : 'Boats are built at a landing, quay or shipyard.');
      if (c.kind === 'barge' && !w.routes.some(x => x.type === 'river')) return fail('WATER', 'Barges need a river route.');
      if ((c.kind === 'merchant' || c.kind === 'warship') && !(w.constitution ? harbourOf(w) : w.routes.some(x => x.type === 'sea'))) return fail('WATER', 'This town has no sea route.');
      if (r.fleet[c.kind] + r.yard.filter(y => y.kind === c.kind).length >= v.cap) return fail('LIMIT', `The town can keep at most ${v.cap} of these.`);
      if (r.yard.length >= 2) return fail('YARD', 'Two hulls are already on the slipways.');
      return w.treasury < v.coins || w.timber < v.timber ? fail('RESOURCES', `${v.name}: ${v.coins} coins and ${v.timber} timber.`) : null;
    }
    case 'realm.voyage': {
      const carrier = CARRIERS[c.mode], market = marketOf(w, c.market), load = Math.max(c.quantity, c.backQuantity), water = c.mode !== 'road';
      if (!a.trade) return fail('AUTHORITY', 'Your office cannot send out trade.');
      if (passage(w, c.market, c.mode) === null) return fail('ROUTE', market.distant ? `No ship can reach ${market.name} now: it needs an open sea route and peace with that port.` : `No open ${c.mode} route to ${market.name}.`);
      if (c.hired) {
        if (water ? !landing(w) : !markets(w)) return fail(water ? 'LANDING' : 'MARKET', water ? 'Shipmasters for hire put in only at a working landing or harbour.' : 'Muleteers for hire gather at a working market.');
        if (load > HIRED_HOLD[c.mode]) return fail('LIMIT', `A hired carrier takes at most ${HIRED_HOLD[c.mode]}.`);
      } else if (carrier === 'caravan') {
        if (!markets(w)) return fail('MARKET', 'A caravan is made up at a working market.');
        if (load > CARAVAN_HOLD) return fail('LIMIT', `A caravan carries at most ${CARAVAN_HOLD}.`);
        if ((w.settlement.world?.mules ?? 0) - muleBusy(w) < Math.ceil(load / 20)) return fail('MULES', `${Math.ceil(load / 20)} free public mules are needed (one for every 20 units).`);
      } else {
        if (idle(w, carrier) < 1) return fail('VESSEL', `No ${VESSELS[carrier].name.toLowerCase()} is free in port.`);
        if (load > VESSELS[carrier].hold) return fail('LIMIT', `A ${VESSELS[carrier].name.toLowerCase()} carries at most ${VESSELS[carrier].hold}.`);
      }
      if (r.voyages.length >= MAX_VOYAGES) return fail('LIMIT', `${MAX_VOYAGES} ventures are already under way.`);
      if (c.back && !market.offers.includes(c.back)) return fail('OFFER', `${market.name} does not sell ${c.back}.`);
      if (c.quantity && publicStock(w, c.good) < c.quantity) return fail('STOCK', `The public stores hold only ${publicStock(w, c.good)} ${c.good}.`);
      const coins = (c.hired ? carrierFee(w, c.market, c.quantity + c.backQuantity) : 0) + (c.back ? importCost(w, c.back, c.backQuantity) : 0);
      return coins && (!a.spend || w.treasury < coins) ? fail('FUNDS', `This venture needs ${coins} coins on departure and spending authority.`) : null;
    }
    case 'realm.route': {
      const rel = w.settlement.world?.relations[c.neighbor];
      if (!a.trade || !a.spend) return fail('AUTHORITY', 'Your office cannot conclude trade agreements.');
      if (r.routes.includes(c.neighbor)) return fail('OPEN', 'A trade route to this town is already open.');
      if (!w.routes.some(x => x.from === c.neighbor && x.open)) return fail('ROUTE', 'No road, river or sea route reaches this town.');
      if (rel && rel.trust < 45) return fail('TRUST', `${w.neighbors[c.neighbor].name} does not trust you enough (45 needed, ${rel.trust} now).`);
      return w.treasury < 150 ? fail('FUNDS', 'Guest-gifts for the agreement cost 150 coins.') : null;
    }
    case 'realm.garrison':
      if (!a.levy) return fail('AUTHORITY', 'Your office cannot raise a garrison.');
      return c.size > r.garrison && c.size - r.garrison > w.labor ? fail('LABOR', `Only ${w.labor} free hands can be called up.`) : null;
    case 'realm.tumultus':
      if (!a.levy) return fail('AUTHORITY', 'Your office cannot call a dilectus.');
      if (!w.settlement.world?.threats.length && !w.living?.war) return fail('PEACE', 'A tumultus is declared only when an enemy is near or at war.');
      return w.day < r.tumultusLast + YEAR ? fail('RECENT', 'The men were called out within the year; another call would empty the fields.') : null;
    case 'realm.people': return peopleIssue(w, c);
    case 'realm.dedicate': {
      const t = w.map.tiles[c.tile], g = GODS[c.god];
      if (!a.ritual) return fail('AUTHORITY', 'Your office cannot dedicate temples.');
      if (getBuildings(w)[t.building?.type]?.role !== 'temple' || !functioning(t)) return fail('TEMPLE', 'Choose a standing temple.');
      if (r.dedications.some(d => d.tile === c.tile)) return fail('DEDICATED', 'This temple is already dedicated.');
      if (deity(w, c.god)) return fail('DEDICATED', `${g.name} already has a temple here.`);
      return g.fromYearBCE && yearOf(w) > g.fromYearBCE ? fail('ERA', `The cult of ${g.name} reaches Rome only in ${g.fromYearBCE} BCE.`) : null;
    }
    case 'realm.vow':
      if (!a.ritual) return fail('AUTHORITY', 'Your office cannot vow for the town.');
      if (c.act === 'make') return r.vow ? fail('VOW', 'A vow is already owed.') : !w.settlement.world?.threats.length && !w.settlement.world?.epidemic && !w.living?.war ? fail('PEACE', 'Vows are made in danger: war, raiders or pestilence.') : null;
      return !r.vow ? fail('VOW', 'No vow is owed.') : !a.spend || w.treasury < 300 ? fail('FUNDS', 'Games and a dedication cost 300 coins.') : null;
    case 'realm.rome': {
      const q = REQUESTS[c.act];
      if (c.act === 'gift') return !a.spend || w.treasury < 100 ? fail('FUNDS', 'A worthy gift costs 100 coins.') : null;
      if (c.act === 'envoy') return w.day < r.rome.envoy + 180 ? fail('RECENT', 'An embassy went within the half-year.') : w.treasury < 60 ? fail('FUNDS', 'An embassy costs 60 coins.') : null;
      if (r.rome.friends[c.friend].favour < 30) return fail('FAVOUR', `${r.rome.friends[c.friend].name} will not speak for you (favour 30 needed).`);
      if (c.act === 'sanction' && townOf(w.options.scenario)?.treaty) return fail('AUTHORITY', 'Your commission already empowers you to treat.');
      if (c.act === 'sanction' && !peoplesHere(w).length) return fail('PEOPLES', 'No independent peoples border this town.');
      return r.rome.influence < q.cost ? fail('INFLUENCE', `This needs ${q.cost} influence (you have ${r.rome.influence}).`) : null;
    }
    case 'realm.house': return houseIssue(w, c);
    case 'realm.sacra': return sacraIssue(w, c);
    case 'realm.enrol': return enrolIssue(w, c);
    default: return fail('MALFORMED', 'Unknown realm command.');
  }
}
function peopleIssue(w, c) {
  const r = w.settlement.realm, p = r.peoples[c.people], d = peopleDef(w, c.people), a = w.authority, recent = w.day - p.raided < YEAR;
  if (HAMLET_ACTS.includes(c.act)) {
    if (!d.subject) return fail('SUBJECT', `The ${d.name} are a people of their own, outside your territory.`);
    if (p.stance === 'hostile') return fail('STANCE', `The ${d.name} have taken to the hills against you.`);
  }
  if (!p.strength) return fail('GONE', `There are no ${d.name} here now.`);
  if (d.party && !PARTY_ACTS.includes(c.act)) return fail('PARTY', `The ${d.name} are a band under arms. They have nothing to sell, and pay tribute to nobody.`);
  switch (c.act) {
    case 'dues-light': case 'dues-custom': case 'dues-heavy': return !a.tax ? fail('AUTHORITY', 'Only the sitting magistrate sets what the villages owe.') : p.dues === HAMLET_ACTS.indexOf(c.act) ? fail('SET', 'That is what they pay now.') : null;
    case 'hear': return !a.tax ? fail('AUTHORITY', 'Only the sitting magistrate gives judgment.') : w.day - p.heard < YEAR / 2 ? fail('RECENT', 'You sat in judgment there within the half-year.') : null;
    case 'works': return !a.construct ? fail('AUTHORITY', 'Only the sitting magistrate calls out labour for the town’s works.') : w.day - p.worked < YEAR ? fail('RECENT', 'They have given their days of labour this year.') : p.temper < 30 ? fail('TEMPER', `The ${d.name} will not come: they are too sore against the town.`) : null;
    case 'settle': return !incolae(w) ? fail('REGISTER', 'The town keeps no register of resident foreigners.') : !a.spend || w.treasury < SETTLE_COST ? fail('FUNDS', `House-plots and seed for ${SETTLERS} households cost ${SETTLE_COST} coins.`) : w.housing - w.population < SETTLERS + 2 ? fail('HOUSING', `There are not houses for ${SETTLERS} more households.`) : p.strength < 10 ? fail('STRENGTH', 'Their villages are too thin to spare anyone.') : null;
    case 'hospitium': return p.client ? fail('CLIENT', 'They are already your family’s guest-friends.') : purse(w).wealth < HOSPITIUM ? fail('FUNDS', `Gifts and a bronze token of guest-friendship cost ${HOSPITIUM} coins from the family purse.`) : null;
    case 'gifts': return p.stance !== 'hostile' ? fail('STANCE', `The ${d.name} are not at war with you.`) : !a.spend || w.treasury < 100 + p.strength * 3 ? fail('FUNDS', `Gifts to buy a truce cost ${100 + p.strength * 3} coins.`) : null;
    case 'parley': return p.stance !== 'hostile' ? fail('STANCE', `The ${d.name} are not at war with you.`) : null;
    case 'raid':
      if (!a.levy) return fail('AUTHORITY', 'Your office cannot lead men out.');
      if (p.stance !== 'hostile') return fail('STANCE', `The ${d.name} are not at war with you.`);
      if (!recent && !treatyAuthority(w)) return fail('LAW', 'Without the senate’s sanction a raid may only answer a raid made within the year.');
      return r.garrison < 40 && r.tumultusUntil <= w.day ? fail('MEN', 'A raid needs a garrison of 40 or a tumultus.') : null;
    case 'demand': return !['hostile', 'truce'].includes(p.stance) ? fail('STANCE', 'Only a beaten enemy pays tribute.') : p.strength >= 25 ? fail('STRENGTH', `The ${d.name} are too strong to submit (strength ${p.strength}; under 25 needed).`) : !treatyAuthority(w) ? fail('LAW', 'Imposing tribute needs the senate’s sanction or a prefect’s commission.') : null;
    case 'trade': return p.trade ? fail('OPEN', 'Trade is already open.') : !['friendly', 'tributary', 'ally'].includes(p.stance) ? fail('STANCE', `The ${d.name} will not trade while at odds with you.`) : !a.trade ? fail('AUTHORITY', 'Your office cannot open trade.') : null;
    case 'enlist': return !['friendly', 'ally'].includes(p.stance) ? fail('STANCE', `The ${d.name} will not serve you.`) : r.auxiliaUntil > w.day ? fail('SERVING', 'Auxiliaries are already serving.') : !a.levy || !a.spend || w.treasury < 150 ? fail('FUNDS', 'Pay for 30 auxiliaries for half a year: 150 coins.') : null;
    case 'alliance': return p.stance !== 'friendly' ? fail('STANCE', 'Only a friendly people can become allies.') : !treatyAuthority(w) ? fail('LAW', 'An alliance needs the senate’s sanction or a prefect’s commission.') : null;
    case 'war': return p.stance === 'hostile' ? fail('STANCE', 'You are already at war.') : !treatyAuthority(w) ? fail('LAW', 'Only the senate, or a prefect with its commission, declares war.') : null;
    case 'peace': return p.stance !== 'hostile' && p.stance !== 'truce' ? fail('STANCE', 'You are not at war.') : !treatyAuthority(w) ? fail('LAW', 'Peace needs the senate’s sanction or a prefect’s commission; buy a truce instead.') : null;
    default: return fail('MALFORMED', 'Unknown act.');
  }
}
export function executeRealm(w, c, ctx) {
  const r = w.settlement.realm, report = (...a) => ctx.report?.(...a);
  switch (c.type) {
    case 'realm.vessel': {
      const v = vesselOf(w, c.kind); w.treasury -= v.coins; w.timber -= v.timber; consumeCommodity(w, 'timber', v.timber);
      r.yard.push({ kind: c.kind, ready: w.day + v.days });
      report('economy', `${v.name} laid down`, `The hull will be ready in ${v.days} days.`); return;
    }
    case 'realm.voyage': {
      const market = marketOf(w, c.market), days = 2 * passage(w, c.market, c.mode) + 2, value = c.quantity ? cargoValue(w, c.market, c.good, c.quantity) : 0;
      const fee = c.hired ? carrierFee(w, c.market, c.quantity + c.backQuantity) : 0, cost = c.back ? importCost(w, c.back, c.backQuantity) : 0;
      if (c.quantity) { changePublic(w, c.good, -c.quantity); consumeCommodity(w, c.good, c.quantity); r.glut[c.market] = Math.min(60, r.glut[c.market] + Math.ceil(c.quantity / 10)); }
      w.treasury -= fee + cost;
      r.voyages.push({ id: r.nextVoyage++, carrier: c.hired ? 'hired' : CARRIERS[c.mode], mode: c.mode, market: c.market, good: c.good, quantity: c.quantity, value, back: c.back, backQuantity: c.backQuantity, returns: w.day + days });
      const out = c.quantity ? `${c.quantity} ${c.good} for ${market.name}, expected to fetch ${value} coins` : `In ballast for ${market.name}`, home = c.back ? `; ${c.backQuantity} ${c.back} to come home (${cost} coins)` : '';
      report('economy', c.mode === 'road' ? 'A caravan sets out' : 'A cargo sails', `${out}${home}${fee ? `; carrier’s fee ${fee}` : ''}. Back in ${days} days.`); return;
    }
    case 'realm.route': {
      w.treasury -= 150; r.routes.push(c.neighbor); r.routes.sort((a, b) => a - b);
      const rel = w.settlement.world?.relations[c.neighbor]; if (rel) rel.trust = clamp(rel.trust + 5, 0, 100);
      report('economy', `Trade route to ${w.neighbors[c.neighbor].name}`, `Merchants will come and go each month, paying dues at the market and bringing ${SPECIALTIES[c.neighbor % 4]}.`, 'significant'); return;
    }
    case 'realm.garrison': {
      const before = r.garrison; r.garrison = c.size; ctx.refresh?.();
      report('administration', c.size > before ? 'The garrison is reinforced' : 'Men stood down', `${c.size} men now stand guard. They eat ${Math.ceil(c.size / 2)} grain a month and do no farm work.`); return;
    }
    case 'realm.tumultus': {
      r.tumultusUntil = w.day + TUMULTUS_DAYS; r.tumultusLast = w.day; if (!favoured(w, 'mars')) bump(w, [-4, -2, 0]); ctx.refresh?.();
      report('administration', 'Tumultus declared', `Every man able to bear arms is called out for ${TUMULTUS_DAYS} days, without exemptions: defence +60, and half the town’s labour stands idle.`, 'urgent'); return;
    }
    case 'realm.people': { executePeople(w, c, ctx); return; }
    case 'realm.dedicate': {
      r.dedications.push({ tile: c.tile, god: c.god }); r.dedications.sort((a, b) => a.tile - b.tile); bump(w, [0, 0, 4]);
      report('religion', `Temple dedicated to ${godOf(w, c.god).name}`, godOf(w, c.god).gift, 'significant'); return;
    }
    case 'realm.vow': {
      if (c.act === 'make') { r.vow = { due: w.day + YEAR }; bump(w, [2, 0, 3]); report('religion', 'A vow for the town', 'Before the assembled people the magistrate vows games and a gift to the gods if the town comes through. The town takes heart. Pay 300 coins within the year.', 'significant'); }
      else { w.treasury -= 300; r.vow = null; bump(w, [3, 0, 6]); report('religion', 'The vow is paid', 'Games are held and a gift set up in the temple. The priests are content.'); }
      return;
    }
    case 'realm.rome': { executeRome(w, c, ctx); return; }
    case 'realm.house': { executeHouse(w, c, ctx); return; }
    case 'realm.sacra': { executeSacra(w, c, ctx); return; }
    case 'realm.enrol': { executeEnrol(w, c, ctx); return; }
  }
}
/** Free strangers entered as resident foreigners, with what they carry. One in five is a child. */
export function takeIn(w, n, means = 30) {
  for (const x of [incolae(w), w.society.aggregate.find(g => g.id === 0), w.cohorts[0]]) { x.count += n; x.wealth += n * means; }
  if (w.living) { const young = Math.floor(n / 5); w.living.ages[1] += n - young; w.living.ages[0] += young; w.living.tally.arrivals += n; }
}
function executePeople(w, c, ctx) {
  const r = w.settlement.realm, p = r.peoples[c.people], d = peopleDef(w, c.people), report = (...a) => ctx.report?.(...a);
  switch (c.act) {
    case 'gifts': w.treasury -= 100 + p.strength * 3; p.stance = 'truce'; p.truceUntil = w.day + 2 * YEAR; report('region', `Truce with the ${d.name}`, d.party ? 'They take the money, and promise to leave the town alone for two years.' : 'Gifts and hostages buy two years of peace.', 'significant'); break;
    case 'parley': {
      const defence = 10 + realmDefence(w);
      if (defence >= p.strength) { p.stance = 'truce'; p.truceUntil = w.day + YEAR; report('region', `The ${d.name} agree a truce`, `Seeing the town armed, their ${d.party ? 'officers' : 'elders'} accept a year’s truce.`, 'significant'); }
      else { p.strength = Math.min(90, p.strength + 5); report('region', `The ${d.name} send the envoys back`, `They judge the town weak (defence ${defence} against their ${p.strength}).`, 'significant'); }
      break;
    }
    case 'raid': {
      const force = Math.floor(r.garrison / 2) + (r.tumultusUntil > w.day ? 40 : 0) + Math.min(20, Math.floor(publicStock(w, 'arms') / 10)) + roll(w, 'realm-raid', w.day * 8 + c.people, 31);
      r.tally.raids++;
      if (force > p.strength) {
        const plunder = p.strength * 4; w.treasury += plunder; p.strength = Math.max(5, p.strength - 15); bump(w, [3, 2, 0]);
        report('region', `Raid on the ${d.name}`, d.party ? `The column surprises one of their camps and brings back arms and mules: ${plunder} coins of plunder. Their strength falls to ${p.strength}.` : `The column burns their villages and drives off cattle: ${plunder} coins of plunder. Their strength falls to ${p.strength}.`, 'significant');
      } else { r.garrison -= Math.floor(r.garrison / 4); p.strength = Math.min(90, p.strength + 5); bump(w, [-3, -1, 0]); ctx.refresh?.(); report('region', `The raid on the ${d.name} fails`, d.party ? 'They have been expecting it. The column comes home with dead and wounded.' : 'Ambushed in the hills, the column comes home with dead and wounded.', 'urgent'); }
      break;
    }
    case 'demand': p.stance = 'tributary'; report('region', `The ${d.name} submit`, `They will pay ${60 + p.strength * 3} coins a year.`, 'significant'); break;
    case 'trade': p.trade = true; report('economy', `Trade with the ${d.name}`, 'Their hides and wool reach the market: 8 leather and 6 coins of dues a month.'); break;
    case 'enlist': w.treasury -= 150; r.auxilia = 30; r.auxiliaUntil = w.day + YEAR / 2; report('administration', `Auxiliaries from the ${d.name}`, 'Thirty warriors serve the town for half a year: defence +30.'); break;
    case 'alliance': p.stance = 'ally'; report('region', `Alliance with the ${d.name}`, 'They will fight beside the town: defence +10, and no raids.', 'significant'); break;
    case 'war': p.stance = 'hostile'; p.trade = false; report('region', `War with the ${d.name}`, 'The town declares war.', 'urgent'); break;
    case 'peace': p.stance = 'friendly'; p.truceUntil = 0; report('region', `Peace with the ${d.name}`, 'A treaty ends the war.', 'significant'); break;
    case 'dues-light': case 'dues-custom': case 'dues-heavy': {
      p.dues = HAMLET_ACTS.indexOf(c.act);
      if (w.constitution && recordOf(w).status === 'command-post') { report('region', `Supplies from the ${d.name}`, `They will bring ${Math.floor(p.strength * DUES[p.dues].grain / 10)} grain a month to the post${p.dues === 2 ? '. They say it is more than they had agreed' : ''}.`); break; }
      report('region', `Dues of the ${d.name}`, `For the ager publicus they hold they will bring ${Math.floor(p.strength * DUES[p.dues].grain / 10)} grain a month${p.dues === 2 ? '. They say it is more than the land bears' : p.dues ? ', as is customary' : ', a token of whose land it is'}.`); break;
    }
    case 'hear': p.heard = w.day; p.temper = Math.min(100, p.temper + 10); bump(w, [1, 0, 0]); report('region', `Judgment among the ${d.name}`, 'You sit for two days under their oak: boundary stones, a debt, a stolen ox. Those the town had in chains for small wrongs are let go.'); break;
    case 'works': p.worked = w.day; p.temper -= 8; w.timber += 30; w.stone += 20; produceCommodity(w, 'timber', 30); produceCommodity(w, 'stone', 20); report('administration', `The ${d.name} give their days of labour`, 'Five days a man and three a yoke of oxen, as those who hold land in the territory owe: they cut and cart 30 timber and 20 stone for the town’s works.'); break;
    case 'settle': {
      w.treasury -= SETTLE_COST; p.strength -= 2; p.temper = Math.min(100, p.temper + 5);
      takeIn(w, SETTLERS);
      ctx.refresh?.(); report('population', `${SETTLERS} households of the ${d.name} move into the town`, 'They are entered as resident foreigners: free, taxed and liable for the town’s works, but without the vote until they are enrolled.'); break;
    }
    case 'hospitium': pay(w, HOSPITIUM); p.client = true; p.temper = Math.min(100, p.temper + 15); report('region', `Guest-friendship with the ${d.name}`, 'Your house and their elders exchange tokens. They will bring your family a gift each year, and look to it against any magistrate who presses them too hard.', 'significant'); break;
  }
}
function executeRome(w, c, ctx) {
  const r = w.settlement.realm, f = r.rome.friends[c.friend], report = (...a) => ctx.report?.(...a);
  if (c.act === 'gift') { w.treasury -= 100; f.favour = Math.min(100, f.favour + 8); r.rome.influence = Math.min(100, r.rome.influence + 2); report('politics', `A gift for ${f.name}`, `Favour ${f.favour}.`); return; }
  if (c.act === 'envoy') { w.treasury -= 60; r.rome.envoy = w.day; r.rome.influence = Math.min(100, r.rome.influence + 5); for (const x of r.rome.friends) x.favour = Math.min(100, x.favour + 2); report('politics', 'Envoys to the senate', 'Your envoys are heard and your friends greet them.'); return; }
  const q = REQUESTS[c.act]; r.rome.influence -= q.cost; f.favour = Math.max(0, f.favour - 5);
  if (c.act === 'relief') r.reliefUntil = w.day + 60;
  else if (c.act === 'grain') { w.grain += 600; w.stats.grainLedger.imports += 600; }
  else if (c.act === 'colonists') { const co = w.cohorts; co[1].count += 25; co[1].wealth += 25 * 80; co[0].count += 15; co[0].wealth += 15 * 30; ctx.refresh?.(); }
  else if (c.act === 'funds') w.treasury += 500;
  else r.sanctionUntil = w.day + 2 * YEAR;
  report('politics', `${f.name} wins your request`, q.text, 'significant');
}

// ── Petitions ─────────────────────────────────────────────────────────────
// Each choice is data: costs, gains, faction changes, the neighbour's trust or a people's stance.
const ch = (id, label, description, o = {}) => ({ id, label, description, ...o });
/** The two ways to quarter an army for so many days: on the householders, or in a camp fed from the granary, the soldiers spending their pay at the market. */
const quarters = (days, grain, spent) => [
  ch('houses', 'Billet them on the householders', `Soldiers under every roof for ${days} days. It costs the treasury nothing; the people and the owners resent it, and something will be broken. Defence +${QUARTERED_DEFENCE} while they stay; influence +3.`, { quarter: days, damage: 1, influence: 3, support: [-6, -3, 0] }),
  ch('camp', `A camp outside the walls, fed from the granary · ${grain} grain`, `Forty men build it and serve it for a month. The soldiers spend their pay at your market: ${spent} coins. Defence +${QUARTERED_DEFENCE} while they stay; influence +5.`, { quarter: days, grain, men: 40, coins: -spent, influence: 5, support: [1, 0, 0] })];
export const REALM_PETITIONS = Object.freeze({
  'neighbour-famine': { neighbour: true, title: 'Famine at {n}', text: '{n} has eaten its seed corn and asks for grain.', choices: [
    ch('send', 'Send 300 grain', 'A gift remembered for a generation: trust +15, influence +2.', { grain: 300, trust: 15, influence: 2 }),
    ch('sell', 'Sell 300 grain', 'At a fair price: coins now, trust +3.', { grain: 300, coins: -240, trust: 3 }),
    ch('refuse', 'Refuse', 'Keep the stores: trust −8.', { trust: -8 })] },
  'neighbour-festival': { neighbour: true, title: 'A festival at {n}', text: '{n} invites your magistrates to its festival.', choices: [
    ch('attend', 'Attend with gifts · 60 coins', 'Trust +8; common households +2.', { coins: 60, trust: 8, support: [2, 0, 1] }),
    ch('decline', 'Decline', 'Trust −2.', { trust: -2 })] },
  'portent': { title: 'A prodigy', text: 'Lightning has struck the temple on the citadel, and a lamb has been born with two heads. The priests ask whether the town will report it to Rome, where the senate decides which prodigies are public and how to expiate them.', choices: [
    ch('report', 'Report it to the senate', 'The senate accepts it as a public prodigy and the pontifices prescribe the expiation: influence +2, priests +2.', { influence: 2, support: [0, 0, 2] }),
    ch('expiate', 'Expiate it here · 40 coins', 'The town’s own priests sacrifice: priests +4, commons +1.', { coins: 40, support: [1, 0, 4] }),
    ch('ignore', 'Let it pass', 'The priests murmur that the gods have been slighted: priests −4.', { support: [0, 0, -4] })] },
  'boundary-stones': { neighbour: true, title: 'Boundary stones moved', text: 'Farmers from {n} have moved the boundary stones of the colony’s fields.', choices: [
    ch('arbitrate', 'Ask Rome to arbitrate · 5 influence', 'The senate sends commissioners to walk the line and fix it, as the Minucii did between Genua and its neighbours in 117: trust +5, landed council +2.', { influence: -5, trust: 5, support: [0, 2, 0] }),
    ch('concede', 'Concede the strip', 'Landed council −4; trust +10.', { trust: 10, support: [0, -4, 0] }),
    ch('insist', 'Reset the stones', 'Landed council +3; trust −10, resentment +10.', { trust: -10, resentment: 10, support: [0, 3, 0] })] },
  'neighbour-help': { neighbour: true, title: '{n} asks for help', text: 'Raiders threaten {n}; its magistrates ask for men.', choices: [
    ch('send', 'Send 40 men for a month', 'Trust +15, influence +3; the men leave the fields.', { men: 40, trust: 15, influence: 3, support: [-2, 0, 0] }),
    ch('grain', 'Send 150 grain instead', 'Trust +6.', { grain: 150, trust: 6 }),
    ch('refuse', 'Refuse', 'Trust −10.', { trust: -10 })] },
  'foreign-ship': { needs: 'landing', good: true, title: 'A foreign ship in port', text: 'A merchant from overseas offers 60 {g} at a good price.', choices: [
    ch('buy', 'Buy the cargo', 'Pay four-fifths of the market price.', { buy: 60 }),
    ch('dues', 'Charge harbour dues · +40 coins', 'The merchant pays and sells to private buyers.', { coins: -40 }),
    ch('away', 'Send it away', 'Nothing changes.')] },
  'caravan-arrives': { needs: 'road', neighbour: true, good: true, title: 'A caravan from {n}', text: 'Traders from {n} arrive at the market with 50 {g}.', choices: [
    ch('buy', 'Buy for the public stores', 'Pay four-fifths of the market price.', { buy: 50 }),
    ch('toll', 'Levy a toll · +30 coins', 'Trust −3.', { coins: -30, trust: -3 }),
    ch('welcome', 'Welcome them', 'Trust +5.', { trust: 5 })] },
  'people-envoys': { needs: 'hostile', title: 'Envoys of the {p}', text: 'Envoys of the {p} come to the forum: pay, and their young men stay at home.', choices: [
    ch('pay', 'Pay them off', 'A year’s truce for coins (100 plus 2 for each point of their strength).', { truce: true }),
    ch('refuse', 'Refuse', 'Their strength +5; expect raids.', { strength: 5 })] },
  // Town life. Nothing here needs a neighbour; each answer trades one constituency's goodwill, coin or grain for another's.
  'grain-dealers': { title: 'Dealers hold back grain', text: 'With prices rising, dealers are keeping grain off the market. The aediles ask what to do (Livy 38.35 records fines on grain dealers in 189 BCE).', choices: [
    ch('fine', 'Fine the hoarders · +80 coins', 'The fines come to the treasury; the commons approve and the landed council does not.', { coins: -80, support: [3, -4, 0] }),
    ch('release', 'Open the public granary · 200 grain', 'Public grain at the old price shames the dealers.', { grain: 200, support: [5, 0, 0] }),
    ch('leave', 'Leave the market alone', 'The owners are content; the poor go short.', { support: [-4, 2, 0] })] },
  'players': { title: 'Players at the gate', text: 'A troupe of Oscan players offers to stage Atellan farces at the next nundinae: masks, a glutton, a hunchback and an old fool.', choices: [
    ch('hire', 'Hire them for the town · 40 coins', 'A day of laughter for everyone.', { coins: 40, support: [3, 0, 0] }),
    ch('hat', 'Let them pass the hat', 'The crowd pays; the priests frown at the jokes.', { support: [1, 0, -1] }),
    ch('away', 'Send them on', 'The young grumble.', { support: [-1, 0, 1] })] },
  'omen': { title: 'A prodigy is reported', text: 'A statue is said to have sweated, and a mule to have foaled. The priests want it expiated before worse follows (Livy lists such reports year by year).', choices: [
    ch('expiate', 'Sacrifice full-grown victims · 60 coins', 'The town is calmed.', { coins: 60, support: [1, 0, 4] }),
    ch('rome', 'Refer it to the pontifices at Rome · 2 influence', 'The proper course; the answer is slow.', { influence: -2, support: [0, 0, 2] }),
    ch('ignore', 'Dismiss the story', 'The priests and the fearful are offended.', { support: [-1, 0, -4] })] },
  'washout': { neighbour: true, title: 'The road to {n} is cut', text: 'Winter rain has washed out a stretch of the road to {n}. Carts are turning back.', choices: [
    ch('men', 'Send 30 men for a month', 'The town mends its own road: trust +5, landed council +2.', { men: 30, trust: 5, support: [0, 2, 0] }),
    ch('contract', 'Let a contract · 80 coins', 'A contractor does the work: trust +5.', { coins: 80, trust: 5 }),
    ch('wait', 'Wait for them to mend it', 'Trust −4; carters and owners complain.', { trust: -4, support: [-1, -2, 0] })] },
  'collegium': { title: 'The fullers ask for a collegium', text: 'The fullers and dyers ask leave to form an association with a common chest, a feast day and a burial fund.', choices: [
    ch('patron', 'Allow it and be its patron · 50 coins', 'Your name goes on their notice board.', { coins: 50, support: [4, 0, 1] }),
    ch('allow', 'Allow it', 'The trades are pleased; the council mutters about clubs.', { support: [2, -1, 0] }),
    ch('forbid', 'Forbid it', 'The council approves; the trades do not.', { support: [-3, 2, 0] })] },
  'marriage': { neighbour: true, title: 'A match with {n}', text: 'A leading family of {n} proposes a marriage with one of the colony’s houses and looks to the town for a gift worthy of it.', choices: [
    ch('gift', 'A public gift · 100 coins', 'Trust +12; the landed council is flattered.', { coins: 100, trust: 12, support: [0, 3, 0] }),
    ch('bless', 'Good wishes only', 'Trust +3.', { trust: 3 }),
    ch('decline', 'Discourage it', 'Trust −5.', { trust: -5, support: [0, -1, 0] })] },
  'schoolmaster': { title: 'A Greek schoolmaster', text: 'A freedman from Tarentum offers to teach letters and reckoning in the forum portico for a fee (Plutarch says the first fee-paying school at Rome opened about 230 BCE).', choices: [
    ch('hire', 'Pay him from public funds · 60 coins', 'Sons of traders and owners learn their letters.', { coins: 60, support: [1, 2, 0] }),
    ch('allow', 'Let him teach for fees', 'Those who can pay, do.', { support: [0, 1, 0] }),
    ch('away', 'Send him away', 'Old-fashioned fathers approve.', { support: [0, 0, 1] })] },
  'censors': { title: 'The censors ask for the lists', text: 'Rome’s censors require the colony’s sworn lists of citizens and property, brought to the city by its own magistrates (Livy 29.15, 29.37).', choices: [
    ch('prompt', 'Send them promptly · 40 coins', 'Clerks and a journey: influence +3.', { coins: 40, influence: 3 }),
    ch('late', 'Send them when the harvest is in', 'No cost; influence −3.', { influence: -3 })] },
  'wolves': { title: 'Wolves among the flocks', text: 'Wolves have come down from the hills and are taking sheep at night (Varro, On Agriculture 2.9, on dogs kept against them).', choices: [
    ch('hunt', 'Send 20 men to hunt for a month', 'Herdsmen and owners are grateful.', { men: 20, support: [1, 2, 0] }),
    ch('bounty', 'Offer a bounty · 30 coins', 'The shepherds do the work.', { coins: 30, support: [0, 1, 0] }),
    ch('ignore', 'Leave it to the shepherds', 'The owners count their losses.', { support: [0, -2, 0] })] },
  'games-abroad': { neighbour: true, title: 'Games at {n}', text: '{n} holds games for its founder’s day and invites the colony’s young men to run and wrestle.', choices: [
    ch('send', 'Send a team with prizes · 40 coins', 'Trust +6; the commons cheer.', { coins: 40, trust: 6, support: [2, 0, 0] }),
    ch('go', 'Let those go who wish', 'Trust +2.', { trust: 2 }),
    ch('forbid', 'Keep them at their work', 'Trust −3.', { trust: -3, support: [-2, 0, 0] })] },
  'grain-fleet': { needs: 'landing', title: 'Storm-bound ships', text: 'Ships carrying grain for Rome have run into the roads to ride out a storm. Their masters ask for food and water for the crews.', choices: [
    ch('supply', 'Feed the crews · 100 grain', 'The praetor will hear of it: influence +4.', { grain: 100, influence: 4 }),
    ch('dues', 'Charge anchorage · +50 coins', 'Coin now; influence −2.', { coins: -50, influence: -2 }),
    ch('nothing', 'Let them shift for themselves', 'Nothing changes.')] },
  'wreck': { needs: 'landing', title: 'A wreck on the shore', text: 'A merchantman has broken up on the rocks. Her cargo is washing ashore and the crew have reached land.', choices: [
    ch('restore', 'Guard the cargo for its owners', 'An honest name travels: influence +2, priests +1.', { influence: 2, support: [0, 0, 1] }),
    ch('salvage', 'Claim salvage for the town · +70 coins', 'The custom of the coast; the priests call it robbery.', { coins: -70, support: [1, 0, -2] }),
    ch('shelter', 'Shelter the crew · 30 grain', 'Commons +1, priests +1.', { grain: 30, support: [1, 0, 1] })] },
  'rival-feast': { title: 'A rival feasts the commons', text: 'A household that wants your office has set tables in the forum: bread, pork and wine for all comers, and its name on every lip.', choices: [
    ch('match', 'Give a better dinner · 90 coins', 'The commons remember the last meal best.', { coins: 90, support: [4, 0, 0] }),
    ch('denounce', 'Speak against bought votes', 'Council and priests nod; the diners do not.', { support: [-2, 2, 1] }),
    ch('ignore', 'Let it pass', 'The rival gains ground with the commons.', { support: [-3, 0, 0] })] },
  'rival-suit': { title: 'A suit against your steward', text: 'A rival accuses your steward of moving a boundary stone. The case will be heard in the forum, before everyone.', choices: [
    ch('settle', 'Pay the claim quietly · 70 coins', 'It goes no further.', { coins: 70 }),
    ch('plead', 'Plead it yourself', 'A good speech wins the crowd and makes an enemy on the council.', { support: [3, -3, 0] }),
    ch('patron', 'Ask a patron at Rome to write · 3 influence', 'The suit is dropped.', { influence: -3, support: [0, 1, 0] })] },
  // Decrees of Rome on their dates. Each town hears them once, in the month they fall.
  bacchanalia: { yearBCE: 186, at: 150, title: 'The senate’s decree on the Bacchanalia', text: 'The consuls’ letter is read in the forum. The Bacchic lodges are to be broken up throughout Italy; no more than five may meet for the rites without leave of the senate, and there is to be no common chest or priest (Livy 39.14–18; the bronze from Tiriolo).', choices: [
    ch('enforce', 'Enforce it to the letter', 'Shrines are pulled down and names taken. Rome is satisfied: influence +4.', { influence: 4, support: [-3, 1, 2] }),
    ch('lenient', 'Post the decree and look away', 'The worshippers are grateful; someone will write to Rome. Influence −5.', { influence: -5, support: [3, 0, -2] }),
    ch('petition', 'Petition for an old shrine to stand · 60 coins', 'The decree allows it, with the senate’s leave.', { coins: 60, support: [1, 0, 1] })] },
  // Fire, flood and shaking earth. `hazard` names a danger the town's country is known for (see `hazards` in the town registry);
  // `places` limits a dated disaster to the towns it reached. Left unanswered, a disaster takes its `unanswered` course.
  'earthquake': { hazard: 'quake', unanswered: 'leave', title: 'The earth shakes', text: 'In the night the ground moved. Roof tiles came down in the streets and walls have cracked from top to bottom. At Rome an earthquake is answered with a holy day proclaimed to no named god, since no one knows which god shakes the earth (Gellius 2.28).', choices: [
    ch('rebuild', 'Shore up and rebuild · 200 coins', 'Public gangs prop the worst walls before they fall. Two buildings are damaged.', { coins: 200, damage: 2, support: [1, 0, 1] }),
    ch('feriae', 'Proclaim a holy day · 60 coins', 'The town prays and no work is done. Four buildings are damaged, and owners mend their own.', { coins: 60, damage: 4, support: [0, 0, 4] }),
    ch('leave', 'Let each mend his own', 'Four buildings are damaged. The poor sleep in the open.', { damage: 4, support: [-3, -1, -2] })] },
  'flood': { hazard: 'flood', unanswered: 'wait', title: 'The river is over its banks', text: 'Days of rain in the hills have brought the river down brown and fast. It is into the low fields and rising toward the stores.', choices: [
    ch('banks', 'Raise the banks · 120 coins', 'Hired gangs work through the night with hurdles and earth. A twentieth of the public grain is spoiled.', { coins: 120, spoil: 5, damage: 1 }),
    ch('wait', 'Wait for it to fall', 'A sixth of the public grain is spoiled and the estates lose stores.', { spoil: 16, blight: 8, damage: 2, support: [-1, -2, 0] })] },
  'tempest': { hazard: 'tempest', needs: 'landing', unanswered: 'leave', title: 'A gale on the coast', text: 'A storm out of the south-west has driven boats ashore and broken the moorings. The boatmen ask the town to help haul and mend before the next blow.', choices: [
    ch('haul', 'Haul and mend · 90 coins', 'Every boat is saved; the waterfront is knocked about.', { coins: 90, damage: 1, support: [2, 0, 0] }),
    ch('leave', 'It is the owners’ loss', 'A boat lying idle is lost.', { wreck: true, damage: 1, support: [-3, 0, 0] })] },
  'locusts': { hazard: 'locusts', unanswered: 'nothing', title: 'Locusts on the wind', text: 'A cloud of locusts has come in from the sea and settled on the crops. When they covered Apulia in 173 BCE a praetor was sent to raise men and gather them up (Livy 42.10).', choices: [
    ch('gather', 'Call out the people to gather them', 'Sixty men beat the fields for a month. The estates lose a little.', { men: 60, blight: 4 }),
    ch('pray', 'Vow a sacrifice · 60 coins', 'The swarm moves on when it has eaten. The estates lose a seventh of their stores.', { coins: 60, blight: 14, support: [0, 0, 3] }),
    ch('nothing', 'Leave it to the farmers', 'The estates lose a fifth of their stores.', { blight: 20, support: [-2, -3, 0] })] },
  'quakes-217': { yearBCE: 217, at: 100, places: ['cosa-218', 'placentia-218', 'alba-fucens-303', 'paestum-273', 'brundisium-244', 'tarraco-218'], unanswered: 'leave', title: 'A year of earthquakes', text: 'The earth has shaken all over Italy this year: fifty-seven shocks were reported at Rome (Pliny, Natural History 2.200). One struck while the armies fought at Lake Trasimene and neither side felt it (Livy 22.5).', choices: [
    ch('rebuild', 'Shore up and rebuild · 200 coins', 'Two buildings are damaged.', { coins: 200, damage: 2, support: [1, 0, 1] }),
    ch('leave', 'Let each mend his own', 'Five buildings are damaged, and people say the gods have turned against Rome.', { damage: 5, support: [-2, -1, -4] })] },
  'quakes-193': { yearBCE: 193, at: 60, places: ['cosa-218', 'fregellae-209', 'alba-fucens-303', 'paestum-273', 'placentia-218', 'brundisium-244', 'puteoli-194'], unanswered: 'leave', title: 'Earthquakes without end', text: 'Shocks are reported so often that at Rome the senate cannot sit for the holy days they require. The consuls have forbidden anyone to report a new earthquake on a day already given to expiating another (Livy 34.55).', choices: [
    ch('feriae', 'Keep the holy days · 80 coins', 'Work stops and the town prays. Three buildings are damaged.', { coins: 80, damage: 3, support: [-1, -1, 5] }),
    ch('leave', 'Carry on working', 'Three buildings are damaged. The priests protest.', { damage: 3, support: [0, 1, -5] })] },
  'locusts-173': { yearBCE: 173, at: 150, places: ['brundisium-244'], unanswered: 'nothing', title: 'Locusts over Apulia', text: 'Clouds of locusts have come in from the sea and cover the fields of Apulia. The senate sends Gnaeus Sicinius, praetor elect, with authority to raise a great number of men to gather them (Livy 42.10).', choices: [
    ch('gather', 'Send men to the praetor', 'Sixty men work under him for a month. The estates lose a little.', { men: 60, blight: 4, influence: 3 }),
    ch('nothing', 'Keep our men at home', 'The estates lose a fifth of their stores.', { blight: 20, support: [-2, -3, 0] })] },
  'spear-169': { yearBCE: 169, at: 60, places: ['fregellae-209'], unanswered: 'leave', title: 'The spear that burned', text: 'Lucius Atreus reports that a spear he had bought for his son, a soldier, burned in his house for more than two hours in broad daylight, and no part of it was consumed. At Rome the report is set aside: Fregellae is Latin, and a portent on foreign soil is no business of the Roman people (Livy 43.13).', choices: [
    ch('expiate', 'Expiate it ourselves · 60 coins', 'The town’s own priests sacrifice. Priests and people are reassured.', { coins: 60, support: [2, 0, 4] }),
    ch('leave', 'Let it lie, as Rome does', 'The priests murmur that the gods have been slighted.', { support: [-1, 0, -3] })] },
  'mutina-91': { yearBCE: 91, at: 200, places: ['placentia-218'], unanswered: 'leave', title: 'The mountains at Mutina', text: 'Travellers on the Aemilian road saw two hills near Mutina rush together with a crash, fire and smoke rising between them; the farms below were crushed and animals killed (Pliny, Natural History 2.199). The shock was felt along the whole road.', choices: [
    ch('rebuild', 'Shore up and rebuild · 160 coins', 'One building is damaged.', { coins: 160, damage: 1, support: [1, 0, 1] }),
    ch('leave', 'Let each mend his own', 'Three buildings are damaged.', { damage: 3, support: [-2, 0, -3] })] },
  // Armies. A colony paid Rome no tax, but it fed and lodged the armies of the Roman people when they passed or wintered.
  'army-winter': { needs: 'war', unanswered: 'houses', title: 'An army will winter here', text: 'A legate rides in ahead of the column: the army is to winter in your territory, and he has come to mark out quarters. After the Trebia one consul’s army wintered at Placentia and Scipio took his across the Po to Cremona, so that one colony should not bear the winter quarters of two armies (Livy 21.56).',
    choices: [...quarters(90, 400, 150), ch('plead', 'Ask your patron to have them sent elsewhere · 12 influence', 'The army winters on a neighbour.', { influence: -12 })] },
  'army-march': { needs: 'war', unanswered: 'refuse', title: 'A column on the road', text: 'A quaestor marching with reinforcements asks for grain and carts. He will pay the price the senate sets, which is not the market’s.', choices: [
    ch('sell', 'Sell him 200 grain', 'At the senate’s price: 120 coins. Influence +2.', { grain: 200, coins: -120, influence: 2 }),
    ch('give', 'Give 200 grain freely', 'A gift the commander will report at Rome: influence +6.', { grain: 200, influence: 6 }),
    ch('refuse', 'The granary cannot spare it', 'He marches on with a poor report of you: influence −5.', { influence: -5, support: [1, 0, 0] })] },
  'placentia-218': { yearBCE: 218, at: 300, places: ['placentia-218'], unanswered: 'houses', title: 'The beaten army falls back on the colony', text: 'Beaten on the Trebia in the snow, the legions fall back on Placentia. Scipio, still suffering from his wound, takes his own army on across the Po to Cremona so that one colony need not bear the winter quarters of two; the other winters on you (Livy 21.56).', choices: quarters(90, 400, 150) },
  'tarraco-218': { yearBCE: 218, at: 270, places: ['tarraco-218'], unanswered: 'houses', title: 'Scipio winters at Tarraco', text: 'Gnaeus Scipio has beaten Hanno at Cissa and taken the country north of the Ebro. He brings the army back to winter at Tarraco and divides the booty equally among the men (Polybius 3.76; Livy 21.61).', choices: quarters(90, 400, 150) },
  'brundisium-200': { yearBCE: 200, at: 190, places: ['brundisium-244'], unanswered: 'houses', title: 'The legions for Macedon', text: 'The consul Sulpicius Galba brings two legions to Brundisium to cross against King Philip. The people were slow to vote the war, and they sail late in the year (Livy 31.14, 31.22).', choices: quarters(30, 250, 200) },
  'aquileia-178': { yearBCE: 178, at: 60, places: ['aquileia-181'], unanswered: 'houses', title: 'The consul marches on the Histri', text: 'The consul Manlius Vulso has set out from Aquileia against the Histri without waiting for the senate. His supply ships use your landing and his sick are carried back to the town (Livy 41.1).', choices: quarters(60, 300, 150) },
  'magistrate-lodging': { yearBCE: 173, at: 150, places: ['cosa-218', 'fregellae-209', 'alba-fucens-303', 'paestum-273', 'placentia-218', 'brundisium-244', 'aquileia-181'], unanswered: 'custom', title: 'A magistrate writes ahead', text: 'The consul Postumius, angry with Praeneste, ordered its magistrate to come out and meet him, to lodge him at public cost and to have pack-animals ready. No one before him had put the allies to any expense (Livy 42.1). Now a praetor on the road writes to you in the same terms.', choices: [
    ch('comply', 'Lodge him at public cost · 80 coins', 'The precedent stands, and others will use it: influence +2.', { coins: 80, influence: 2, support: [-1, -1, 0] }),
    ch('custom', 'Send a mule, and your guest-friend’s door', 'As the custom was: one mule from each town, and a private host. He takes it ill: influence −4.', { influence: -4, support: [2, 1, 0] })] },
  'latins-187': { yearBCE: 187, at: 120, places: ['cosa-218', 'fregellae-209', 'alba-fucens-303', 'paestum-273', 'placentia-218', 'brundisium-244'], unanswered: 'leave', title: 'Latins sent home from Rome', text: 'The Latin towns complain that their people have moved to Rome and been entered in its census. The praetor finds twelve thousand and sends them home (Livy 39.3.4–6). Some of them are yours.', choices: [
    ch('welcome', 'Take them back and give them land · 120 coins', 'Families return to the colony; the commons are glad of it.', { coins: 120, support: [3, 0, 1] }),
    ch('leave', 'Let them find their own way', 'They come back poorer and resentful.', { support: [-2, 1, 0] })] },
  'gracchan-133': { yearBCE: 133, at: 150, places: ['cosa-218', 'fregellae-209', 'alba-fucens-303', 'paestum-273', 'placentia-218', 'brundisium-244', 'aquileia-181'], unanswered: 'resist', title: 'The land commissioners', text: 'By the law of the tribune Tiberius Gracchus no one may hold more than 500 iugera of ager publicus, with 250 more for each of two sons. Three commissioners are marking out the rest for poor citizens with boundary stones (Appian, Civil Wars 1.9–11; Plutarch, Tiberius Gracchus 8–13). They have come to survey the territory.', choices: [
    ch('comply', 'Open the registers to them', 'Public land above the limit goes to the landless: no house keeps more than 1,000 iugera. The commons cheer; the landed do not.', { landCap: 1000, influence: 3, support: [5, -5, 0] }),
    ch('resist', 'Protest that the land is the colony’s', 'The surveyors leave the town’s land alone for now, and the commission marks you as obstructive.', { influence: -4, support: [-3, 4, 0] })] },
  'allies-129': { yearBCE: 129, at: 90, places: ['cosa-218', 'fregellae-209', 'alba-fucens-303', 'paestum-273', 'placentia-218', 'brundisium-244', 'aquileia-181'], unanswered: 'leave', title: 'The allies’ champion', text: 'The allies and Latins complain that the land commission takes land they have held for generations. Scipio Aemilianus takes up their cause, and the commissioners’ power to judge disputes passes to the consuls (Appian, Civil Wars 1.19).', choices: [
    ch('envoys', 'Send envoys to Scipio · 40 coins', 'Your complaint is heard: influence +2, and the landed are pleased.', { coins: 40, influence: 2, support: [0, 3, 0] }),
    ch('leave', 'Wait and see', 'Nothing changes.')] },
  'lex-fannia': { yearBCE: 161, at: 120, title: 'A law against costly dinners', text: 'The consul Fannius has carried a law limiting what may be spent on a dinner: a hundred asses on festival days, far less on others, and no fowl but a single hen that has not been fattened (Gellius 2.24; Pliny, Natural History 10.139).', choices: [
    ch('adopt', 'Adopt the limit for the town', 'Old-fashioned men approve; the best tables grumble.', { influence: 2, support: [1, -3, 1] }),
    ch('ignore', 'It is a law for Rome', 'Nothing changes here.')] },
  'citizenship-90': { yearBCE: 90, at: 270, places: ['cosa-218', 'alba-fucens-303', 'paestum-273', 'placentia-218', 'brundisium-244', 'aquileia-181'], title: 'The Julian law', text: 'With half of Italy in arms against Rome, the consul Lucius Caesar has carried a law: the Latins, and the allies who have kept faith, shall have the Roman citizenship if their community votes to accept it (Cicero, Pro Balbo 21; Appian, Civil Wars 1.49).', choices: [
    ch('accept', 'Put it to the vote and accept', 'The colony becomes a municipium and every Latin of the town a Roman citizen. The commons gain a vote at Rome; the old families lose a little of their own town.', { enfranchise: true, influence: 6, support: [5, -2, 0] }),
    ch('delay', 'Keep the old charter for now', 'At Heraclea and Naples many preferred the freedom of their treaty. Rome notes the hesitation: influence −4.', { influence: -4, support: [-2, 2, 0] })] },
  'sullan-veterans': { yearBCE: 81, at: 120, title: 'Sulla’s commissioners arrive', text: 'Commissioners of the dictator are measuring land for his discharged soldiers and ask which estates the town will give up (Appian, Civil Wars 1.96, 1.100).', choices: [
    ch('comply', 'Give up public land', 'The veterans are settled without bloodshed: influence +5.', { influence: 5, support: [-2, -1, 0] }),
    ch('bribe', 'Pay to be passed over · 200 coins', 'The surveyors find better land elsewhere.', { coins: 200, support: [1, 2, 0] }),
    ch('resist', 'Protest to the senate', 'Dangerous under a dictator: influence −8.', { influence: -8, support: [2, 1, 0] })] },
  'triumviral-land': { yearBCE: 41, at: 120, title: 'Land for the triumvirs’ soldiers', text: 'Eighteen towns are to lose their land to the veterans of Philippi. Envoys from all Italy crowd Rome to plead; yours must decide what to say (Appian, Civil Wars 4.3; 5.12–13).', choices: [
    ch('plead', 'Send envoys with gifts · 150 coins', 'A patron speaks for the town.', { coins: 150, influence: 2, support: [1, 1, 0] }),
    ch('billet', 'Offer to quarter soldiers instead · 200 grain', 'The land stays; the soldiers eat.', { grain: 200, support: [-2, 1, 0] }),
    ch('submit', 'Submit to the surveyors', 'The owners are bitter.', { influence: 3, support: [-1, -4, 0] })] },
  // A first dilemma for each town, a month after the campaign opens, from what the sources say of its founding.
  'night-liris': { yearBCE: 320, at: 86, places: ['fregellae-328'], people: 0, unanswered: 'risk', title: 'Footsteps before dawn', text: 'Dogs have begun barking at the rear approach. A trader says the Samnites have guides from Satricum. In the dark no one can tell how many men are coming. In Livy’s account the fighting reached the rooftops (9.12).', choices: [
    ch('watch', 'Double the watch · 45 men', 'Every path up the terrace has eyes on it. Work in the fields must wait.', { men: 45, strength: -9, support: [1, 2, 0] }),
    ch('families', 'Give the households supplies to stand guard · 140 grain', 'Ladders go up against the roofs. The households stand by one another.', { grain: 140, strength: -4, support: [4, -2, 0] }),
    ch('risk', 'Wait for daylight', 'The dogs are quiet. In the first light you can see the prints of many feet.', { strength: 12, support: [-4, -3, 0] })] },
  'open-anxur': { town: 'tarracina-329', day: 30, title: 'Half a field under water', text: 'Two iugera apiece, the commissioners said. After the rain one man can stand on the edge of his lot and see the frogs swimming where he meant to sow. He has brought the measuring cord. Four other men are waiting behind him.', choices: [
    ch('ditch', 'Cut a ditch for all five holdings · 70 coins', 'The water runs down through the reeds. The men who dug the ditch expect to share the hay.', { coins: 70, support: [3, -1, 0] }),
    ch('seed', 'Advance seed for a second sowing · 90 grain', 'The men go home with sacks on their backs and the same boundaries.', { grain: 90, support: [2, 1, 0] }),
    ch('lots', 'Let the lots stand as drawn', 'The cord goes back into its bag. The holders of dry land have kept their ground.', { support: [-3, 3, 0] })] },
  'open-liris': { town: 'fregellae-328', day: 30, people: 1, title: 'An ox on the other bank', text: 'A man of Fabrateria has brought a yoke down to the water. He lent a red ox to a household here before our arrival. The animal is now pulling a settler’s plough. Both men say they know the nick on its ear.', choices: [
    ch('witness', 'Bring the old drovers across as witnesses · 45 coins', 'Two drovers know the cut. They also remember a debt for winter fodder.', { coins: 45, strength: -3, support: [2, 0, 0] }),
    ch('yoke', 'Let the men finish sowing together', 'The yoke fits. There will be another reckoning at harvest.', { strength: -1, support: [2, -2, 0] }),
    ch('keep', 'Leave the ox where it stands', 'The man turns for home. Next time, he says, he will come with his brothers.', { strength: 5, support: [-2, 3, 0] })] },
  'open-alba': { town: 'alba-fucens-303', day: 30, people: 0, title: 'The Aequi watch the walls go up', text: 'Six thousand colonists are building in Aequian country, and the Aequi “bore it ill that a colony like a fortress had been planted in their land” (Livy 10.1). Their scouts are on the ridge.', choices: [
    ch('guard', 'Keep 40 men under arms for a month', 'The work slows; the Aequi think again.', { men: 40, strength: -6, support: [0, 2, 0] }),
    ch('gifts', 'Send gifts to their chiefs · 80 coins', 'Bought quiet.', { coins: 80, strength: -3 }),
    ch('work', 'Every hand to the walls', 'The Aequi gather.', { strength: 6, support: [1, 0, 0] })] },
  'open-paestum': { town: 'paestum-273', day: 30, title: 'The old citizens and the new', text: 'Poseidonia was Greek, then Lucanian; now Latin colonists hold its council. The old families ask to keep their priesthoods and their place at the festivals (Aristoxenus, in Athenaeus 14.632, on Poseidonians who remember their Greek rites).', choices: [
    ch('share', 'Keep the old cults beside the new', 'The temples are full; some colonists mutter.', { support: [2, -1, 3] }),
    ch('feast', 'A common festival for all · 50 coins', 'One table, two languages.', { coins: 50, support: [2, 1, 1] }),
    ch('latin', 'Latin rites and Latin magistrates only', 'The council approves; the old town is sullen.', { support: [-3, 2, -1] })] },
  'open-cosa': { town: 'cosa-218', day: 30, title: 'Hannibal is over the Alps', text: 'News comes up the coast road that Hannibal has crossed into Italy. The colony stands on its rock above the lagoon with half a harvest in store.', choices: [
    ch('watch', 'Post 30 men on the walls for a month', 'The town sleeps better.', { men: 30, support: [1, 2, 1] }),
    ch('vow', 'Vow a sacrifice for Rome’s safety · 50 coins', 'The priests are satisfied.', { coins: 50, support: [0, 0, 4] }),
    ch('work', 'Finish the sowing first', 'Practical; the fearful are not calmed.', { support: [1, 0, -2] })] },
  'open-fregellae': { town: 'fregellae-209', day: 30, title: 'Twelve colonies refuse', text: 'Twelve Latin colonies have told the consuls they have no more men or money to give. The other eighteen look to Fregellae, and to M. Sextilius, to answer for them (Livy 27.9–10).', choices: [
    ch('pledge', 'Promise men beyond the quota · 40 men for a month', 'The senate thanks the colony by name: influence +8.', { men: 40, influence: 8, support: [-2, 1, 1] }),
    ch('quota', 'Promise the quota and no more', 'Loyal, and prudent: influence +3.', { influence: 3 }),
    ch('silent', 'Let others speak', 'The commons are relieved; Rome remembers. Influence −5.', { influence: -5, support: [2, 0, 0] })] },
  'open-placentia': { town: 'placentia-218', day: 30, people: 0, title: 'The Boii attack the surveyors', text: 'The Boii have risen at the news of Hannibal, driven the land commissioners into Mutina and seized them when they came out to a parley (Polybius 3.40; Livy 21.25).', choices: [
    ch('rampart', 'Man the rampart with 40 men for a month', 'The colony holds its ground.', { men: 40, strength: -5, support: [0, 2, 0] }),
    ch('ransom', 'Offer ransom for the envoys · 100 coins', 'The Boii take the silver and wait.', { coins: 100, strength: -2 }),
    ch('praetor', 'Send to the praetor for a legion · 3 influence', 'Help is promised.', { influence: -3, strength: -4 })] },
  'open-brundisium': { town: 'brundisium-244', day: 30, people: 0, title: 'Messapian pilots', text: 'The colony was planted for its harbour, the best on the Adriatic, but only the Messapians know its shoals and the crossing to Epirus.', choices: [
    ch('hire', 'Hire their pilots · 60 coins', 'Ships come in safely, and the Messapians have a stake in the port.', { coins: 60, strength: -4, support: [0, 1, 0] }),
    ch('learn', 'Sound the channels yourselves · 20 men for a month', 'Slow, but the knowledge is the colony’s.', { men: 20, support: [1, 0, 0] }),
    ch('risk', 'Trust to the gods', 'The priests approve.', { support: [0, -1, 1] })] },
  'open-aquileia': { town: 'aquileia-181', day: 30, title: 'The size of the lots', text: 'The commissioners assign fifty iugera to a foot soldier, a hundred to a centurion and a hundred and forty to a cavalryman (Livy 40.34). The foot soldiers ask why a horse is worth three men.', choices: [
    ch('scale', 'Hold to the senate’s scale', 'The cavalry class is content.', { influence: 2, support: [-3, 3, 0] }),
    ch('common', 'Add common pasture for the small lots', 'A little for everyone; less for the council.', { support: [3, -2, 0] }),
    ch('feast', 'Soften it with a founders’ feast · 60 coins', 'Wine does what argument cannot.', { coins: 60, support: [2, 0, 1] })] },
  'open-tarraco': { town: 'tarraco-218', day: 30, title: 'Winter quarters for the legions', text: 'Cn. Scipio has beaten Hanno at Cissa and means to winter his army at Tarraco, dividing the plunder equally among the men (Polybius 3.76; Livy 21.60–61).', choices: [
    ch('billet', 'Billet them in the town · 200 grain', 'The general is obliged: influence +5. The households are crowded.', { grain: 200, influence: 5, support: [-2, 0, 0] }),
    ch('camp', 'Build them a camp outside · 100 coins', 'Order is kept: influence +3.', { coins: 100, influence: 3 }),
    ch('plead', 'Plead a poor harvest', 'Influence −4.', { influence: -4, support: [1, 0, 0] })] },
  'open-puteoli': { town: 'puteoli-194', day: 30, title: 'The harbour dues', text: 'The censors of 199 BCE let the customs dues of Capua and Puteoli to contractors (Livy 32.7). The new colony must decide how to raise its own share from the ships that call.', choices: [
    ch('farm', 'Farm them to a contractor · +120 coins', 'Coin at once; shippers complain of his men.', { coins: -120, support: [-2, 1, 0] }),
    ch('collect', 'Collect them through the magistrates', 'Fair dealing; slower money.', { support: [1, 0, 0] }),
    ch('waive', 'Waive them for a year', 'Word goes round every quay in Campania.', { support: [2, -1, 0], influence: 1 })] },
  'open-carteia': { town: 'carteia-171', day: 30, title: 'The old Carteians', text: 'The senate ruled that those Carteians who wished to stay might be enrolled among the colonists and given land (Livy 43.3). They ask for lots equal to the newcomers’.', choices: [
    ch('equal', 'Equal lots for old and new', 'One people from the first day.', { support: [3, -2, 1] }),
    ch('lesser', 'Smaller lots for the old townsmen', 'The colonists approve; the old town resents it.', { support: [-3, 2, 0] }),
    ch('praetor', 'Refer it to the praetor · 2 influence', 'His ruling ends the quarrel.', { influence: -2, support: [1, 0, 0] })] },
  'open-narbo': { town: 'narbo-118', day: 30, people: 0, title: 'The Volcae at the market', text: 'The colony stands in the country of the Volcae, on the road Domitius has just marked out. Their chiefs come to see what kind of neighbour Rome will be.', choices: [
    ch('market', 'Open the market to them without dues', 'Wine for tin and cattle; the Volcae take a liking to the town.', { strength: -6, support: [1, -1, 0] }),
    ch('gifts', 'Gifts for the chiefs · 80 coins', 'Courtesy is understood in every language.', { coins: 80, strength: -4 }),
    ch('walls', 'Show them the walls and the garrison', 'They are not impressed.', { strength: 5, support: [0, 1, 0] })] },
  'open-carthage': { town: 'carthage-122', day: 30, people: 1, title: 'More settlers than the law allows', text: 'The Rubrian law set a number for the colony. Gracchus and Flaccus have enrolled six thousand from all Italy, and every one of them wants his two hundred iugera before the sowing.', choices: [
    ch('all', 'Mark out lots for all six thousand', 'The surveyors work to the lake and beyond; the senate takes note of the number.', { support: [2, 0, -1], influence: -1 }),
    ch('law', 'Keep to the number in the law', 'The late-comers camp on the Byrsa and complain to Gracchus.', { support: [-2, 1, 0] }),
    ch('punic', 'Buy out the Punic farmers on the best land · 120 coins', 'Room is made near the town, and the old farmers go west with silver.', { coins: 120, support: [1, 0, 0], strength: -3 })] },
  'open-palma': { town: 'palma-123', day: 30, people: 0, title: 'The islanders come down', text: 'The Baliares fought Metellus’ ships with slings and lost. Now their headmen come to the new town to learn what is wanted of them.', choices: [
    ch('slingers', 'Ask for slingers, and pay them', 'Rome has always hired such men. A company is promised for the next levy.', { coins: 60, strength: -5, support: [1, 1, 0] }),
    ch('tribute', 'Set a tribute in wool and cheese', 'They agree; they have little choice.', { grain: 120, strength: 3, support: [0, 1, 0] }),
    ch('land', 'Leave them their upland and take only the plain', 'The headmen go home content, and the colonists grumble at the size of their lots.', { strength: -7, support: [-1, 0, 0] })] },
  'open-sinope': { town: 'sinope-45', day: 30, people: 0, title: 'Two cities within one wall', text: 'Caesar’s colonists have their part of the town and the land, and the Greeks of Sinope keep theirs. The Greek council asks how the market, the harbour dues and the tunny watch are to be shared.', choices: [
    ch('share', 'Share the harbour dues evenly', 'The Greeks are surprised and pleased; the colonists less so.', { strength: -6, support: [-1, 0, 1] }),
    ch('colony', 'The colony collects; the Greeks are paid a fixed sum · 80 coins', 'An arrangement both councils can live with.', { coins: 80, strength: -2, support: [0, 1, 0] }),
    ch('conquest', 'Remind them who holds the citadel', 'They withdraw with dignity. Greeks have long memories.', { strength: 5, support: [1, 0, -1] })] },
  'open-lugdunum': { town: 'lugdunum-43', day: 30, people: 0, title: 'The men who drove you out', text: 'The Allobroges turned the Romans out of Vienna and now see them building on the hill a day’s walk upstream. Their envoys come to say it was none of their chiefs’ doing.', choices: [
    ch('accept', 'Accept their excuses and open the market', 'Trade down the Rhodanus begins again as if nothing had happened.', { strength: -6, support: [0, -1, 1] }),
    ch('compensation', 'Ask for cattle and corn for the exiles', 'They pay something, and count it.', { grain: 200, strength: 2, support: [1, 1, 0] }),
    ch('plancus', 'Refer them to Plancus and his legions · 2 influence', 'He has other uses for his legions this year, but the envoys do not know it.', { influence: -2, strength: -3, support: [0, 1, 0] })] },
  'open-luna': { town: 'luna-177', day: 30, people: 0, title: 'Smoke on the ridge', text: 'Every night there are fires in the hills, where the consuls said that nobody lives any more. A herdsman offers to take a message up.', choices: [
    ch('winter', 'Offer them winter grazing on the plain', 'They come down at the first frost and count your men as they pass.', { strength: -6, support: [0, -1, 1] }),
    ch('watch', 'Pay for watchmen on the ridge · 80 coins', 'They see a good deal of weather.', { coins: 80, strength: -2, support: [1, 1, 0] }),
    ch('sons', 'Ask for some of their sons as hostages', 'They send four boys and no promises.', { strength: 5, support: [1, 0, -1] })] },
  'open-copia': { town: 'copia-193', day: 30, people: 2, title: 'Streets with old names', text: 'Thurii was laid out for ten thousand people, and you are three thousand three hundred. The Greeks who are left ask which of the old streets are still theirs.', choices: [
    ch('keep', 'Leave them the streets they live in', 'They sweep them the same evening.', { strength: -6, support: [-1, 0, 2] }),
    ch('exchange', 'Move them, and pay for the houses · 90 coins', 'They take the money and go on calling the streets by their names.', { coins: 90, strength: -1, support: [1, 1, 0] }),
    ch('claim', 'Everything inside the new wall is the colony’s', 'Some go to kin at Heraclea. The rest go quiet.', { strength: 5, support: [2, 0, -2] })] },
  'open-turris': { town: 'turris-41', day: 30, title: 'Two letters by one boat', text: 'The consul Lucius Antonius has fallen out with the young Caesar over the soldiers’ land. Each of them writes to remind the colony who its friends are.', choices: [
    ch('caesar', 'Write to the young Caesar · 80 coins', 'He remembers who answered first: influence +6.', { coins: 80, influence: 6 }),
    ch('both', 'Thank them both, warmly', 'Nobody can say that you did not write.', { support: [0, 1, 0] }),
    ch('corn', 'Send corn to Rome and say nothing · 150 grain', 'Hungry people do not ask whose it is.', { grain: -150, influence: 4, support: [1, -1, 0] })] },
  'open-buthrotum': { town: 'buthrotum-43', day: 30, people: 0, title: 'A copy of the ruling', text: 'The townspeople have had the consuls’ ruling copied out in large letters. It says that you should not be here. On market days they carry it past the council house.', choices: [
    ch('read', 'Ask them in and have it read out', 'It takes an hour. Afterwards both sides are thirsty.', { strength: -6, support: [-1, 0, 2] }),
    ch('charter', 'Set up the colony’s charter beside it · 60 coins', 'People stop to compare the lettering.', { coins: 60, strength: -1, support: [1, 1, 0] }),
    ch('seize', 'Have the board taken away', 'There is another the next market day, with larger letters.', { strength: 6, support: [2, 0, -2] })] },
  'open-aleria': { town: 'aleria-81', day: 30, people: 1, title: 'Sheep on the measured lots', text: 'A horn sounds in the hills at dawn, and by noon four hundred sheep are standing on land that your surveyors marked out last week. They have come here every winter that anybody remembers. The herdsman waits, politely, a long way off.', choices: [
    ch('graze', 'Let them stay until the grass is done', 'In May they are gone, and the ground is dunged.', { strength: -6, support: [0, -1, 1] }),
    ch('wax', 'Let them stay, and ask for wax · +60 coins', 'He sends down eleven cakes. He seems to have expected to.', { coins: -60, strength: -1, support: [0, 1, -1] }),
    ch('drive', 'Have your men drive them off', 'It takes two days, and the sheep know the way back.', { strength: 6, support: [2, 0, -1] })] },
  'open-equestris': { town: 'equestris-45', day: 30, people: 0, title: 'Built twice', text: 'An old man’s farm stands in the middle of a veteran’s lot. He says that he burnt it down himself thirteen years ago, when all the Helvetii burnt theirs, and that Caesar sent him home to build it again. He has done as he was told both times, and asks what it is to be now.', choices: [
    ch('share', 'Let him stay for a share of the harvest', 'The veteran has a tenant who knows where the water stands in spring.', { strength: -6, support: [0, -1, 1] }),
    ch('pay', 'Pay him for the house · 60 coins', 'He counts the money on the doorstep, and then takes the door.', { coins: 60, strength: -1, support: [1, 0, 0] }),
    ch('out', 'Have him put out', 'He has taken down his roof beams before, and is quick about it.', { strength: 6, support: [2, 1, -2] })] },
  'open-muranum': { town: 'muranum-132', day: 30, people: 0, title: 'The stone and the sheep', text: 'Nine hundred sheep have come up from the plain of Thurii, as they do every spring. The way to the summer grass runs through what has been a bean field since the autumn. The consul’s stone says that shepherds give way to ploughmen. The herdsman has had it read to him. He says that the sheep will gladly give way, if somebody will show them where.', choices: [
    ch('drove', 'Mark a way round the fields · 60 coins', 'The surveyor’s boy walks in front with a pole, and the flock walks behind him as if it had never done anything else.', { coins: 60, strength: -5, support: [1, 1, 0] }),
    ch('through', 'Let them through, once', 'The beans stand up again after a week. The farmer does not forget it so soon.', { strength: -2, support: [-2, 2, 0] }),
    ch('back', 'Hold them to the stone', 'The herdsman looks at the mountain, and then at the lambs.', { strength: 6, support: [2, -2, 0] })] },
  'open-corinth': { town: 'corinth-44', day: 30, title: 'The founder is dead', text: 'Caesar planned the colony and was killed before its walls were up. The settlers, freedmen for the most part, ask who at Rome will answer for them now.', choices: [
    ch('antony', 'Send envoys to Antony · 80 coins', 'He confirms Caesar’s acts: influence +6.', { coins: 80, influence: 6 }),
    ch('games', 'Hold funeral games for Caesar · 60 coins', 'The settlers were his men.', { coins: 60, support: [4, 0, 2] }),
    ch('wait', 'Wait and build', 'The settlers are uneasy.', { support: [-2, 1, 0] })] },
});
export const REALM_PETITION_CHOICES = Object.freeze(Object.fromEntries(Object.entries(REALM_PETITIONS).map(([k, p]) => [k, p.choices.map(x => x.id)])));
const fill = (s, w, e) => s.replaceAll('{n}', e.neighbor === null ? '' : w.neighbors[e.neighbor].name).replace('{g}', e.good ?? '').replace('{p}', e.people === null ? '' : peopleDef(w, e.people).name);
const tributeOf = (w, e) => 100 + w.settlement.realm.peoples[e.people].strength * 2;
export function realmDecisionIssue(w, d, choice) {
  const e = w.settlement.realm.event, x = REALM_PETITIONS[d.kind].choices.find(o => o.id === choice);
  if (!e || e.kind !== d.kind) return fail('DECISION', 'This petition has lapsed.');
  const coins = Math.max(0, x.coins ?? 0) + (x.truce ? tributeOf(w, e) : 0) + (x.buy ? Math.floor(x.buy * w.logistics.market.prices[e.good] * 4 / 5) : 0);
  if (coins && (!w.authority.spend || w.treasury < coins)) return fail('FUNDS', `This needs ${coins} coins and spending authority.`);
  if (x.grain && w.grain < x.grain) return fail('GRAIN', `This needs ${x.grain} grain.`);
  if (x.men && w.labor < x.men) return fail('LABOR', `${x.men} free hands are needed.`);
  if (x.influence < 0 && w.settlement.realm.rome.influence < -x.influence) return fail('INFLUENCE', `This needs ${-x.influence} influence.`);
  return null;
}
export function resolveRealmDecision(w, d, choice, ctx) {
  const r = w.settlement.realm, e = r.event, x = REALM_PETITIONS[d.kind].choices.find(o => o.id === choice), rel = e.neighbor === null ? null : w.settlement.world?.relations[e.neighbor];
  if (x.coins) w.treasury -= x.coins;
  if (x.grain) { w.grain -= x.grain; w.stats.grainLedger.aid += x.grain; w.stats.grainExported += x.grain; }
  if (x.buy) { const cost = Math.floor(x.buy * w.logistics.market.prices[e.good] * 4 / 5); w.treasury -= cost; changePublic(w, e.good, x.buy); produceCommodity(w, e.good, x.buy); }
  if (x.truce) { const p = r.peoples[e.people]; w.treasury -= tributeOf(w, e); p.stance = 'truce'; p.truceUntil = w.day + YEAR; }
  if (x.strength) { const p = r.peoples[e.people]; p.strength = clamp(p.strength + x.strength, 5, 90); }
  if (x.men) { r.lent = { men: x.men, until: w.day + 30 }; ctx.refresh?.(); }
  if (x.influence) r.rome.influence = clamp(r.rome.influence + x.influence, 0, 100);
  if (rel && x.trust) rel.trust = clamp(rel.trust + x.trust, 0, 100);
  if (rel && x.resentment) rel.resentment = clamp(rel.resentment + x.resentment, 0, 100);
  if (x.damage) {
    const built = w.map.tiles.filter(t => t.building?.progress === 100 && t.building.type !== 'annex');
    touchHousing(w);
    for (let i = 0; i < x.damage && built.length; i++) { const b = built[roll(w, 'realm-damage', w.day * 8 + i, built.length)].building; b.condition = Math.max(0, b.condition - DAMAGE); }
    ctx.refresh?.();
  }
  if (x.spoil) { const lost = Math.floor(w.grain * x.spoil / 100); w.grain -= lost; w.stats.losses += lost; w.stats.grainLedger.losses += lost; }
  if (x.blight) for (const estate of w.estates) estate.grain -= Math.floor(estate.grain * x.blight / 100);
  if (x.wreck) { const kind = ['fishing', 'barge', 'merchant'].find(k => idle(w, k) > 0); if (kind) r.fleet[kind]--; }
  if (x.quarter) r.quartered = w.day + x.quarter;
  if (x.enfranchise) enfranchise(w);
  if (x.landCap) for (const h of housesOf(w)) h.land = Math.min(h.land, x.landCap);
  if (x.support) bump(w, x.support);
  r.event = null;
}
function offer(w, kind, e, ctx) {
  const r = w.settlement.realm, p = REALM_PETITIONS[kind], ev = { kind, neighbor: e.neighbor ?? null, people: e.people ?? null, good: e.good ?? null };
  ctx.addDecision(kind, fill(p.title, w, ev), fill(p.text, w, ev), p.choices.map(({ id, label, description }) => ({ id, label, description })), 30);
  if (w.decisions.some(d => d.kind === kind)) r.event = ev;
}

// ── Monthly step ──────────────────────────────────────────────────────────
/** Things that fall due on a day: hulls launched, ventures home, loaned men back, the levy dismissed, a vow broken. */
export function dailyRealm(w, ctx) {
  const r = w.settlement.realm, report = (...a) => ctx.report?.(...a);
  if (r.lent.until && w.day >= r.lent.until) { r.lent = { men: 0, until: 0 }; ctx.refresh?.(); }
  if (r.quartered && w.day >= r.quartered) { r.quartered = 0; report('administration', 'The army marches', 'The legions break camp. The town counts what they ate and what they bought.'); }
  houseDay(w, ctx); sacraDay(w, ctx);
  if (r.tumultusUntil && w.day >= r.tumultusUntil) { r.tumultusUntil = 0; ctx.refresh?.(); report('administration', 'The dilectus is dismissed', 'The men go back to their fields.'); }
  if (r.vow && w.day >= r.vow.due && w.constitution) {
    // A vow is a debt. It is not wiped out by being late: it is atoned for, at a cost in money and in name, and still owed.
    const cost = Math.min(60, w.treasury); w.treasury -= cost; r.vow.due += YEAR; bump(w, [0, 0, -10]); const head = w.people.find(p => p.roles.includes('head')); if (head) head.standing = clamp(head.standing - 6, 0, 100);
    report('religion', 'A vow is late', `The year has passed and the games were never held. The priests kill a pig in atonement (${cost} coins), and the vow stands for another year. People remember who spoke the words.`, 'urgent');
  } else if (r.vow && w.day >= r.vow.due) { r.vow = null; bump(w, [-2, 0, -12]); for (const g of w.society.groups) g.health = clamp(g.health - 2, 0, 100); report('religion', 'A vow broken', 'The year has passed and the games were never held. The priests fear the gods’ anger.', 'urgent'); }
  if (r.yard.some(y => y.ready <= w.day)) {
    for (const y of r.yard.filter(y => y.ready <= w.day)) { r.fleet[y.kind]++; report('economy', `${vesselOf(w, y.kind).name} launched`, `The town now has ${r.fleet[y.kind]}.`); }
    r.yard = r.yard.filter(y => y.ready > w.day);
  }
  if (!r.voyages.some(v => w.day >= v.returns)) return;
  const afloat = w.settlement.world?.threats.find(t => t.from === 'sea');
  for (const v of r.voyages.filter(v => w.day >= v.returns)) {
    const name = marketOf(w, v.market).name, own = v.carrier === 'merchant';
    if (w.constitution && v.mode === 'sea' && v.market >= w.neighbors.length && !w.constitution.hulls.includes(v.id)) {
      const e = mishap(w, v, EMPORIA[v.market - w.neighbors.length], r.fleet.warship > 0); w.constitution.hulls = [...w.constitution.hulls, v.id].slice(-24);
      if (e) {
        const by = e.cause === 'pirates' ? 'pirates' : 'bad weather';
        if (e.kind === 'lost') { if (own && r.fleet.merchant) r.fleet.merchant--; w.constitution.wrecked++; v.returns = 0; report('economy', 'A ship does not come home', `The venture to ${name} was lost to ${by} off ${e.where}${own ? ', and the town’s ship with it' : ''}.`, 'urgent'); continue; }
        v.returns = w.day + e.days;
        if (e.kind === 'part') { v.value = Math.floor(v.value / 2); v.backQuantity = Math.floor(v.backQuantity / 2); if (!v.backQuantity) v.back = ''; }
        report('economy', 'Word of a ship', `The venture to ${name} met ${by} off ${e.where}. ${e.kind === 'part' ? 'Half the cargo is gone. ' : ''}She is expected in ${e.days} days.`, 'significant'); continue;
      }
    }
    if (!w.constitution && v.mode === 'sea' && afloat && !r.fleet.warship && roll(w, 'realm-voyage-loss', v.id, 3) === 0) {
      if (own && r.fleet.merchant) r.fleet.merchant--;
      report('economy', afloat.kind === 'pirates' ? 'A ship lost to pirates' : `A ship lost to the ${foeOf(w, afloat)}`, `The venture to ${name} never comes home${own ? ', and the town’s ship with it' : ''}.`, 'urgent'); continue;
    }
    w.treasury += v.value; r.tally[v.mode === 'road' ? 'caravans' : 'voyages']++;
    if (v.back) { changePublic(w, v.back, v.backQuantity); produceCommodity(w, v.back, v.backQuantity); }
    const rel = w.settlement.world?.relations[v.market]; if (rel) rel.dependence = clamp(rel.dependence + 2, 0, 100);
    report('economy', v.mode === 'road' ? 'The caravan returns' : 'A ship comes home', `${v.quantity ? `${v.quantity} ${v.good} sold at ${name} for ${v.value} coins` : `Back from ${name}`}${v.back ? `; ${v.backQuantity} ${v.back} unloaded` : ''}.`);
  }
  r.voyages = r.voyages.filter(v => w.day < v.returns);
}
/** The day on which a turn in a people's affairs falls: that on which the town hears of an entry of the chronicle, or its own. */
const turnDay = (w, t) => { if (!t.on) return (w.startYearBCE - t.year) * YEAR + t.at; const { scheduledDay, jitter } = chronicleTiming(w, chronicleEntry(t.on)); return scheduledDay + jitter; };
/** The last turn that a people has taken since the campaign opened. Where history goes its own way there are none. */
const lastTurn = (w, d) => w.historyMode === 'counterfactual' ? undefined : d.turns?.findLast(t => { const day = turnDay(w, t); return day >= openingDay(w) && day <= w.day; });
export function monthlyRealm(w, ctx) {
  const r = w.settlement.realm, doy = w.day % YEAR, month = Math.floor(doy / 30), report = (...a) => ctx.report?.(...a);
  // A petition that lapsed: a disaster takes its course whether or not the council met.
  if (r.event && !w.decisions.some(d => d.kind === r.event.kind)) { const lapsed = REALM_PETITIONS[r.event.kind].unanswered; if (lapsed) resolveRealmDecision(w, r.event, lapsed, ctx); r.event = null; }
  r.glut = r.glut.map(g => Math.max(0, g - 4));
  // Fishing: a smaller catch in the winter months, half when armed ships are about.
  if (r.fleet.fishing && landing(w)) {
    let fish = r.fleet.fishing * ((month >= 9 ? 6 : 14) + (favoured(w, 'neptune') ? 4 : 0));
    if (w.settlement.world?.threats.some(t => t.from === 'sea')) fish = Math.floor(fish / 2);
    changePublic(w, 'fish', fish); produceCommodity(w, 'fish', fish); r.tally.catch += fish;
  }
  // Households buy fish from the public stalls; a full table is a healthier one.
  const want = Math.ceil(w.population / 25), price = w.logistics.market.prices.fish, wealth = w.cohorts.reduce((n, c) => n + Math.floor(c.wealth / 2), 0), fishSold = Math.min(want, publicStock(w, 'fish'), Math.floor(wealth / price));
  if (fishSold > 0) {
    let cost = fishSold * price; for (const i of [3, 2, 1, 0]) { const c = w.cohorts[i], q = Math.min(cost, Math.floor(c.wealth / 2)); c.wealth -= q; cost -= q; if (!cost) break; }
    changePublic(w, 'fish', -fishSold); consumeCommodity(w, 'fish', fishSold); w.treasury += fishSold * price; w.settlement.revenue += fishSold * price;
    if (fishSold === want) for (const g of w.society.groups) g.health = clamp(g.health + 1, 0, 100);
  }
  // Fresh fish keeps only a few days: what the stalls and the vats cannot take rots.
  const rotten = publicStock(w, 'fish') - 150; if (rotten > 0) { changePublic(w, 'fish', -rotten); consumeCommodity(w, 'fish', rotten); }
  // Open routes: dues at the market and the neighbour's goods.
  let dues = 0;
  for (const n of r.routes) {
    if (!w.routes.some(x => x.from === n && x.open && x.closedUntil <= w.day)) continue;
    dues += Math.min(30, 5 + 4 * markets(w)) + (favoured(w, 'mercury') ? 2 : 0) + (favoured(w, 'hercules') ? 3 : 0); r.tally.visitors++;
    const good = SPECIALTIES[n % 4], cost = 20 * w.logistics.market.prices[good];
    if (publicStock(w, good) < 80 && w.treasury >= cost + 600) { w.treasury -= cost; changePublic(w, good, 20); produceCommodity(w, good, 20); }
  }
  for (const p of r.peoples) if (p.trade) { dues += 6; changePublic(w, 'leather', 8); produceCommodity(w, 'leather', 8); }
  w.treasury += dues; r.tally.dues += dues;
  // Gods.
  if (favoured(w, 'jupiter')) r.rome.influence = Math.min(100, r.rome.influence + 1);
  if (favoured(w, 'juno') && w.health < 90) for (const g of w.society.groups) g.health = clamp(g.health + 1, 0, 100);
  if (favoured(w, 'minerva')) w.treasury += 6 * working(w, ['producer']);
  if (favoured(w, 'ceres') && w.factions[0].support < 70) w.factions[0].support++;
  if (favoured(w, 'diana')) for (const rel of w.settlement.world?.relations ?? []) if (rel.trust < 80) rel.trust++;
  if (favoured(w, 'aesculapius') && w.settlement.world?.epidemic) w.settlement.world.epidemic.severity = Math.max(1, w.settlement.world.epidemic.severity - 1);
  // The garrison eats; unfed men go home.
  if (r.garrison) {
    const ration = Math.ceil(r.garrison / 2);
    if (w.grain >= ration) { w.grain -= ration; w.stats.grainLedger.rations += ration; }
    else { r.garrison = Math.floor(r.garrison / 2); ctx.refresh?.(); report('administration', 'Unfed soldiers desert', `Without rations half the garrison goes home: ${r.garrison} remain.`, 'urgent'); }
  }
  // Rome: friends in favour keep the town's name before the senate; a curia keeps its records.
  r.rome.influence = Math.min(100, r.rome.influence + (r.rome.friends.some(f => f.favour >= 50) ? 1 : 0) + working(w, ['curia']));
  // The peoples: history has its way with them, truces lapse, tribute is paid, strength returns, the hostile raid.
  for (const p of r.peoples) {
    const d = peopleDef(w, p.id), t = lastTurn(w, d);
    if (t && turnDay(w, t) > w.day - 30) {
      [p.stance, p.strength] = t.to; p.truceUntil = p.stance === 'truce' ? w.day + YEAR : 0; if (p.stance === 'hostile' || !p.strength) p.trade = false;
      if (t.title) report('region', t.title, t.text, 'significant');
    }
    if (!p.strength) continue;
    if (p.stance === 'truce' && w.day >= p.truceUntil) {
      if (d.subject) { p.stance = 'tributary'; p.temper = 40; p.dues = Math.min(p.dues, 1); report('region', `The ${d.name} come down from the hills`, 'The truce has held. They take up their land again and its dues, and watch how the town uses them.', 'significant'); }
      else { p.stance = 'hostile'; report('region', `The truce with the ${d.name} ends`, d.party ? 'Nobody can say any more what they will do.' : 'Their young men may raid again.', 'significant'); }
    }
    if (p.stance === 'tributary' && !d.subject && doy === 0 && w.day) w.treasury += 60 + p.strength * 3;
    if (p.strength < (t ? t.to[1] : d.strength)) p.strength++;
    if (!d.subject || p.stance === 'hostile') continue;
    // A village of the territory: its dues in kind, and how it bears them.
    const due = Math.floor(p.strength * DUES[p.dues].grain / 10); w.grain += due; w.stats.grainLedger.imports += due;
    p.temper = clamp(p.temper + DUES[p.dues].temper + (p.dues === 1 && p.temper < 50 ? 1 : 0), p.client ? 30 : 0, 100);
    if (p.client && doy === 0 && w.day) pay(w, -p.strength);
    if (p.temper < 20) { p.stance = 'hostile'; p.trade = false; p.raided = w.day; report('region', `The ${d.name} rise`, 'Pressed past bearing, their young men drive the herds into the hills and stop the road. Gifts or a parley may bring them back; so may the sword.', 'urgent'); }
  }
  if (doy === 0 && w.day) houseYear(w, ctx);
  // An army sends no elders to the forum to ask for money.
  const s = w.settlement.world, hostile = r.peoples.filter(p => p.stance === 'hostile'), envoys = hostile.find(p => !peopleDef(w, p.id).party);
  // Livy 9.12. Route the night attack through the normal warning,
  // muster and battle. A peace made in play or a raid already in progress
  // can change the outcome. The campaign never scripts the town’s fall.
  const liris = w.options.scenario === 'fregellae-328' && w.historyMode === 'grounded' &&
    yearOf(w) === 320 && doy === 120 && r.peoples[0].stance === 'hostile';
  if (liris && s && !s.threats.length) {
    const p = r.peoples[0];
    p.raided = w.day;
    ctx.raid?.('raiders', peopleDef(w, p.id).from, clamp(p.strength + 6, 35, 80));
  } else if (s && !s.threats.length && hostile.length && daysPlayed(w) >= 60 && roll(w, 'realm-people-raid', w.day, 8) === 0) {
    const p = hostile[roll(w, 'realm-raider', w.day, hostile.length)], d = peopleDef(w, p.id);
    p.raided = w.day; ctx.raid?.('raiders', d.from, Math.min(80, p.strength + roll(w, 'realm-raid-strength', w.day, 16)));
  }
  // Scripted petitions come first: a town's opening dilemma, and Rome's decrees in the month they fall, or as soon after as the council is free.
  if (!r.event) {
    const due = Object.keys(REALM_PETITIONS).find(k => { const p = REALM_PETITIONS[k], day = w.constitution && Object.hasOwn(IN_SEASON, k) ? IN_SEASON[k] === null ? Infinity : (p.town ? 0 : (w.startYearBCE - p.yearBCE) * YEAR) + IN_SEASON[k] : p.town ? openingDay(w) + p.day : (w.startYearBCE - p.yearBCE) * YEAR + p.at; return (p.town ? p.town === w.options.scenario && !w.options.era : !!p.yearBCE && (!p.places || p.places.includes(w.options.scenario))) && w.day >= day && w.day < day + SCRIPTED_WINDOW && !Object.hasOwn(w.petitionHistory, k); });
    if (due) offer(w, due, { people: REALM_PETITIONS[due].people ?? null }, ctx);
  }
  // Neighbours and strangers: one realm petition at a time.
  if (!r.event && daysPlayed(w) >= 90 && w.decisions.length < 3 && roll(w, 'realm-event', w.day, 4) === 0) {
    const hazards = townOf(w.options.scenario)?.hazards ?? [];
    const open = p => !p.town && !p.yearBCE && !(w.constitution && (p === REALM_PETITIONS['neighbour-famine'] || p === REALM_PETITIONS.censors && !['latin-colony', 'roman-colony', 'municipium'].includes(recordOf(w).status))) && (!p.hazard || hazards.includes(p.hazard)) && (!p.needs || (p.needs === 'road' ? markets(w) && w.routes.some(x => x.type === 'road') : p.needs === 'landing' ? landing(w) && w.routes.some(x => x.type === 'sea' || x.type === 'river') : p.needs === 'war' ? !!w.living?.war && !r.quartered : !!envoys));
    const kinds = Object.keys(REALM_PETITIONS).filter(k => open(REALM_PETITIONS[k]) && (!w.constitution || rested(w, k)));
    if (!kinds.length) return; const kind = kinds[roll(w, 'realm-event-kind', w.day, kinds.length)], p = REALM_PETITIONS[kind], neighbor = roll(w, 'realm-event-neighbor', w.day, w.neighbors.length);
    const good = ['wine', 'oil', 'salt', 'cloth', 'garum', 'leather'][roll(w, 'realm-event-good', w.day, 6)];
    if (kind !== 'neighbour-famine' || w.neighbors[neighbor].grain < w.neighbors[neighbor].population * 2) offer(w, kind, { neighbor: p.neighbour ? neighbor : null, people: p.needs === 'hostile' ? envoys.id : null, good: p.good ? good : null }, ctx);
  }
}

// ── Tenant households ─────────────────────────────────────────────────────
/** Who holds the three leases of a governed town: a widow of the settlers, a settler, and one of the earlier inhabitants; Greeks in a Greek city. */
function leaseholders(w) {
  const place = w.geography?.placeId ?? w.geography?.like ?? '', tongue = NATIVE[place] ?? 'oscan', greek = greekCity(w), draw = i => (key, n) => roll(w, `${place}-tenant-${key}`, i, n);
  return [`${greek ? tongueName('greek', place, draw(0), 'f') : hers(familyName(place, draw(0)))}’s family`, `The household of ${greek ? tongueName('greek', place, draw(1)) : latinName(place, w.startYearBCE, draw(1))}`, `The family of ${tongueName(tongue, place, draw(2))}`];
}
/** Three named households take five-year leases when the campaign opens, split from the tenant farmers. */
function initializeTenants(w) {
  if (!w.society) return;
  for (const [i, name] of (w.options.constitutionRevision ? leaseholders(w) : TENANT_FAMILIES[w.geography?.placeId ?? w.geography?.like] ?? TENANT_FAMILIES.default).entries()) {
    const lease = w.society.tenures.find(t => t.estate === 3 + i), parent = w.society.groups.find(g => g.id === 'g1');
    if (!lease || !parent || parent.count < 8) continue;
    const family = splitTenantFamily(w, 'g1', name, 4 + i);
    w.society.groups.find(g => g.id === family).tenure = 'tenant';
    Object.assign(lease, { tenant: family, rent: 3 + i, expires: 5 * YEAR, nextRent: 30 });
    recordTenant(w, lease, 'lease', lease.rent, 0);
  }
}
/** Enters a line in the holdings ledger: lease, harvest, rent, mediation or eviction. The last 240 lines are kept. */
export function recordTenant(w, t, kind, amount, share) {
  const r = w.settlement?.realm, g = t?.tenant ? w.society.groups.find(g => g.id === t.tenant) : null;
  if (!r || !g) return;
  r.book.push({ day: w.day, estate: t.estate, tenant: g.id, name: g.name, kind, amount, share, debt: g.debt });
  if (r.book.length > 240) r.book.shift();
}
/** A tenant household keeps a quarter of the grain its holding yields after the tithe. */
export function tenantHarvest(w, e, quantity, net) {
  if (!w.settlement?.realm) return;
  const t = w.society.tenures.find(t => t.estate === e.id), g = w.society.groups.find(g => g.id === t?.tenant);
  if (!g) return;
  const share = Math.floor(net / 4);
  e.grain -= share; g.inventory += share; w.cohorts[g.cohort].inventory += share; w.society.aggregate[g.cohort].inventory += share;
  recordTenant(w, t, 'harvest', quantity, share);
}

// ── Validation ────────────────────────────────────────────────────────────
export function validateRealm(w, requireState, int) {
  const r = w.settlement.realm, keys = o => Object.keys(o ?? {}).sort().join();
  requireState(keys(r) === `auxilia,auxiliaUntil,book,dedications,enrolled,event,fleet,garrison,glut,${r.guests ? 'guests,' : ''}house,houses,inscriptions,lent,municipium,nextVoyage,peoples,quartered,reliefUntil,rome,routes,sacra,sanctionUntil,tally,tumultusLast,tumultusUntil,vow,voyages,yard`, 'realm record');
  requireState(keys(r.fleet) === 'barge,fishing,merchant,warship' && Object.entries(r.fleet).every(([k, n]) => int(n, 0, vesselOf(w, k).cap)), 'realm fleet');
  requireState(r.yard.length <= 2 && r.yard.every(y => keys(y) === 'kind,ready' && Object.hasOwn(VESSELS, y.kind) && int(y.ready, w.day + 1, w.day + 60)), 'realm yard');
  requireState(r.voyages.length <= MAX_VOYAGES && int(r.nextVoyage) && r.voyages.every(v => keys(v) === 'back,backQuantity,carrier,good,id,market,mode,quantity,returns,value' && int(v.id, 0, r.nextVoyage - 1) && ['caravan', 'barge', 'merchant', 'hired'].includes(v.carrier) && Object.hasOwn(CARRIERS, v.mode)
    && (v.good === '' ? v.quantity === 0 : CARGO.includes(v.good) && int(v.quantity, 10, 200)) && (v.back === '' ? v.backQuantity === 0 : IMPORTS.includes(v.back) && int(v.backQuantity, 10, 200)) && int(v.market, 0, r.glut.length - 1) && int(v.value) && int(v.returns, w.day + 1)), 'realm voyages');
  requireState(Array.isArray(r.glut) && r.glut.length === w.neighbors.length + EMPORIA.length && r.glut.every(g => int(g, 0, 60)), 'realm glut');
  requireState(Array.isArray(r.routes) && r.routes.every((n, i) => int(n, 0, w.neighbors.length - 1) && (!i || n > r.routes[i - 1])), 'realm routes');
  requireState(int(r.garrison, 0, MAX_GARRISON) && int(r.auxilia, 0, 30) && ['auxiliaUntil', 'tumultusUntil', 'reliefUntil', 'sanctionUntil'].every(k => int(r[k])) && Number.isSafeInteger(r.tumultusLast), 'realm forces');
  requireState(keys(r.lent) === 'men,until' && int(r.lent.men, 0, 100) && int(r.lent.until), 'realm loan');
  // A campaign from before a people was added to the list goes on without it.
  requireState(r.peoples.length <= peoplesOf(w.options).length && r.peoples.every((p, i) => keys(p) === 'client,dues,heard,id,raided,stance,strength,temper,trade,truceUntil,worked' && p.id === i && STANCES.includes(p.stance) && int(p.strength, 0, 90) && int(p.truceUntil) && Number.isSafeInteger(p.raided) && typeof p.trade === 'boolean'
    && int(p.dues, 0, 2) && int(p.temper, 0, 100) && Number.isSafeInteger(p.heard) && Number.isSafeInteger(p.worked) && typeof p.client === 'boolean'), 'realm peoples');
  requireState(keys(r.rome) === 'envoy,friends,influence' && int(r.rome.influence, 0, 100) && Number.isSafeInteger(r.rome.envoy) && r.rome.friends.length === 3 && r.rome.friends.every(f => keys(f) === 'favour,name' && typeof f.name === 'string' && int(f.favour, 0, 100)), 'realm Rome');
  requireState(r.dedications.every((d, i) => keys(d) === 'god,tile' && GOD_IDS.includes(d.god) && int(d.tile, 0, w.map.tiles.length - 1) && (!i || d.tile > r.dedications[i - 1].tile)) && new Set(r.dedications.map(d => d.god)).size === r.dedications.length, 'realm dedications');
  requireState(r.vow === null || (keys(r.vow) === 'due' && int(r.vow.due)), 'realm vow');
  requireState(r.event === null || (keys(r.event) === 'good,kind,neighbor,people' && Object.hasOwn(REALM_PETITIONS, r.event.kind)), 'realm event');
  requireState(Array.isArray(r.book) && r.book.length <= 240 && r.book.every(b => keys(b) === 'amount,day,debt,estate,kind,name,share,tenant' && int(b.day, 0, w.day) && int(b.estate, 0, w.estates.length - 1) && typeof b.tenant === 'string' && typeof b.name === 'string'
    && ['lease', 'harvest', 'rent', 'mediation', 'eviction'].includes(b.kind) && int(b.amount) && int(b.share) && int(b.debt)), 'realm ledger');
  requireState(keys(r.tally) === 'caravans,catch,dues,raids,visitors,voyages' && Object.values(r.tally).every(v => int(v)), 'realm tally');
  validateGuests(w, requireState, int); validateHouse(w, requireState, int); validateTownHouses(w, requireState, int); validateInscriptions(w, requireState, int, getBuildings(w));
}
