import { INQUEST_ORDER } from './inquest.js';
import { rulesOf } from '../civic-engine.js';
// The government of a town as the simulation sees it: one place to begin it, one step a day, one gate for every order.
import { tally } from '../number-words.js';
import { clamp, lower, upper } from '../kernel.js';
import { getBuildings, getContent } from '../content.js';
import { imagined } from '../founding.js';
import { dayText } from '../civil-calendar.js';
import { changeGroupWealth, reconcileSociety, splitTenantFamily, publishSociety } from '../society.js';
import { REALM_PETITIONS } from '../realm.js';
import { WORLD_PETITIONS } from '../settlement-world.js';
import { patronDies } from '../settlement-story.js';
import { AFFAIRS, CONSTITUTION_REVISION, HOUSE, YEAR, affairIn, affairs, bodyDef, dutiesNow, fit, governed, holdersOf, inTown, isOffice, many, nameOf, officeDef, officesOf, ownerName, personOf, phaseOf, placeIn, player, purse, recordFor, recordOf, rights, settles, table, theTitle, titleIn, titleOf, voters, whoDecides, withArticle, yearNow, you, yourOffices } from './state.js';
import { changeTie, nameFarms, obligationsDay, owe, peopleYear, seedPeople, syncHouse, syncRivals, tie } from './people.js';
import { PURPOSES, poorFood, standing, worksOf } from './purposes.js';
import { affairOf, alreadyPut, ask, askedLately, oathIssue, block, bridge, byFamily, carry, decreesDay, gate, left, no, openDecrees, proposalIssue, propose } from './decrees.js';
import { candidates, carrier, change, cost, eligible, execute, mend, inForce, enrol, officesDay, pairIssue, programme, seedOffices, standingMonth, transitionDue } from './government.js';
import { breadMonths, countryHarvest, countryMonth, marketDay, reaping, seedCountry, visitParts } from './country.js';
import { reckon, validateGap } from './foresight.js';
import { firstDays } from './first-days.js';
import { isFirstDays } from '../lesson-seeds.js';
import { goneAlone } from './private-matters.js';
import { SEAL_ORDER, sealDay, validateSeals, drawOwnWeek } from './seal.js';
import { FIELD_ORDER, harvestDay, sowing, validateFields } from './fields.js';
import { mendCost, mendDays } from './plans.js';
import { contractable, contractsDay, tender, validateContracts } from './contracts.js';
import { seedUnrest, unrestMonth, validateUnrest } from './unrest.js';
import { billetsDay, receiptsDay, validateBillets } from './billets.js';
import { audienceDay, referredDay, validateAudience } from './audience.js';
import { STAKE, heirsDay, merchantsDay, merchantsMonth, seedMerchants, validateMerchants } from './merchants.js';
import { FAMILIA_ACTS, familiaIssue, familiaMonth, familiaYear, runFamilia, seedFamilia, validateFamilia, willRead } from './familia.js';
import { revenueMonth } from './revenue.js';
import { yardsMonth, regardMonth, regardYear, seedRegard, validateRegard } from './regard.js';
import { armyRations, dealersDay, shipsDay, validateShips } from './dealers.js';
import { ESTATE_ORDER, balance, estateDay, newEstate, validateEstate } from './estate.js';
import { knownFor, newRenown, renownYear, seen, seenAt, validateRenown } from './renown.js';
import { openingDay } from '../towns.js';
import { validateCustom } from './custom.js';
import { validateTales } from './tales.js';
import { WALKABOUT } from './walkabout.js';
import { answersSince, canvassed, heard, newAnswers, paired, reckoned, record, validateAnswers } from './answers.js';
import { because, headline, newPlace, placeDay, validateReasons } from './reasons.js';
import { NEIGHBOUR_ORDER, neighboursMonth, seedNeighbours, validateNeighbours } from './neighbours.js';
import { musterDay, validateMuster } from './muster.js';
import { closeYear, newDeeds, validateDeeds } from './absence.js';
import { rivalsDay } from './rivals.js';
import { adoptShops, lendSites, shopsMonth, validateShops } from './shops.js';
import { raidsDay, validateRaid } from './raids.js';
import { PATRON_ORDER, outside, tableMonth } from './petitions.js';
import { BID_ORDER, contractInHand } from './jobs.js';
import { supplyDay, validateSupply } from './supplies.js';
import { ALONE_ORDER, validateAlone } from './alone.js';
import { HEARING_ORDER, hearingDay, validateHearings } from './hearing.js';
import { BOLD_ORDER, boldDay, validateBold } from './boldness.js';
import { TRIAL_ORDER } from './iudicium.js';
import { CARRIER_ORDER, SHARE_ORDER, validateVentures, venturesDay } from './ventures.js';
import { sidesDay } from './matters-house.js';
import { sacredDay } from './matters-world.js';
import { agents, book, caseOfDecision, deskDay, inclination, likely, firstFree, freeParts, hoursOf, matterOf, open, openCases, optionIssue, partsWord, orders as deskOrders, settleCase, slot } from './desk.js';
import { end, fall, famineMonth, fateMonth, goOn, mayGoOn, sack, warn } from './fates.js';

export { governed, CONSTITUTION_REVISION };
export * as state from './state.js';
export * as people from './people.js';
export * as decrees from './decrees.js';
export * as government from './government.js';
export * as desk from './desk.js';
export * as country from './country.js';
export * as familia from './familia.js';
export * as fates from './fates.js';
export * as revenue from './revenue.js';
export { PURPOSES };

/** Coins your own house keeps apart from the other landed families when a campaign opens. */
const PURSE_SHARE = 5, HOUSE_HEADS = 8;
let core = null;
/** The simulation lends its own checks and its own hands: one implementation of every order. */
export function connect(functions) { core = functions; lendSites(siteFree); }
export { purse };
/** The purse as it stands once every house has settled with its kin: the figure a price is reckoned from. */
const account = w => { reconcileSociety(w); return purse(w); };
/** Pays from the family purse; what it cannot pay it owes. A negative sum is a receipt. */
function payFamily(w, coins) {
  if (coins <= 0) { if (coins) changeGroupWealth(w, purse(w).id, -coins); return; }
  reconcileSociety(w); const g = purse(w), q = Math.min(g.wealth, coins); if (q) changeGroupWealth(w, g.id, -q);
  if (coins > q) { g.debt += coins - q; w.cohorts[g.cohort].debt += coins - q; w.society.aggregate[g.cohort].debt += coins - q; }
}
const context = (w, base) => {
  const ctx = {
    report: base.report, refresh: base.refresh, account, known: (kind, n) => seen(w, kind, n), purse, pay: payFamily, buildings: getBuildings, syncHouse,
    raise: core.raise,
    open: (kind, data) => open(w, kind, data, ctx), fall: (what, kind, text) => fall(w, what, kind, text, ctx),
    may: (x, person, c, proxy) => gate(x, person, c, () => core.validate(x, c), { ...ctx, proxy }), 
    // Whatever the gate allows only as a contract is let as one, unless it has been awarded already.
    act: (x, person, c, proxy, awarded = false) => { const pass = gate(x, person, c, () => core.validate(x, c), { ...ctx, proxy }); return !pass.ok ? pass : !awarded && contractable(x, c, pass.decree) ? tender(x, person, c, pass.decree, ctx) : carry(x, person, c, pass, () => core.apply(x, c), ctx); },
    // Private politics is paid for privately (a rival’s dinner, a suit against your steward).
    petition: (x, d, id) => privately(x, d, { ...ctx, pay: () => {} }, () => core.decisionIssue(x, d, id)), resolvePetition: (x, d, id) => { privately(x, d, ctx, () => core.resolveDecision(x, d, id)); x.decisions = x.decisions.filter(y => y !== d); },
    choice: (kind, id) => (REALM_PETITIONS[kind] ?? WORLD_PETITIONS[kind])?.choices.find(o => o.id === id) ?? BASE[kind]?.[id] ?? null,
    appointment: (x, c) => { const issue = orderIssue(x, c, ctx); if (!issue) ORDERS[c.type].run(x, c, ctx); else ctx.report('politics', 'An appointment comes to nothing', issue.message); },
  };
  return ctx;
};
/** How the oldest petitions lean, which carry no figures of their own. */
const BASE = Object.freeze({ debt: { relief: { support: [8, -4, 0], coins: 180 }, defer: { support: [-5, 0, 0] } }, harvest: { ration: { support: [3, -1, 0] }, watch: { support: [0, 2, 0] } }, festival: { fund: { support: [6, 0, 10], coins: 100 }, postpone: { support: [0, 0, -5] } }, woodland: { protect: { support: [0, -1, 2] }, work: { support: [1, 1, 0] } }, crowding: { credit: { support: [3, 1, 0], coins: 120 }, wait: { support: [0, 1, 0] } }, levy: { accept: { influence: 6 }, refuse: { support: [2, -6, 0], coins: 200, defaulted: true } } });
const OWN = new Set(['rival-feast', 'rival-suit', 'rival-bid']);
const privately = (w, d, ctx, run) => whole(w, () => OWN.has(d.kind) ? byFamily(w, ctx, run) : run());
const FULL = Object.freeze({ construct: true, spend: true, tax: true, trade: true, ritual: true, levy: true });
function whole(w, run) { const kept = w.authority; w.authority = { ...FULL }; try { return run(); } finally { w.authority = kept; } }

// ── The beginning ──
/** What later versions added to the record of a town. A new campaign and one from an older release are completed by the same lines. */
export function completePolity(w) {
  const g = w.constitution; if (!g) return;
  for (const [k, v] of Object.entries({ estate: newEstate, renown: newRenown, field: () => ({}), pairs: () => ({}), beaten: () => null, tokens: () => [], guardian: () => null, hidden: () => null, sided: () => null, sacred: () => null, vowed: () => null, muster: () => null, light: () => 0, held: () => 0, walked: () => 0, gap: () => null, gone: () => ({}), afar: () => [], told: () => ({}), lastCall: () => openingDay(w), reasons: () => [], place: () => w.people ? newPlace(w) : null, turned: () => null, nextRule: () => 0, readied: () => null, raid: () => null, supply: () => null, carrier: () => null, alone: () => ({}), deeds: newDeeds, closed: () => null, shown: () => null, answers: newAnswers, nextAnswer: () => 0, shops: () => adoptShops(w), leaders: () => w.neighbors && w.peers ? seedNeighbours(w) : [] })) g[k] ??= v();
  for (const s of g.stakes) s.share ??= false; for (const s of g.estate.shops) s.tile ??= null; for (const x of g.contracts) { x.offer ??= null; x.job ??= null; }
  if (w.desk) { w.desk.rules ??= []; w.desk.cases = w.desk.cases.filter(c => c.kind === 'petition' || matterOf(c.kind)); }
  if (w.familia) { w.familia.deputy ??= null; for (const m of w.familia.members) m.willed ??= false; }
  // Before 6.4 a promise outlived whoever had given it.
  for (const o of w.obligations ?? []) if (o.settled === null && [o.debtor, o.creditor].some(id => /^[phr]\d+$/.test(id) && !personOf(w, id))) o.settled = w.day;
}
export function beginPolity(w, options, base) {
  if (!Object.hasOwn(options, 'constitutionRevision')) return;
  if (options.constitutionRevision !== CONSTITUTION_REVISION || !w.peers) throw new Error('A constitution needs constitution-v1 and civic-v7');
  const rec = recordFor(w.options, w.startYearBCE, w.content); if (!rec) throw new Error(`No constitution describes ${w.options.scenario} in ${w.startYearBCE} BCE`);
  w.taxRate = 0; w.ration = false;
  w.constitution = { version: 2, id: rec.id, phase: rec.firstPhase, since: w.day, offices: {}, opened: {}, decrees: [], requests: [], motions: [], votes: [], polls: [], changes: [], grants: {}, agreements: {}, standing: {}, sent: [], romans: [], tried: {}, episodes: [], diverged: [], hulls: [], wrecked: 0,
    dealt: { day: w.day, country: 0, dealers: 0, short: 0 }, rationed: 0, nextPerson: 0, nextDebt: 0, nextMotion: 0, nextDecree: 0, nextRequest: 0, nextCase: 0, nextMandate: 0, romeDays: core.romeDays(w), service: 55, seedOwed: 0, arrivals: { town: 0, country: 0 }, newcomers: 0, left: 0, foreclosed: 0, labourDays: 0, revenue: 0, thinSince: null, censusDue: null, counted: null, auditDue: null, gifts: 0, fraud: 0, convictions: 0, roof: 0, roofer: null, water: 0, ditch: 0, titles: 0, archive: null, famine: 0, unsown: 0, peak: w.population,
    contracts: [], nextContract: 0, unrest: seedUnrest(w), billet: null, receipts: [], audience: null, referred: null, reapers: null, merchants: [], cargoes: [], stakes: [], nextCargo: 0, justice: 50, regard: null, springs: 0 };
  completePolity(w); Object.assign(w, { desk: { cases: [], mandates: [], rules: [] }, agenda: [], people: [], obligations: [], country: [], familia: null, fate: { town: null, house: null, warnings: [], past: [], over: false } });
  // Your house is a household with a purse of its own, not the pooled cash of the landed.
  const landed = w.society.groups.filter(g => g.cohort === 3 && g.legalCondition === 'freeborn').sort((a, b) => b.count - a.count)[0], heads = Math.max(1, Math.min(HOUSE_HEADS, landed.count - 1)), before = w.society.nextGroup;
  splitTenantFamily(w, landed.id, `The house of ${player(w).name.split(' ')[1] ?? player(w).name}`, heads);
  const mine = w.society.groups.find(g => g.id === `g${before}`), share = Math.floor((landed.wealth + mine.wealth) / PURSE_SHARE); landed.wealth += mine.wealth - share; mine.wealth = share; player(w).group = mine.id; mine.tenure = 'owner';
  // One of the estates of the landed is yours, with its crop.
  const farm = w.society.tenures.find(t => t.owner === landed.id && !t.tenant); if (farm) farm.owner = mine.id; publishSociety(w);
  nameFarms(w);
  seedPeople(w); seedCountry(w); seedOffices(w); seedFamilia(w); seedMerchants(w); drawOwnWeek(w);
  if (affairs(w).spend.decide.length) openingDecrees(w);
  if (rec.player.office) w.constitution.auditDue = holdersOf(w, rec.player.office).find(h => h.holder === you(w))?.until ?? null; if (w.constitution.auditDue) w.constitution.auditDue -= 6;
  publish(w); base.refresh(); w.constitution.peak = w.population; seedRegard(w); w.constitution.place = newPlace(w); welcome(w, context(w, base));
  // The older engine has opened its own campaign in words that fit no office here.
  const [money, lawsuits, soldiers] = ['spend', 'justice', 'levy'].map(affair => settles(w, affair));
  w.events = []; base.report('politics', `${imagined(w.options)?.title ?? getContent(w).scenarios[w.options.scenario].name.split(/ · |,/)[0]}, ${w.startYearBCE} BCE`, `${rec.summary} ${rec.player.office ? `You are ${withArticle(titleIn(w, rec.player.office))}` : `You are ${rec.player.role.replace(/^./, x => x.toLowerCase())}${/without office/.test(rec.player.role) ? '' : ', and hold no office'}`}. On public money ${money === lawsuits ? 'and' : `${money},`} on lawsuits ${lawsuits}, and on soldiers for Rome ${soldiers}.`, 'significant');
}
/** The first morning is yours: nobody stands at the door yet, except where the game is being learnt. */
const welcome = (w, ctx) => { if (isFirstDays(w)) firstDays(w, (kind, scene) => open(w, kind, {}, ctx, scene)); };
/** What last year's magistrates left in force: somebody already pays the clerks and collects the rents. */
function openingDecrees(w) {
  for (const id of ['running', 'rents', 'measures']) { const p = PURPOSES[id], a = affairs(w)[p.affair]; if (!a.decide.length || !a.carryOut.length) continue; w.constitution.decrees.push({ id: w.constitution.nextDecree++, caseId: null, affair: p.affair, proposer: lastYear(w, a), decidedBy: [...a.decide], terms: { purpose: id, place: null, limit: 0, used: 0 }, budget: Math.floor(p.budget / 2), spent: 0, until: w.day + 120 + 30 * w.constitution.nextDecree, closed: false, fund: 'public', rebate: 0 }); }
}
/** Who brought them: not you, who have just come in, but another holder of the right, or the best known man of the body that has it. */
function lastYear(w, { propose, decide, carryOut }) {
  const others = w.people.filter(p => p.household !== HOUSE && p.sex === 'm' && !p.roles.includes('household')).sort((a, b) => b.standing - a.standing || a.id.localeCompare(b.id)), of = role => others.find(p => p.roles.includes(role))?.id;
  for (const id of [...propose, ...decide, ...carryOut]) { const who = isOffice(w, id) ? holdersOf(w, id).find(h => h.holder !== you(w))?.holder : of({ council: 'council', assembly: 'broker', meeting: 'broker' }[bodyDef(w, id).kind]); if (who) return who; }
  return others[0].id;
}
/** Townspeople for the first day, by the record, spread over the four strata as they stand. */
export function scaleTown(w, options, content) {
  if (!Object.hasOwn(options, 'constitutionRevision')) return; const rec = recordFor(options, w.startYearBCE, content); if (!rec) return;
  const total = rec.people.filter(g => g.lives === 'town' && !/^New (settlers|families)/.test(g.name)).reduce((n, g) => n + g.count, 0), shares = SHARES[rec.id] ?? SHARES[rec.status] ?? SHARES.default;
  let rest = total; for (const [i, c] of w.cohorts.entries()) { const n = i === 3 ? rest : Math.floor(total * shares[i] / 100); rest -= n; const old = c.count; c.count = Math.max(4, n); for (const k of ['wealth', 'debt', 'inventory']) c[k] = Math.floor(c[k] * c.count / Math.max(1, old)); }
}
/** Smallholders and labourers, tenants, artisans and freed people, and the landed, in the hundred. Invented, but no longer the same everywhere. */
const SHARES = Object.freeze({ default: [52, 31, 11, 6], 'latin-colony': [54, 28, 10, 8], 'command-post': [58, 24, 14, 4], 'provincial-city': [44, 32, 14, 10], 'cosa-197': [50, 26, 10, 14], 'cosa-218': [52, 28, 8, 12], 'corinth-44': [36, 14, 44, 6], 'turris-41': [40, 18, 36, 6], 'puteoli-105': [34, 22, 36, 8], 'narbo-118': [48, 24, 22, 6], 'sinope-45': [42, 32, 18, 8], 'ostia-240': [50, 26, 18, 6], 'ostia-218': [46, 26, 22, 6], 'ostia-240-harbour': [46, 24, 24, 6] });
/** A promise made to the whole town falls due: your name, and those who sway votes, move with it. */
export function wordKept(w, kept) {
  const p = personOf(w, you(w)), before = p.standing;
  because(w, kept ? 'you kept what you had promised the town' : 'you did not keep what you had promised the town', () => { p.standing = fit(before + (kept ? 8 : -12), 0, 100); for (const b of w.people) if (b.roles.includes('broker')) changeTie(b, HOUSE, kept ? 8 : -12); });
  return `your name ${p.standing > before ? '+' : ''}${p.standing - before}`;
}
/** The older records are kept in step: they say whether you sit, and nothing more. */
export function publish(w) {
  const s = w.society, o = s.offices.find(x => x.id === s.primaryOffice);
  if (o) o.holder = yourOffices(w).some(id => officeDef(w, id).decides) ? s.player : 'fabia';
  w.settlement.world.enslaved = s.groups.find(g => g.legalCondition === 'enslaved')?.count ?? 0;
  w.authority = bridge(w); syncName(w);
}
function syncName(w) { const p = personOf(w, you(w)); if (p) { p.name = player(w).name = w.settlement.realm.house.members.find(m => m.id === w.settlement.realm.house.head)?.name ?? player(w).name; } }

// ── The day ──
export function polityDay(w, base) { const mark = w.nextEvent; because(w, () => headline(w, mark), () => dayOf(w, base)); placeDay(w); }
function dayOf(w, base) {
  const ctx = context(w, base), g = w.constitution, doy = w.day % YEAR; if (w.fate.over) { publish(w); return; }
  const tasks = rulesOf(w).civic_calendar(w.day, harvestDay(w));
  mourn(w, syncHouse(w), ctx); if (tasks & 65) syncRivals(w); // each month, and on New Year’s day, when houses pass to heirs and new ones rise
  if (g.auditDue !== null && w.day > g.auditDue) g.auditDue = null;
  sealDay(w, ctx);
  patronDies(w, ctx, 1); raidsDay(w, ctx); boldDay(w, ctx); deskDay(w, ctx); rivalsDay(w, ctx); decreesDay(w, ctx); officesDay(w, ctx); obligationsDay(w, ctx);
  contractInHand(w, ctx); contractsDay(w, ctx); supplyDay(w, ctx); venturesDay(w, ctx); billetsDay(w, ctx); receiptsDay(w, ctx); audienceDay(w, ctx); referredDay(w, ctx); merchantsDay(w, ctx); estateDay(w, ctx); musterDay(w, ctx); sidesDay(w, ctx); sacredDay(w, ctx);
  if (g.hearings) hearingDay(w, ctx);
  shipsDay(w, ctx); if (tasks & 4) { marketDay(w); dealersDay(w); }
  if (tasks & 8) countryHarvest(w, ctx);
  if (tasks & 16) sowing(w, ctx);
  if (tasks & 32) {
    reckon(w); programme(w, ctx); tableMonth(w, ctx, (who, purpose) => { const terms = { purpose, ...cost(w, PURPOSES[purpose]) }; return !proposalIssue(w, who, terms) && !!propose(w, who, terms, ctx); }); countryMonth(w, ctx); revenueMonth(w); armyRations(w, ctx); familiaMonth(w); because(w, null, () => standingMonth(w)); famineMonth(w, ctx); fateMonth(w, ctx, standing); estateMonth(w); unrestMonth(w, ctx); merchantsMonth(w, ctx); yardsMonth(w); shopsMonth(w, ctx); regardMonth(w, ctx); neighboursMonth(w, ctx); letter(w, ctx);
    const mine = yourOffices(w).map(o => holdersOf(w, o).find(h => h.holder === you(w)).until).filter(Boolean); if (mine.length && officeAnswers(w)) g.auditDue = Math.min(...mine) - 6;
  }
  if (tasks & 64) { closeYear(w); regardYear(w, ctx); peopleYear(w, ctx); familiaYear(w, ctx); dutiesYear(w, ctx); renownYear(w); }
  const counters = affairs(w).census.carryOut.filter(id => isOffice(w, id)).flatMap(id => holdersOf(w, id)); if (counters[0] && w.day === counters[0].from + 60 && ['censor', 'commissioners'].some(id => affairs(w).census.carryOut.includes(id))) enrol(w, counters[0].holder, ctx);
  if (recordOf(w).id === 'placentia-218' && yearNow(w) === 200 && doy === 90) sack(w, ctx, standing);
  heirsDay(w);
  const t = transitionDue(w); if (t) change(w, t, ctx);
  publish(w);
}
/** Somebody of the house has died: how he is buried is your business, his will is read, and if no grown man is left somebody must lend the house his authority. */
function mourn(w, gone, ctx) {
  const dead = gone.find(p => p.roles.includes('head')) ?? gone[0]; if (!dead) return; const heir = personOf(w, you(w));
  ctx.open('funeral', { name: dead.name, high: dead.past.length > 0 || dead.roles.includes('head') });
  if (!dead.roles.includes('head')) return;
  willRead(w, ctx); if (heir && (heir.sex === 'f' || w.day - heir.born < 17 * YEAR)) ctx.open('guardian', {});
}
const officeAnswers = w => yourOffices(w).some(id => affairs(w).spend.carryOut.includes(id) || affairs(w).spend.decide.includes(id));
/** Your bailiff sells what the farm can spare, and looks after it as well as he can. Nobody in charge costs a little every month. */
function estateMonth(w) {
  const m = w.desk.mandates.find(x => x.scope.includes('estate')), p = m && personOf(w, m.to), group = purse(w);
  for (const t of w.society.tenures) if (t.owner === group.id) { const e = w.estates.find(x => x.id === t.estate); if (p) { e.soil = clamp(e.soil + (w.day % 90 === 0 && p.skills.farming >= 50 ? 1 : 0), 20, 100); m.log = m.log.slice(-11); } else if (w.day % 90 === 0) e.soil = clamp(e.soil - 1, 20, 100); }
}
/** The decree that an officeholder carries out by each order. Buildings bring their own names. */
const DEEDS = Object.freeze({ import: 'purchase', release: 'store', festival: 'feast', levy: 'contingent', 'realm.garrison': 'watch', 'realm.vow': 'vow' });
/** A deed in words: the decree or the building it was for, a decree forbidden, or else the affair it belongs to. */
const deedName = (w, a) => a.act === 'blocked' ? 'a decree forbidden' : lower((PURPOSES[DEEDS[a.act] ?? a.act] ?? getBuildings(w)[a.act])?.name ?? affairIn(a.affair));
/** What an officeholder has done, in words, the first of them first, each once. */
export const deedsIn = (w, acts) => [...new Set(acts.map(a => deedName(w, a)))].slice(0, 3);
/** One line for each affair and whoever carries it. The words are made when it is read; the record keeps the facts. */
export function monthlyLines(w) {
  const since = w.day - 30, lines = [];
  for (const [office, list] of Object.entries(w.constitution.offices)) for (const h of list) { const done = h.acts.filter(a => a.day > since); if (done.length && h.holder !== you(w)) lines.push(`${nameOf(w, h.holder)}, ${titleIn(w, office)}: ${deedsIn(w, done).join(', ')}.`); }
  for (const m of w.desk.mandates) { const n = m.log.filter(l => l.day > since).length; if (n) lines.push(`${nameOf(w, m.to)}, for you: ${n} ${n === 1 ? 'matter' : 'matters'} settled.`); }
  return lines;
}
function letter(w, ctx) { const lines = monthlyLines(w); if (lines.length) ctx.report('politics', 'The month’s letter', lines.slice(0, 7).join(' ')); }
/** What the town owes is looked at once a year by the one it is owed to. A creditor who is not there asks for nothing. */
function dutiesYear(w, ctx) {
  for (const d of dutiesNow(w)) {
    const good = d.owedTo === 'commander' || d.owedTo === 'praetor' || d.owedTo === 'governor' ? w.grain >= 900 && w.constitution.service >= 40 : w.settlement.world.arrears === 0;
    w.constitution.service = fit(w.constitution.service + (good ? 3 : -6), 0, 100); if (!good) warn(w, 'duty', `${d.name}: not enough`, `${upper(theTitle(w, d.owedTo))} ${many(theTitle(w, d.owedTo)) ? 'have' : 'has'} been told. ${d.terms}`, ctx);
  }
  const p = personOf(w, you(w)); if (w.constitution.service < 25 && recordOf(w).status === 'command-post' && yourOffices(w).length && p) { for (const o of yourOffices(w)) w.constitution.offices[o] = holdersOf(w, o).filter(h => h.holder !== you(w)); w.constitution.service = 45; ctx.report('politics', 'You are recalled', 'The letter is short. Another man is already on the ship. You keep your friends here, and your own affairs.', 'urgent'); }
}

// ── Orders of your own ──
const text = (s, n = 40) => typeof s === 'string' && s.length > 0 && s.length <= n, int = (v, a, b) => Number.isSafeInteger(v) && v >= a && v <= b, keys = (c, n) => Object.keys(c).length === n;
const motionTerms = c => ({ purpose: c.purpose, budget: c.budget, limit: c.limit, days: PURPOSES[c.purpose].days, fund: c.fund, ...(c.place ? { place: { tile: c.place.tile, building: c.place.building } } : {}) });
const termsSyntax = c => typeof c.purpose === 'string' && Object.hasOwn(PURPOSES, c.purpose) && int(c.budget, 0, 5000) && int(c.limit, 0, 5000) && ['public', 'family'].includes(c.fund) && (!Object.hasOwn(c, 'place') || !!c.place && keys(c.place, 2) && int(c.place.tile, 0, 1e6) && typeof c.place.building === 'string' && PURPOSES[c.purpose].affair === 'works');
/** So many fields, and perhaps a site that has been chosen. */
const terms = (c, n) => keys(c, Object.hasOwn(c, 'place') ? n + 1 : n) && termsSyntax(c);
/** Whether what you ask for can stand where you ask for it. */
function siteIssue(w, c) {
  if (!c.place) return null; const d = getBuildings(w)[c.place.building], t = w.map.tiles[c.place.tile];
  if (!d || !t || !worksOf(w, c.purpose).includes(d.role)) return no('BUILDING', 'That is not what this proposal is for.');
  if (d.cost > c.budget) return no('OVER_BUDGET', `It costs ${d.cost} coins, and you ask for ${c.budget}.`);
  return siteFree(w, c.place);
}
/** Whether a work could stand on a plot, leaving aside who builds it, and out of what. */
export const siteFree = (w, place) => whole(w, () => { const issue = core.validate(w, { type: 'build', ...place }); return issue && !['FUNDS', 'RESOURCES', 'LABOR'].includes(issue.code) ? issue : null; });
export const ORDERS = {
  ...deskOrders,
  // Passage of an hour is an explicit journal entry. It cannot reserve a
  // future appointment, undo a commitment or change somebody else's day.
  'polity.elapsed': {
    syntax: c => keys(c, 2) && int(c.through, 1, 4),
    parts: () => 0,
    issue: (w, c) => {
      const me = you(w), next = slot(w, me, w.day, 1);
      return !inTown(w, me) || next < 0 || next >= c.through ? no('NO_TIME', 'Those hours have already passed.') : null;
    },
    run(w, c) {
      const me = you(w);
      for (let next; (next = slot(w, me, w.day, 1)) >= 0 && next < c.through; )
        book(w, me, w.day, 1, c.type);
    },
  },
  'polity.hearing': HEARING_ORDER,
  'polity.inquest': INQUEST_ORDER,
  'polity.propose': { syntax: c => terms(c, 5), parts: () => 1, issue: (w, c) => proposalIssue(w, you(w), motionTerms(c)) ?? siteIssue(w, c), run: (w, c, ctx) => propose(w, you(w), motionTerms(c), ctx) },
  // Somebody with the right to propose may be asked to bring it.
  'polity.ask': {
    syntax: c => terms(c, 6) && text(c.person), parts: () => 1,
    issue: (w, c) => { const p = personOf(w, c.person); return !p || p.id === you(w) ? no('NOT_ASKED', 'There is nobody to ask.') : !inTown(w, you(w)) || !inTown(w, p.id) ? no('NOT_PRESENT', 'You must both be in town.') : askedLately(w, p.id) ? no('BLOCKED', 'You asked him not long ago.') : proposalIssue(w, p.id, motionTerms(c)) ?? siteIssue(w, c); },
    run: (w, c, ctx) => ask(w, personOf(w, c.person), motionTerms(c), ctx),
  },
  // Where a Roman decides, a friend at Rome can take it to him.
  'polity.patron': { syntax: c => terms(c, 6) && int(c.friend, 0, 2), parts: () => 1, issue: (w, c) => PATRON_ORDER.issue(w, c, no, () => alreadyPut(w, c.purpose, false, c.place) ? no('BLOCKED', 'This has been put already.') : siteIssue(w, c)), run: (w, c, ctx) => PATRON_ORDER.run(w, c, ctx, more => propose(w, you(w), motionTerms(c), ctx, { ...more, at: table(w, PURPOSES[c.purpose].affair).findIndex(id => outside(w, id)) })) },
  'polity.alone': { ...ALONE_ORDER, syntax: c => ALONE_ORDER.syntax(c, keys), issue: (w, c) => ALONE_ORDER.issue(w, c, no, purse(w)) },
  // What nobody voted, and what comes of it.
  'polity.overstep': BOLD_ORDER,
  'polity.trial': { ...TRIAL_ORDER, issue: (w, c, ctx) => TRIAL_ORDER.issue(w, c, ctx, order => deskOrders['polity.case'].issue(w, order, ctx)), run: (w, c, ctx) => TRIAL_ORDER.run(w, c, ctx, settleCase) },
  'polity.share': { ...SHARE_ORDER, syntax: c => SHARE_ORDER.syntax(c, keys, int, text), issue: (w, c) => SHARE_ORDER.issue(w, c, no, purse(w)) },
  'polity.carrier': { ...CARRIER_ORDER, syntax: c => CARRIER_ORDER.syntax(c, keys, int), issue: (w, c) => CARRIER_ORDER.issue(w, c, no, purse(w)) },
  'polity.bid': { ...BID_ORDER, syntax: c => BID_ORDER.syntax(c, keys, int), issue: (w, c) => BID_ORDER.issue(w, c, no) },
  // A decree for works may also go to mending what stands already.
  'polity.mend': {
    syntax: c => keys(c, 3) && int(c.decree, 0, 1e9) && int(c.tile, 0, 1e5), parts: () => 1,
    issue(w, c) {
      const d = w.constitution.decrees.find(x => x.id === c.decree && !x.closed), works = d && worksOf(w, d.terms.purpose), t = w.map.tiles[c.tile]; if (!works) return no('NO_DECREE', 'There is no such decree for public works.');
      if (carrier(w, d) !== you(w)) return no('NO_OFFICE', 'Somebody else carries this out.');
      if (!inTown(w, you(w))) return no('NOT_PRESENT', 'You are away from the town.');
      if (d.mend) return no('BLOCKED', 'The mason is still at the last one.');
      if (!t?.building || t.owner !== 'public' || t.building.progress < 100 || t.building.condition >= 100 || !works.includes(getBuildings(w)[t.building.type]?.role)) return no('BUILDING', 'There is nothing there that this decree could mend.');
      return mendCost(w, t) > Math.min(left(d).coins, w.treasury) ? no('OVER_BUDGET', `The mason asks ${tally(mendCost(w, t), 'coins')}.`) : null;
    },
    run(w, c, ctx) { const d = w.constitution.decrees.find(x => x.id === c.decree), t = w.map.tiles[c.tile]; mend(w, d, t); ctx.report('construction', `The mason goes to the ${lower(getBuildings(w)[t.building.type].name)}`, `He has ${tally(mendDays(t), 'days')}’ work there, he says, and he has said so before.`); },
  },
  // What was decreed on your motion, and is yours to carry out: you see to it in person. `quantity` is the grain handed out from an open store.
  'polity.carry': {
    syntax: c => keys(c, 3) && int(c.decree, 0, 1e9) && int(c.quantity, 0, 5000), parts: () => 1,
    issue(w, c) {
      const d = w.constitution.decrees.find(x => x.id === c.decree && !x.closed), p = d && PURPOSES[d.terms.purpose]; if (!d) return no('NO_DECREE', 'There is no such decree.');
      if (inForce(d)) return no('BLOCKED', 'It works by being in force.');
      if (carrier(w, d) !== you(w)) return no('NO_OFFICE', 'Somebody else carries this out.');
      if (!inTown(w, you(w))) return no('NOT_PRESENT', 'You are away from the town.');
      if (d.terms.purpose === 'store') return !left(d).grain ? no('OVER_BUDGET', 'All that was voted has been handed out.') : c.quantity < 1 || c.quantity > left(d).grain ? no('OVER_BUDGET', `The decree has ${left(d).grain} grain left.`) : c.quantity > w.grain ? no('OVER_BUDGET', `The store holds ${w.grain} grain.`) : null;
      if (d.terms.purpose === 'contingent' && w.levyDue <= w.day) return no('BLOCKED', 'Rome has not called for the men yet. The money and the grain are kept ready.');
      return p.grain && d.terms.limit && w.grain < 20 ? no('OVER_BUDGET', 'The store is empty.') : null;
    },
    run(w, c, ctx) {
      const d = w.constitution.decrees.find(x => x.id === c.decree), before = `${d.spent}/${d.terms.used}/${d.closed}/${w.constitution.contracts.length}`;
      execute(w, d, you(w), { ...ctx, now: c.quantity || true });
      if (before === `${d.spent}/${d.terms.used}/${d.closed}/${w.constitution.contracts.length}`) ctx.report('politics', `${PURPOSES[d.terms.purpose].name}: nothing could be done today`, d.terms.purpose === 'purchase' ? 'No seller within reach has grain at a price the decree can bear.' : 'The site, the men or the money were wanting.');
      else if (d.terms.purpose === 'store') ctx.report('economy', 'Grain is handed out', `${c.quantity} measures from the open store. ${left(d).grain} more may be given under the decree.`);
      else if (['relief', 'purchase', 'embassy', 'watch', 'treaty', 'strike', 'contingent'].includes(d.terms.purpose)) ctx.report('politics', `${PURPOSES[d.terms.purpose].name}: it is done`, `${d.spent ? `${tally(d.spent, 'coins')} paid out.` : 'It cost the chest nothing.'}`);
    },
  },
  'polity.vote': { syntax: c => keys(c, 3) && int(c.motion, 0, 1e9) && typeof c.yes === 'boolean', parts: () => 0, issue: (w, c) => { const m = w.constitution.motions.find(x => x.id === c.motion); return !m ? no('NOT_ASKED', 'It has been settled.') : !inTown(w, you(w)) ? no('NOT_PRESENT', 'A voice counts only where it is heard.') : !rights(w, you(w), m.affair).votes && !rights(w, you(w), m.affair).decides ? no('NO_OFFICE', `${upper(whoDecides(w, m.affair))} will settle this.`) : null; }, run(w, c) { w.constitution.motions.find(x => x.id === c.motion).pledges[you(w)] = c.yes ? 30 : -30; } },
  'polity.block': { syntax: c => keys(c, 2) && int(c.decree, 0, 1e9), parts: () => 1, issue: (w, c) => { const d = w.constitution.decrees.find(x => x.id === c.decree && !x.closed); return !d ? no('NO_DECREE', 'There is no such decree.') : !rights(w, you(w), d.affair).block ? no('NO_OFFICE', 'You have no right to forbid this.') : !inTown(w, you(w)) ? no('NOT_PRESENT', 'A veto is spoken in person.') : d.spent ? no('BLOCKED', 'It has begun.') : oathIssue(w, d); }, run: (w, c, ctx) => block(w, you(w), w.constitution.decrees.find(x => x.id === c.decree), ctx) },
  'polity.stand': { syntax: c => keys(c, 3) && text(c.office) && text(c.person), parts: () => 0, issue: (w, c) => { const p = personOf(w, c.person); return !phaseOf(w).offices.includes(c.office) ? no('NO_OFFICE', 'There is no such office here.') : !['election', 'meeting'].includes(officeDef(w, c.office).filledBy) ? no('NO_OFFICE', 'Nobody is elected to it.') : c.person === 'nobody' ? null : !p || p.household !== HOUSE || p.roles.includes('household') ? no('NOT_ASKED', 'Only a man of your house can stand in its name.') : !eligible(w, p, c.office) ? no('NO_OFFICE', `He may not stand${officeDef(w, c.office).requires.length ? `: he must have been ${officeDef(w, c.office).requires.map(r => titleIn(w, r)).join(' and ')} first` : ''}.`) : null; }, run(w, c, ctx) { w.constitution.standing[c.office] = c.person; const nobody = c.person === 'nobody'; ctx.report('politics', nobody ? 'Your house will not stand' : `${nameOf(w, c.person)} will stand`, `${nobody ? 'Nobody of your house gives in his name' : 'He gives in his name'} for ${titleIn(w, c.office)}.`); } },
  // A canvass is walked: one conversation at a time.
  'polity.canvass': {
    syntax: c => keys(c, 4) && text(c.person) && text(c.office) && ['greet', 'promise', 'favour', 'gift'].includes(c.how), parts: () => 1,
    issue: (w, c) => { const p = personOf(w, c.person); return !p || p.household === HOUSE ? no('NOT_ASKED', 'There is nobody to win.') : !['election', 'meeting'].includes(officeDef(w, c.office)?.filledBy) || !phaseOf(w).offices.includes(c.office) ? no('NO_OFFICE', 'There is no vote for that here.') : !inTown(w, you(w)) || p.where === 'army' ? no('NOT_PRESENT', 'You must meet him.') : w.constitution.agreements[p.id] ? no('BLOCKED', 'He has given his word already.') : c.how === 'favour' && !w.obligations.some(o => o.settled === null && o.debtor === p.id && o.creditor === you(w)) ? no('NOT_ASKED', `${p.name} owes you nothing.`) : c.how === 'gift' && purse(w).wealth < 40 ? no('OVER_BUDGET', 'It would cost 40 coins.') : null; },
    run(w, c, ctx) {
      const p = personOf(w, c.person), man = w.constitution.standing[c.office] && w.constitution.standing[c.office] !== 'nobody' ? w.constitution.standing[c.office] : you(w);
      const say = (title, how, more) => { const a = record(w, { title: `The vote for ${titleIn(w, c.office)}`, did: title, who: p.id, ...canvassed(w, p, { how, office: c.office, man, won: false, returned: false, ...more }) }); ctx.report('politics', title, a.said); };
      if (c.how === 'greet') { say(`You greet ${p.name} by name`, 'greet'); changeTie(p, HOUSE, 3 + Math.trunc(personOf(w, you(w)).skills.speech / 20)); return; }
      if (c.how === 'favour') w.obligations.find(o => o.settled === null && o.debtor === p.id && o.creditor === you(w)).settled = w.day;
      if (c.how === 'gift') { ctx.pay(w, 40); w.constitution.gifts++; if (p.traits.includes('honest')) { changeTie(p, HOUSE, -18); say(`${p.name} sends it back`, 'gift', { returned: true }); return; } }
      if (c.how === 'promise') { if (tie(p, HOUSE) < -30) { say(`${p.name} does not believe you`, 'promise'); return; } owe(w, you(w), p.id, 'support', { open: true, due: w.day + 400 }); }
      w.constitution.agreements[p.id] = man; say(`${p.name} gives ${p.sex === 'f' ? 'her' : 'his'} word`, c.how, { won: true });
    },
  },
  // A round of the whole forum, with the names whispered or remembered.
  'polity.walk': { ...WALKABOUT, syntax: c => WALKABOUT.syntax(c, keys, text), issue: (w, c) => WALKABOUT.issue(w, c, no) },
  // Going to see a district takes days for the far ones; you know it afterwards.
  'polity.inspect': { syntax: c => keys(c, 2) && int(c.district, 0, 15), parts: (w, c) => w.country[c.district] ? visitParts(w, w.country[c.district]) : 0, issue: (w, c) => !w.country[c.district] ? no('NOT_ASKED', 'There is no such place.') : !inTown(w, you(w)) ? no('NOT_PRESENT', 'You are away.') : null, run(w, c, ctx) { const d = w.country[c.district], harvest = reaping(w); d.lastSeen = Math.max(1, w.day); d.mood = fit(d.mood + 3, 0, 100); seen(w, 'farmer', harvest ? 8 : 3); personOf(w, you(w)).skills.farming = fit(personOf(w, you(w)).skills.farming + 1, 0, 100); for (const p of w.people) if (p.unit - 4 === d.id) changeTie(p, HOUSE, harvest ? 10 : 6); ctx.report('agriculture', harvest ? `You go to the harvest at ${placeIn(d.name)}` : `You ride out to ${placeIn(d.name)}`, `${harvest ? 'You sleep in a barn and are up before the reapers. Two days, and not much of the first is spent sitting down. ' : ''}The old corn will last ${breadMonths(d) === 1 ? 'a month' : `${tally(breadMonths(d), 'months')}`}. ${d.debt ? `They owe ${d.debt}.` : 'They owe nothing.'}`); } },
  'polity.seal': SEAL_ORDER,
  'polity.field': { ...FIELD_ORDER, syntax: c => FIELD_ORDER.syntax(c, keys, int), issue: (w, c) => FIELD_ORDER.issue(w, c, no) },
  'polity.estate': { ...ESTATE_ORDER, syntax: c => ESTATE_ORDER.syntax(c, keys, text), issue: (w, c) => ESTATE_ORDER.issue(w, c, no, purse(w)) },
  'polity.neighbour': { ...NEIGHBOUR_ORDER, syntax: c => NEIGHBOUR_ORDER.syntax(c, keys, int), issue: (w, c) => NEIGHBOUR_ORDER.issue(w, c, no, purse(w)) },
  // Two who stand together: you speak for him, and he for your man. It is a promise like any other.
  'polity.pair': {
    syntax: c => keys(c, 3) && text(c.office) && text(c.person), parts: () => 1,
    issue: (w, c) => !phaseOf(w).offices.includes(c.office) ? no('NO_OFFICE', 'There is no such office here.') : !inTown(w, you(w)) ? no('NOT_PRESENT', 'You must meet him.') : pairIssue(w, c.office, c.person, no),
    run(w, c, ctx) { const p = personOf(w, c.person); w.constitution.pairs[c.office] = p.id; changeTie(p, HOUSE, 8); owe(w, you(w), p.id, 'support', { open: true, due: w.day + 400 }); record(w, { title: `The vote for ${titleIn(w, c.office)}`, did: `${p.name} asks for votes beside your man`, who: p.id, ...paired(w, p) }); ctx.report('politics', `${p.name} asks for votes beside your man`, 'You walk round the forum together. His friends greet you, and yours greet him, and his enemies have noticed it as well.', 'significant'); },
  },
  'polity.stake': { ...STAKE, syntax: c => STAKE.syntax(c, keys, int, text), issue: (w, c) => STAKE.issue(w, c, no, purse(w)) },
  'polity.household': { syntax: c => keys(c, 4) && FAMILIA_ACTS.includes(c.act) && typeof c.person === 'string' && typeof c.value === 'string' && c.person.length < 20 && c.value.length < 20, parts: (w, c) => c.act === 'free' ? 1 : 0, issue: (w, c) => familiaIssue(w, c, no), run: runFamilia },
  'polity.fate': { syntax: c => keys(c, 2) && typeof c.on === 'boolean', parts: () => 0, issue: (w, c) => c.on ? mayGoOn(w) ? null : no('BLOCKED', 'Nobody is left to go on.') : w.fate.house || w.fate.town ? null : no('BLOCKED', 'Nothing has ended.'), run: (w, c, ctx) => c.on ? goOn(w, ctx) : end(w) },
};
export const isPolityOrder = type => typeof type === 'string' && Object.hasOwn(ORDERS, type);
export const politySyntax = c => ORDERS[c.type].syntax(c);
function orderIssue(w, c, ctx) { return w.fate.over ? no('BLOCKED', 'The story is over.') : (w.fate.house || w.fate.town) && c.type !== 'polity.fate' ? no('BLOCKED', 'First decide whether to go on.') : ORDERS[c.type].issue(w, c, ctx); }

/** One gate for every order you give. `run` is the order's own check. */
export function check(w, c, run, base) {
  const ctx = context(w, base), me = you(w);
  if (isPolityOrder(c.type)) { const issue = orderIssue(w, c, ctx); if (issue) return issue; const n = ORDERS[c.type].parts(w, c); return n && inTown(w, me) && firstFree(w, me, n) < 0 ? no('NO_TIME', 'Your days are full for a week.') : null; }
  if (w.fate.over || w.fate.house || w.fate.town) return no('BLOCKED', 'First decide whether to go on.');
  if (c.type === 'decide') { const k = caseOfDecision(w, c.id), d = w.decisions.find(x => x.id === c.id); if (!d) return no('DECISION', 'That petition is closed.'); if (k && k.owner !== me) return no('NOT_ASKED', `This is for ${ownerName(w, k.owner)}. Write, or go and speak.`); if (!d.choices.some(x => x.id === c.choice)) return no('DECISION', 'That answer is not open.'); return ctx.petition(w, d, c.choice) ?? time(w, c); }
  if (c.type === 'civic.speech' && !yourOffices(w).length && !personOf(w, me)?.roles.includes('council')) return no('NO_OFFICE', 'Somebody with the right must call the people together.');
  const pass = gate(w, me, c, run, { ...ctx, direct: true }); return pass.ok ? time(w, c) : pass;
}
/** The decree that would pay for an order of yours that the town accepts, or null. */
export const payerOf = (w, c, run, base) => gate(w, you(w), c, run, { ...context(w, base), direct: true }).decree ?? null;
function time(w, c) { const n = hoursOf(w, c); return n && inTown(w, you(w)) && slot(w, you(w), w.day, n) < 0 ? no('NO_TIME', `This takes ${partsWord(n)}. ${freeParts(w) ? 'What is left of today is too short.' : 'Today is spent.'}`) : null; }
export function perform(w, c, apply, run, base) { const mark = w.nextEvent, first = w.constitution.nextAnswer; return because(w, () => headline(w, mark) ?? 'something you did', () => reckoned(w, account, () => performed(w, c, apply, run, base)), moved => { for (const a of answersSince(w, first)) a.heard ||= heard(w, moved, a.who); }); }
function performed(w, c, apply, run, base) {
  const ctx = context(w, base), me = you(w);
  if (isPolityOrder(c.type)) {
    const n = ORDERS[c.type].parts(w, c), day = n && inTown(w, me) ? firstFree(w, me, n) : w.day, id = c.case ?? null;
    if (n && inTown(w, me)) book(w, me, day, n, c.type, id, day > w.day ? JSON.parse(JSON.stringify(c)) : null);
    if (day > w.day) { base.report('politics', 'Set down for another day', `Today is full. It will be done on ${dayText(w, day)}.`); return { ok: true, day }; }
    ORDERS[c.type].run(w, c, ctx); goneAlone(w, c); publish(w); base.refresh(); return { ok: true };
  }
  const n = hoursOf(w, c); if (n && inTown(w, me)) book(w, me, w.day, n, c.type);
  let r;
  if (c.type === 'decide') { const k = caseOfDecision(w, c.id); if (k) { settleCase(w, k, c.choice, me, ctx); r = { ok: true }; } else r = privately(w, w.decisions.find(d => d.id === c.id), ctx, apply); }
  else { const pass = gate(w, me, c, run, { ...ctx, direct: true }); r = !pass.ok ? pass : contractable(w, c, pass.decree) ? tender(w, me, c, pass.decree, ctx) : carry(w, me, c, pass, apply, ctx); }
  // Whoever takes poor men to Rome at his own cost is thanked for it by those who speak for them.
  if (r.ok) { const affair = affairOf(w, c); if (affair) seenAt(w, affair, inTown(w, me)); if (['field', 'furrow'].includes(c.type)) seen(w, 'farmer', 2); if (['battle.fight', 'realm.garrison'].includes(c.type)) seen(w, 'soldier', 2); }
  if (r.ok && c.type === 'governance.comitia' && c.fund === 'family') for (const p of w.people) if (p.roles.includes('broker')) changeTie(p, HOUSE, 4);
  publish(w); return r;
}
/** Before you leave: who holds what, and what falls due while you are away. */
export function leaving(w, days) {
  const back = w.day + days, held = yourOffices(w).map(id => ({ office: titleOf(w, id), by: holdersOf(w, id).find(h => h.holder !== you(w))?.holder ?? null })), due = openCases(w).filter(c => c.owner === you(w) && c.due <= back);
  return { back, held: held.map(h => ({ ...h, name: h.by ? nameOf(w, h.by) : null })), due, votes: Object.keys(w.constitution.offices).filter(id => holdersOf(w, id).some(h => h.until !== null && h.until > w.day && h.until <= back)).map(id => titleOf(w, id)), mandates: w.desk.mandates };
}

// ── The record is checked when it is read ──
export function validatePolity(w, must, record) {
  if (!Object.hasOwn(w.options, 'constitutionRevision')) return must(!w.constitution && !w.desk && !w.people, 'unexpected constitution');
  must(w.options.constitutionRevision === CONSTITUTION_REVISION && !!w.constitution, 'constitution revision');
  const g = w.constitution, rec = recordFor(w.options, w.startYearBCE, w.content); must(g.version === 2 && rec?.id === g.id && Object.hasOwn(rec.phases, g.phase) && int(g.since, 0, w.day), 'constitution');
  const known = new Set(w.people.map(p => p.id)); must(Array.isArray(w.people) && w.people.length <= 110 && known.size === w.people.length, 'known people');
  for (const p of w.people) { record(p, 'id household name sex born condition citizenship roles skills traits where since interest standing ties unit past'); must(typeof p.name === 'string' && p.name.length <= 60 && ['m', 'f'].includes(p.sex) && int(p.standing, 0, 100) && ['freeborn', 'freed', 'enslaved'].includes(p.condition) && Object.values(p.ties).every(v => int(v, -100, 100)) && Object.values(p.skills).every(v => int(v, 0, 100)), 'person'); }
  must(Object.entries(g.gone).every(([id, name]) => /^[phr]\d+$/.test(id) && typeof name === 'string' && name.length <= 60), 'those who are gone');
  must(Object.keys(g.offices).every(id => rec.phases[g.phase].offices.includes(id)) && Object.keys(g.offices).length <= 32, 'an office that does not exist here');
  for (const [id, list] of Object.entries(g.offices)) { must(list.length <= Math.min(12, rec.offices[id].seats), 'seats'); for (const h of list) { record(h, 'holder from until aims acts'); must(int(h.from, 0, w.day) && (h.until === null || int(h.until, h.from, 1e9)), 'term'); } }
  validateBold(w, must, record, int);
  must(int(g.walked, 0, w.day + 1), 'the round of the forum'); must(g.decrees.length <= 64 && g.requests.length <= 16 && g.motions.length <= 24, 'constitution bounds');
  for (const d of g.decrees) must(AFFAIRS.includes(d.affair) && Object.hasOwn(PURPOSES, d.terms.purpose) && int(d.budget, 0, 1e6) && int(d.spent, 0, 1e6) && (d.budget === 0 || d.spent <= d.budget) && (!d.mend || int(d.mend.tile, 0, w.map.tiles.length - 1) && int(d.mend.until, 0, w.day + 60)), 'decree');
  must(w.desk.cases.length <= 64 && w.desk.mandates.length <= 32 && w.agenda.length <= 128 && w.obligations.length <= 256 && w.country.length >= 1 && w.country.length <= 12, 'desk bounds');
  for (const a of w.agenda) must(int(a.part, 0, 3) && int(a.parts, 1, 4) && a.part + a.parts <= 4, 'appointment'); 
  const seen = new Set(); for (const a of w.agenda) for (let i = 0; i < a.parts; i++) { const k = `${a.person}/${a.day}/${a.part + i}`; must(!seen.has(k), 'two commitments at once'); seen.add(k); }
  for (const d of w.country) { record(d, 'id name daysFromTown households grain men debt mood lastSeen fields'); must(int(d.grain, 0, 1e7) && int(d.debt, 0, 1e7) && int(d.mood, 0, 100) && Object.values(d.households).every(n => int(n, 0, 1e6)), 'district'); }
  must(Object.values(g.field).every(l => Array.isArray(l) && l.length <= 16) && g.tokens.length <= 4 && (g.sacred === null || int(g.sacred.coins, 0, 1e6)) && (g.hidden === null || int(g.hidden, 0, w.day)), 'candidates, tokens and debts');
  validateFamilia(w, must, record, int);
  for (const v of [validateEstate, validateRenown, validateCustom, validateNeighbours, validateMuster, validateFields, validateContracts, validateUnrest, validateBillets, validateAudience, validateMerchants, validateRegard, validateGap, validateShips, validateTales, validateReasons, validateAnswers, validateRaid, validateDeeds, validateSupply, validateVentures, validateAlone, validateSeals, validateHearings, validateShops]) v(w, must, record, int);
  const b = bridge(w); must(Object.keys(b).every(k => b[k] === w.authority[k]), 'office authority');
}
/** What a delegate of yours would do with the next matter in his charge. */
const quiet = Object.freeze({ report() {}, refresh() {} });
export const likelyNext = (w, m) => likely(w, m, context(w, quiet));
const caseOf = (w, id) => w.desk.cases.find(c => c.id === id);
/** How whoever decides a matter leans: the odds of each answer that he may give. */
export const leaning = (w, id) => inclination(w, caseOf(w, id), context(w, quiet));
/** Why an answer cannot be given as things are, whoever decides; null where it can. */
export const hindrance = (w, id, option) => optionIssue(w, caseOf(w, id), option, context(w, quiet))?.message ?? null;
/** In a copy of the town: a matter settled by whoever decides it. */
export const settleFor = (w, id, option) => settleCase(w, caseOf(w, id), option, caseOf(w, id).owner, context(w, quiet));
export { balance, knownFor };
export { candidates, poorFood, openDecrees, agents, phaseOf, voters, officesOf };
