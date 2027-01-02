import { abroad, charterOf, sicilian } from './founding.js';
import {alarm} from './signals.js';
import {encounterFrame,watchStrength,watchResult} from './encounter.js';
// The wider world (settlementRevision 'settlement-v4'): raids,
// neighbours who fear, depend on or resent the town, epidemics, Etna and murrain, livestock and
// transhumance, enslaved labour on the estates, Latin troop contingents and returning veterans,
// difficulty and strict information. Everything changes through the monthly step, journaled
// petitions or settlement commands.
import { clamp, roll } from './kernel.js';
import { bump, working } from './settlement-story.js';
import { resolveLivingDecision, livingDecisionIssue } from './living.js';
import { publishHealth } from './settlement.js';
import { PLACE_COORDINATES } from './settlement-catalog.js';
import { TOWNS, daysPlayed } from './towns.js';
import { publishSociety, reconcileSociety } from './society.js';
import { harbourOf } from './seaways.js';
import { realmDefence, peopleDef } from './realm.js';
import { armiesOf } from './wars.js';
import { settle } from './battle.js';

const YEAR = 360;
const yearOf = w => w.startYearBCE - Math.floor(w.day / YEAR);
const towns = test => Object.keys(TOWNS).filter(id => test(TOWNS[id]));
const ITALY = ['colony', 'harbor', 'wartime-218', 'generated-colony', ...towns(t => t.italy)];
const LATIN = towns(t => t.profile === 'latin-colony');
const COASTAL = ['colony', 'harbor', 'wartime-218', 'generated-colony', ...towns(t => t.coastal)];
export const HOME = { colony: 'Ostia', harbor: 'Ostia', 'wartime-218': 'Ostia', 'sicily-agyrium': 'Agyrium', ...Object.fromEntries(Object.entries(TOWNS).map(([id, t]) => [id, t.town])) };

// ── Options ───────────────────────────────────────────────────────────────
export const DIFFICULTIES = Object.freeze({
  easy: { label: 'Gentle', troubles: 7, threats: 40, epidemic: 60, treasury: 1000, severity: -1 },
  normal: { label: 'Standard', troubles: 5, threats: 24, epidemic: 40, treasury: 0, severity: 0 },
  hard: { label: 'Harsh', troubles: 3, threats: 14, epidemic: 24, treasury: -400, severity: 1 },
});
export const INFORMATION = Object.freeze(['full', 'strict']);
export const difficultyOf = w => DIFFICULTIES[w.options.difficulty ?? 'normal'];
export const strictInformation = w => w.options.information === 'strict';
/** Throws for difficulty or information options outside settlement-v4. */
export function validateWorldOptions(o, level) {
  for (const [key, ok] of [['difficulty', v => Object.hasOwn(DIFFICULTIES, v)], ['information', v => INFORMATION.includes(v)]]) {
    if (!Object.hasOwn(o, key)) continue;
    if (level < 4) throw new Error(`The ${key} option needs Towns & trades v4`);
    if (!ok(o[key])) throw new Error(`Unknown ${key}`);
  }
}

// ── Petitions ─────────────────────────────────────────────────────────────
const c = (id, label, description, o = {}) => ({ id, label, description, ...o });
export const THREAT_NAMES = { brigands: 'Brigands in the hills', pirates: 'Pirate ships off the coast', foragers: 'Enemy foragers on the roads', raiders: 'War bands on the border' };
/** A threat as the watch calls it. A people's raid may come over the sea. */
export const threatName = t => t.kind === 'raiders' && t.from === 'sea' ? 'Enemy ships off the coast' : THREAT_NAMES[t.kind];
/** The people whose raid this is, or was, in the record of the realm: of those who come that way, the one that set out last. */
export function raidersIn(w, t) {
  const from = t.kind === 'raiders' ? (w.settlement.realm?.peoples ?? []).filter(p => peopleDef(w, p.id).from === t.from) : [];
  return from.length ? from.reduce((a, b) => b.raided > a.raided || b.raided === a.raided && b.stance === 'hostile' && a.stance !== 'hostile' ? b : a) : null;
}
/** The same people as the town's list describes it. */
export const raiderOf = (w, t) => { const p = raidersIn(w, t); return p && peopleDef(w, p.id); };
const FOES = Object.freeze({ pirates: 'pirates', brigands: 'brigands', foragers: 'enemy foragers', raiders: 'hill men' });
/** The men of a threat, as they are named after “the” or a number. */
export const foeOf = (w, t) => raiderOf(w, t)?.name ?? FOES[t.kind];
/** As what a threat is told: whoever comes in ships as pirates are, and an army's men as soldiers. */
export const mannerOf = (w, t) => t.from === 'sea' ? 'pirates' : raiderOf(w, t)?.party ? 'soldiers' : t.kind;
/** What scouts and carters say that they have seen. */
export const sightingOf = (w, t) => t.kind === 'raiders' ? `${{ pirates: 'ships', soldiers: 'a company', raiders: 'a war band' }[mannerOf(w, t)]} of the ${foeOf(w, t)}` : { pirates: 'pirate ships', brigands: 'an armed band', foragers: 'enemy foragers' }[t.kind];
const tributeOf = t => 100 + t.strength * 3;
const threat = w => w.settlement.world.threats[0];
// The later levy and supply arrangements are analogies only for the foundation on the Liris.
export const lirisMuster = (w, kind) => kind === 'contingent' && w.options.scenario === 'fregellae-328';
const LIRIS_CALLS = [
  'Rome asks for men. A settler has left his plough in the furrow and come to ask who will finish his strip.',
  'The call has come from Rome. At the crossing two brothers are arguing over which of them should stay with the flock.',
  'Rome wants men. The potter sets down a row of cups for the men who will walk out together.',
  'A messenger from Rome asks for men. By the gate a father is showing his son how to bind a split spear shaft.',
];
// Whole sentences, so that every language can say them. A governed town pays in coin alone.
const lirisShare = ({ grain, coins }) => grain ? `The town’s share comes to ${grain} measures of grain and ${coins} coins.` : `The town’s share comes to ${coins} coins.`;
const lirisSpent = ({ grain, coins }) => grain ? `The town has spent ${grain} measures of grain and ${coins} coins to send its men.` : `The town has spent ${coins} coins to send its men.`;
function lirisCall(w) {
  const opening = LIRIS_CALLS[Math.floor(w.day / YEAR) % LIRIS_CALLS.length];
  return `${opening} ${lirisShare(contingent(w))}${w.settlement.world.arrears ? ' That is twice the usual amount, because we fell behind.' : ''}`;
}
const LIRIS_ANSWERS = {
  supply: 'The town meets the cost of sending its men.',
  defer: 'The next call will cost twice the usual amount.',
};
export const WORLD_PETITIONS = Object.freeze({
  threat: { title: w => threatName(threat(w)), text: w => { const t = threat(w); return `Scouts report ${sightingOf(w, t)} ${t.from === 'sea' ? 'at sea' : `near ${w.neighbors[t.from].name}`}, perhaps ${t.strength} strong, making for ${targetOf(w, t)}. They may strike within ${t.arrives - w.day} days.`; }, choices: [
    c('muster', 'Muster the militia · 60 grain', 'Citizens stand guard where the band strikes; at the town towers and barracks stand with them.', { cost: { grain: 60, ledger: 'rations' }, effect: w => { threat(w).prepared = 'muster'; } }),
    c('shelter', 'Bring the country inside', 'Families, herds and seed corn crowd into the town until the danger passes. If the enemy comes, a quarter as much is lost. The owners resent the idle fields.', { support: [0, -3, 0],
      issue: w => threat(w).from === 'sea' ? { ok: false, code: 'SEA', message: threat(w).kind === 'pirates' ? 'Pirates come for ships and captives. Muster or pay.' : 'They come for ships and captives. Muster or pay.' } : null, effect: w => { threat(w).prepared = 'shelter'; } }),
    c('allies', 'Send to a friendly town for men', 'A neighbouring town that trusts yours (60 or more) sends a company to stand beside your own: defence +20. You will owe them the same when they ask.', {
      issue: w => friend(w) ? null : { ok: false, code: 'FRIENDS', message: 'No neighbouring town trusts yours enough (60) to send men.' }, effect: w => { const r = friend(w); threat(w).prepared = 'allies'; r.dependence = clamp(r.dependence + 10, 0, 100); } }),
    c('tribute', 'Buy them off', 'Pay to be left alone. Cheap safety now; it marks the town as easy prey.', { tribute: true, effect: w => { const t = threat(w); w.treasury -= tributeOf(t); t.prepared = 'tribute'; } })] },
  pestilence: { title: () => 'Pestilence in the town', text: w => w.settlement.world.epidemic?.source ? `Sickness spreads through town and country, as the annals record (${w.settlement.world.epidemic.source}).` : 'Fever spreads from house to house in the crowded quarters.', choices: [
    c('supplicatio', 'Prayers and a feast for the gods · 100 coins', 'A supplicatio and lectisternium: the priests lead the town in prayer. The sickness eases a little.', { cost: { coins: 100 }, support: [0, 0, 6], effect: w => { const e = w.settlement.world.epidemic; if (e) e.severity = Math.max(1, e.severity - 1); } }),
    c('isolate', 'Close the market and keep apart', 'Fewer gatherings, a shorter outbreak. Traders and labourers lose income.', { support: [-4, 0, 0], effect: w => { const e = w.settlement.world.epidemic; if (e) e.until = Math.max(w.day + 30, e.until - 30); w.cohorts[0].wealth -= Math.floor(w.cohorts[0].wealth / 20); } })] },
  prodigy: { title: () => 'Etna erupts', text: () => 'Fire and ash pour from Etna, darkening the sky over the island (Vergil, Georgics 1.471–473, for the eruption of 44 BCE). Ash lies on the fields; the people ask what it portends.', choices: [
    c('expiate', 'Expiate the prodigy · 120 coins', 'Sacrifices and processions calm the town.', { cost: { coins: 120 }, support: [1, 0, 5] }),
    c('ignore', 'Carry on', 'The priests and the frightened protest.', { support: [-2, 0, -5] })] },
  murrain: { title: () => 'Murrain among the herds', text: () => 'A disease is killing cattle and sheep (Cato, On Agriculture 5, 73, on caring for sick oxen). Herdsmen ask for help to keep the sick apart.', choices: [
    c('isolate', 'Pay herdsmen to isolate the sick · 60 coins', 'The outbreak stops here.', { cost: { coins: 60 } }),
    c('wait', 'Let it run its course', 'More animals will die next month.', { effect: w => { w.settlement.world.murrain = true; } })] },
  contingent: { title: () => 'Rome calls for the colony’s contingent', text: w => lirisMuster(w, 'contingent') ? lirisCall(w) : `As a Latin colony we must raise, pay and feed our own soldiers each year under the formula (Livy 27.10). Rome asks for ${contingent(w).grain} grain and ${contingent(w).coins} coins for this year’s men${w.settlement.world.arrears ? ', doubled for the year we fell behind' : ''}.`, choices: [
    c('supply', 'Supply the contingent', 'Grain and pay go with our men. Rome is satisfied.', { contingent: true, effect: (w, ctx) => {
      const q = contingent(w); w.grain -= q.grain; w.stats.grainLedger.aid += q.grain; w.stats.grainExported += q.grain; w.treasury -= q.coins; w.settlement.world.arrears = 0;
      if (w.settlement.story) { w.settlement.story.people[0].favour = clamp(w.settlement.story.people[0].favour + 5, 0, 100); w.settlement.story.career.points++; }
      bump(w, [-1, 2, 0]);
      const report = lirisMuster(w, 'contingent') ? lirisSpent(q) : w.constitution ? `The paymaster has ${q.coins} coins in his box and signs for them.` : `${q.grain} grain and ${q.coins} coins leave with the colony’s soldiers.`;
      ctx.report?.('politics', 'The contingent marches', report, 'info');
    } }),
    c('defer', 'Plead hardship', 'In 209 BCE twelve colonies refused and were made to pay double in 204 (Livy 27.9; 29.15).', { effect: (w, ctx) => {
      const s = w.settlement.world; s.arrears = Math.min(3, s.arrears + 1);
      if (w.settlement.story) w.settlement.story.people[0].favour = clamp(w.settlement.story.people[0].favour - 8, 0, 100);
      if (s.arrears >= 2) {
        bump(w, [0, -4, 0]);
        if (lirisMuster(w, 'contingent')) ctx.report?.('politics', 'Another call goes unanswered', 'The landowners fear what Rome will ask of them next.', 'significant');
        else ctx.report?.('politics', 'Rome threatens the colony', 'The senate lists the colony among the defaulters. The landed council fears punishment.', 'significant');
      }
    } })] },
  veterans: { title: () => 'Veterans come home', text: () => 'The war is over and the colony’s soldiers return. They want land, or at least a reward.', choices: [
    c('allot', 'Settle them on the land · 200 coins', 'Forty veterans and their families settle as tenants, if there is housing.', { cost: { coins: 200 }, support: [3, -2, 0], issue: w => livingDecisionIssue(w, { kind: 'colonists' }, 'welcome'), effect: (w, ctx) => resolveLivingDecision(w, { kind: 'colonists' }, 'welcome', ctx) }),
    c('reward', 'A cash reward · 150 coins', 'Grateful, the veterans scatter to their old homes.', { cost: { coins: 150 }, support: [2, 0, 0] })] },
  captives: { title: () => 'Captives for sale', text: w => { const e = CAPTIVES.find(x => x.yearBCE === yearOf(w)); return `${e.text} Dealers offer the landowners workers for their estates at low prices.`; }, choices: [
    c('allow', 'Let the owners buy', 'More hands on the estates and richer owners; free labourers lose work.', { support: [-3, 4, 0], effect: w => { const s = w.settlement.world; s.enslaved += Math.max(5, Math.floor(s.enslaved * 15 / 100)); } }),
    c('discourage', 'Discourage the trade', 'The landowners are annoyed; labourers are relieved.', { support: [2, -3, 0] })] },
});
export const WORLD_PETITION_CHOICES = Object.freeze(Object.fromEntries(Object.entries(WORLD_PETITIONS).map(([k, p]) => [k, p.choices.map(x => x.id)])));
/** What Rome asks of a Latin colony this year, by the lists of the new year and not by who has come since. The constitutional mode models only a cash cost by analogy with Polybius 6.21 and 6.39. */
export const contingent = w => { const k = w.settlement.world.arrears ? 2 : 1, heads = w.living?.tally.startPopulation ?? w.population; return { grain: w.constitution ? 0 : Math.ceil(heads / 4) * k, coins: Math.ceil(heads / 3) * k }; };

/** Validation of a world petition choice; null when allowed. */
export function worldDecisionIssue(w, d, choice) {
  const x = WORLD_PETITIONS[d.kind].choices.find(o => o.id === choice), cost = x.cost ?? {};
  const coins = (cost.coins ?? 0) + (x.tribute ? tributeOf(threat(w)) : 0) + (x.contingent ? contingent(w).coins : 0), grain = (cost.grain ?? 0) + (x.contingent ? contingent(w).grain : 0);
  if (coins && (!w.authority.spend || w.treasury < coins)) return { ok: false, code: 'RESOURCES', message: `This needs ${coins} coins and spending authority.` };
  if (grain && w.grain < grain) return { ok: false, code: 'GRAIN', message: `This needs ${grain} grain in the public reserve.` };
  return x.issue?.(w) ?? null;
}
/** Applies a council answer to a world petition. ctx: {report, refresh}. */
export function resolveWorldDecision(w, d, choice, ctx) {
  const x = WORLD_PETITIONS[d.kind].choices.find(o => o.id === choice), cost = x.cost ?? {};
  if (cost.coins) w.treasury -= cost.coins;
  if (cost.grain) { w.grain -= cost.grain; w.stats.grainLedger[cost.ledger] += cost.grain; }
  if (x.support) bump(w, x.support);
  x.effect?.(w, ctx);
}
function addPetition(w, kind, ctx) {
  const p = WORLD_PETITIONS[kind], answers = lirisMuster(w, kind) ? LIRIS_ANSWERS : null;
  ctx.addDecision(kind, p.title(w), p.text(w), p.choices.map(({ id, label, description }) => ({ id, label, description: answers?.[id] ?? description })), 30);
  return w.decisions.some(d => d.kind === kind);
}

// ── Dated events ──────────────────────────────────────────────────────────
// Pestilences in Italy recorded by Livy; mass enslavements after victories; Etna for Sicily.
export const PESTILENCES = Object.freeze([{ yearBCE: 208, source: 'Livy 27.23' }, { yearBCE: 181, source: 'Livy 40.19' }, { yearBCE: 174, source: 'Livy 41.21' }]);
export const CAPTIVES = Object.freeze([
  { yearBCE: 209, text: 'Tarentum has been retaken; thirty thousand slaves are said to have been taken there (Livy 27.16).' },
  { yearBCE: 177, text: 'The war in Sardinia ends; so many captives come to market that “Sardinians for sale” becomes a byword for cheap (Livy 41.28; Festus 428L).' },
  { yearBCE: 167, text: 'On the senate’s order Aemilius Paullus has sacked seventy towns of Epirus in a day and carried off 150,000 people as slaves (Livy 45.34; Plutarch, Aemilius 29).' },
]);
const ETNA = 44;

// ── Livestock ─────────────────────────────────────────────────────────────
// Privately owned pigs, goats and poultry (Varro, On Agriculture 2–3); public mules for haulage.
export const HERDS = { 'sicily-agyrium': [20, 60, 150], ...Object.fromEntries(Object.entries(TOWNS).map(([id, t]) => [id, t.herds])) };
export const LIVESTOCK_CAPS = Object.freeze({ pigs: 150, goats: 150, poultry: 400 });
export const MULE_PRICE = 40;
export const MAX_MULES = 60;

// ── Lifecycle ─────────────────────────────────────────────────────────────
export function initializeWorld(w) {
  const [pigs, goats, poultry] = HERDS[w.options.scenario] ?? [35, 20, 180];
  const enslaved = w.society.groups.find(g => g.legalCondition === 'enslaved')?.count ?? Math.floor(w.population * 8 / 100);
  w.treasury = Math.max(0, w.treasury + difficultyOf(w).treasury);
  w.settlement.world = {
    threats: [], nextThreat: 0, repelled: 0, repute: REPUTE_START,
    relations: w.neighbors.map(n => ({ neighbor: n.id, fear: 20, dependence: 20, resentment: 10, trust: n.trust, seen: 0 })),
    // Year of the last contingent and captive market offered, and veterans waiting for an answer.
    owed: { contingent: -1, captives: -1, veterans: false },
    epidemic: null, murrain: false,
    livestock: { pigs, goats, poultry }, mules: 0, transhumance: false,
    enslaved, arrears: 0, war: w.living.war,
  };
}

/** From the first of June to the first of October, in days counted from 1 March. */
const SUMMER_PASTURE = Object.freeze({ from: 90, to: 210 });
const MAX_THREAT = 80, REPUTE_START = 30, MAX_SALLY = 200;
/**
 * Where a band means to strike: those who come by sea the coast; others an outlying estate (half the time), a village of the
 * town's subject people (one time in five, if it has one) or the town itself. `site` is the estate's id or the people's
 * index.
 */
function aim(w, from) {
  if (from === 'sea') return { target: 'coast', site: 0 };
  const r = roll(w, 'world-threat-aim', w.day, 10), realm = w.settlement.realm;
  const villages = (realm?.peoples ?? []).filter(p => peopleDef(w, p.id).subject && p.stance !== 'hostile').map(p => p.id);
  if (!w.peers && r < 2 && villages.length) return { target: 'village', site: villages[roll(w, 'world-threat-village', w.day, villages.length)] };
  if (r < 7 && w.estates.length) return { target: 'estate', site: roll(w, 'world-threat-estate', w.day, w.estates.length) };
  return { target: 'town', site: 0 };
}
const newThreat = (w, kind, from, strength, arrives) => { const s = w.settlement.world; s.threats.push({ id: s.nextThreat++, kind, from, strength, arrives, prepared: 'none', ...aim(w, from), sally: 0 }); };
/** What a band can see of the town's strength from the hills: towers, barracks, walls and the garrison. */
export const visibleDefence = w => clamp(10 + working(w, ['tower']) * 8 + working(w, ['barracks']) * 6 + working(w, ['wall']) * 6 + Math.floor((w.settlement.realm?.garrison ?? 0) / 5), 0, 90);
/** Men the magistrate can send out against a band: the garrison and a quarter of the town's working hands. */
export const sallyCap = w => Math.min(MAX_SALLY, (w.settlement.realm?.garrison ?? 0) + Math.floor(w.baseLabor / 4));
/** Where a threat will strike, in words. */
export function targetOf(w, t) {
  if (t.target === 'estate') return w.estates[t.site]?.name.replace(/ \(schematic\)$/, '') ?? 'an estate';
  if (t.target === 'village') return `the villages of the ${peopleDef(w, t.site)?.name ?? 'subject people'}`;
  return t.target === 'coast' ? 'the coast' : 'the town';
}
export const coastalRisk=w=>w.geography?.atlasId?.startsWith('survey-')?w.geography.atlasId==='survey-headland':COASTAL.includes(w.options.scenario)||w.routes.some(r=>r.type==='sea');
/** After a raid the coast and the hills are watched, and a band looks for a place that is not awake: a year and a half in peace, nine months where there is a war or a hostile people. */
const AWAKE = 540, AT_WAR = 270;
const watched = (w, days) => { const last = w.constitution?.raid; return !!last && w.day - last.arrives < days; };
function raiseThreat(w, ctx) {
  const s = w.settlement.world, war = w.living.war, year = yearOf(w); if (watched(w, war ? AT_WAR : AWAKE)) return;
  // A band that has heard of the town's soldiers, or seen its towers, looks for easier prey.
  if (roll(w, 'world-deterred', w.day, 100) < Math.floor(s.repute * 3 / 5)) return;
  const kinds = ['brigands', ...(war ? ['foragers'] : []), ...(coastalRisk(w) && (year > 67 || (year <= 42 && year >= 36)) ? ['pirates'] : [])];
  const kind = kinds[roll(w, 'world-threat-kind', w.day, kinds.length)];
  // Raiders come by way of the neighbour that most resents the town.
  const angry = s.relations.reduce((a, b) => (b.resentment > a.resentment ? b : a));
  const from = kind === 'pirates' ? 'sea' : angry.resentment >= 50 ? angry.neighbor : roll(w, 'world-threat-from', w.day, w.neighbors.length);
  const base = { brigands: 20, pirates: 30, foragers: 40 }[kind], strength = Math.min(MAX_THREAT, base + roll(w, 'world-threat-strength', w.day, 31) + (from !== 'sea' && s.relations[from].resentment >= 70 ? 15 : 0));
  newThreat(w, kind, from, strength, w.day + 30 + roll(w, 'world-threat-eta', w.day, 3) * 15);
  if (!addPetition(w, 'threat', ctx)) ctx.report?.('region', THREAT_NAMES[kind], 'Scouts report raiders, but the council is too busy to answer. Towers and barracks will have to do.', 'significant');
}
/** Defence against a threat: towers, barracks, the town circuit and a mustered militia. */
export const defenceOf = (w, t) => 10 + working(w, ['tower']) * 15 + working(w, ['barracks']) * 10 + (t?.prepared === 'muster' ? 25 : t?.prepared === 'allies' ? 20 : 0) + realmDefence(w, t);
/** The neighbour most willing to send men against the present threat: the most trusting town, not the one the raiders come by. */
export const friend = w => w.settlement.world.relations.reduce((best, r) => r.trust >= 60 && r.neighbor !== threat(w).from && (!best || r.trust > best.trust) ? r : best, null);
/** A raid by a people on the town's borders (the realm): a threat from their direction, answered by petition. */
export function raiseRaid(w, kind, from, strength, ctx) {
  if (watched(w, AT_WAR)) return;
  newThreat(w, kind, from, strength, w.day + 30);
  if (!addPetition(w, 'threat', ctx)) ctx.report?.('region', threatName({ kind, from }), 'Scouts report raiders, but the council is too busy to answer.', 'significant');
}
const shift = (s, n) => { s.repute = clamp(s.repute + n, 0, 100); };
/**
 * A band strikes. At the town or on the coast the town's works, garrison and muster stand against it, with any men
 * sent out; at an estate or a village only the men sent out, a mustered militia and any allies do. Men sent out fall: a third of them in a
 * defeat, one for every twelve of the enemy's strength in a victory.
 */
function strike(w,t,ctx){
  const s = w.settlement.world, field = t.target === 'estate' || t.target === 'village', where = t.from === 'sea' ? 'the coast' : w.neighbors[t.from].name;
  const defence = responseStrength(w,t), d = t.prepared === 'tribute' ? 0 : encounterFrame(t.strength, defence, 1).foe;
  const order=w.civic?.watch.formation;
  if(w.civic&&t.prepared!=='tribute')watchResult(w,!d);
  const fallen = !t.sally || order==='withdraw' || t.prepared === 'tribute' ? 0 : Math.min(t.sally, d ? Math.ceil(t.sally / (order==='reserve'?6:3)) : Math.ceil(t.strength / (order==='reserve'?24:12))), lost = fallen ? ` ${fallen} of the ${t.sally} men sent out are killed.` : '';
  if (fallen) w.cohorts[0].count = Math.max(1, w.cohorts[0].count - fallen);
  if (t.prepared === 'tribute') { shift(s, -12); ctx.report?.('region', 'The raiders take their price', `Paid off, the ${t.kind} leave ${where} alone this time. Word gets round that the town pays.`, 'info'); }
  else if (!d) {
    s.repelled++; shift(s, field ? 10 : 8); if (w.settlement.story) w.settlement.story.career.points++;
    const p = raidersIn(w, t); if (p?.stance === 'hostile') p.strength = Math.max(5, p.strength - 10);
    for (const r of s.relations) r.fear = clamp(r.fear + 5, 0, 100);
    if (field) ctx.report?.('region', 'The band is caught in the fields', `The town’s men meet the ${t.kind} at ${targetOf(w, t)} and drive them off.${lost} Neighbours take note.`, 'significant');
    else ctx.report?.('region', 'Raiders driven off', `The ${t.kind} find the town ready and turn away.${lost} Neighbours take note.`, 'significant');
  } else if (field) {
    shift(s, -8);
    if (t.target === 'estate') {
      const forewarned=alarm(w,t), e = w.estates[t.site], taken = Math.min(e.grain, Math.floor(e.grain * d / (forewarned?300:150))); e.grain -= taken; w.stats.losses += taken;
      const c = w.cohorts[e.owner]; c.wealth -= Math.floor(c.wealth * d / 800);
      w.routes[t.from === 'sea' ? 0 : t.from].closedUntil = Math.max(w.routes[t.from === 'sea' ? 0 : t.from].closedUntil, w.day + 15);
      ctx.report?.('region', 'An estate is plundered', `The ${t.kind} fall on ${targetOf(w, t)}: ${taken} grain carried off, the farmstead burned.${forewarned?' The signal gave workers time to hide half the exposed grain.':''}${lost}`, 'urgent');
    } else {
      const p = w.settlement.realm.peoples[t.site]; p.temper = clamp(p.temper - 15, 0, 100); p.strength = Math.max(5, p.strength - Math.ceil(d / 4));
      ctx.report?.('region', 'A village burns', `The ${t.kind} fall on ${targetOf(w, t)}. Their men are killed or carried off, and they ask what the town’s protection is worth.${lost}`, 'urgent');
    }
  } else {
    shift(s, -8);
    // With the country brought inside, a quarter as much can be carried off.
    const spared = t.prepared === 'shelter', k = spared ? 4 : 1;
    if (t.from !== 'sea' && t.kind !== 'foragers') {
      w.cohorts[1].wealth -= Math.floor(w.cohorts[1].wealth * d / (400 * k));
      for (const h of w.herds) h.count -= Math.floor(h.count * d / (400 * k));
      w.routes[t.from].closedUntil = Math.max(w.routes[t.from].closedUntil, w.day + 20 + Math.floor(d / 2));
      bump(w, [0, -Math.ceil(d / 10), 0]);
      ctx.report?.('region', t.kind === 'raiders' ? 'War bands burn the farms' : 'Brigands raid the farms', (spared ? `Empty farmsteads near ${where} are burned. Families and herds were inside the walls and little is taken. The road is unsafe for a while.` : `Farmsteads near ${where} are plundered and animals driven off. The road is unsafe for a while.`) + lost, 'urgent');
    } else if (t.from === 'sea') {
      for (const r of w.routes) if (r.type === 'sea' || r.type === 'river') r.closedUntil = Math.max(r.closedUntil, w.day + 30 + d);
      w.treasury -= Math.min(w.treasury, d * 5);
      bump(w, [-Math.ceil(d / 10), 0, 0]);
      ctx.report?.('region', t.kind === 'pirates' ? 'Pirates strike' : 'Enemy ships strike the coast', `Ships are taken and citizens seized for ransom: ${d * 5} coins. No ship sails for ${30 + d} days.${lost}`, 'urgent');
    } else {
      const taken = Math.min(w.grain, Math.floor(w.grain * d / (300 * k))); w.grain -= taken; w.stats.losses += taken; w.stats.grainLedger.losses += taken;
      w.cohorts[1].wealth -= Math.floor(w.cohorts[1].wealth * d / (300 * k));
      for (const r of w.routes) if (r.type === 'road') r.closedUntil = Math.max(r.closedUntil, w.day + 30);
      ctx.report?.('region', 'Foragers strip the countryside', (spared ? `${taken} grain is lost from the outlying barns; the rest was carried inside. The roads are closed for a month.` : `${taken} grain is lost and the tenants’ stores are emptied. The roads are closed for a month.`) + lost, 'urgent');
    }
  }
  if (t.prepared === 'tribute' && t.from !== 'sea') s.relations[t.from].fear = clamp(s.relations[t.from].fear - 10, 0, 100);
  s.threats = s.threats.filter(x => x.id !== t.id);
}

function relations(w, ctx) {
  const s = w.settlement.world, towers = working(w, ['tower']), barracks = working(w, ['barracks']);
  for (const r of s.relations) {
    const n = w.neighbors[r.neighbor];
    for (const m of n.memories) if (m.day >= r.seen) {
      if (m.action === 'aid') { r.dependence = clamp(r.dependence + 10, 0, 100); r.resentment = clamp(r.resentment - 3, 0, 100); }
      else if (m.action === 'gift') r.resentment = clamp(r.resentment - 6, 0, 100);
      else if (m.action === 'road') r.dependence = clamp(r.dependence + 5, 0, 100);
    }
    r.seen = n.memories.reduce((a, m) => Math.max(a, m.day + 1), r.seen);
    // A slighted neighbour remembers: lost trust becomes resentment, halved when it fears the town.
    if (n.trust <= r.trust - 5) r.resentment = clamp(r.resentment + Math.ceil((r.trust - n.trust) / (r.fear >= 60 ? 2 : 1)), 0, 100);
    const target = clamp(Math.floor(w.population * 30 / Math.max(1, n.population)) + towers * 10 + barracks * 10, 0, 90);
    r.fear += Math.sign(target - r.fear) * Math.min(2, Math.abs(target - r.fear));
    if (w.day % 90 === 0) { r.resentment = Math.max(0, r.resentment - 2); r.dependence = Math.max(0, r.dependence - 1); if (n.trust !== 50) n.trust += n.trust < 50 ? 1 : -1; }
    r.trust = n.trust;
    if (w.day % YEAR === 240 && r.dependence >= 60 && n.wealth >= 100) { n.wealth -= 100; w.treasury += 100; ctx.report?.('region', `A gift from ${n.name}`, `${n.name} relies on the town and sends 100 coins in thanks.`, 'info'); }
    if (r.resentment >= 70 && w.day % 90 === 0) ctx.report?.('region', `${n.name} is hostile`, `Old grievances fester in ${n.name}. Raiders may find shelter there.`, 'significant');
  }
}

function livestock(w, ctx) {
  const s = w.settlement.world, l = s.livestock, woods = w.deposits.timber > 1000, doy = w.day % YEAR;
  const grow = (k, pct) => { l[k] = Math.min(LIVESTOCK_CAPS[k], l[k] + Math.max(1, Math.floor(l[k] * pct / 100))); };
  grow('pigs', woods ? 4 : 1); grow('goats', 3); grow('poultry', 5);
  w.cohorts[1].wealth += Math.floor(l.pigs / 4 + l.goats / 6 + l.poultry / 20);
  const upkeep = Math.min(w.treasury, Math.floor(s.mules / 4)); w.treasury -= upkeep;
  if (s.murrain) {
    s.murrain = false;
    for (const h of w.herds) h.count -= Math.floor(h.count / 10);
    ctx.report?.('agriculture', 'The murrain spreads', 'Another tenth of the cattle and sheep die.', 'significant');
  }
  // Transhumance: the sheep are on the mountain pastures along the drove roads from June to September.
  if (s.transhumance && w.logistics.grazing[1]) {
    const away = doy >= SUMMER_PASTURE.from && doy < SUMMER_PASTURE.to, g = w.logistics.grazing[1], sheep = w.herds[1];
    if (doy === SUMMER_PASTURE.from) ctx.report?.('agriculture', 'The flocks go up to the mountains', 'Shepherds drive the sheep along the drove roads to summer pastures. The home pasture rests.', 'info');
    if (away) {
      g.grass = sheep.pasture = Math.min(100, g.grass + 5);
      if (roll(w, 'world-drove', w.day, 12) === 0) { const lost = Math.floor(sheep.count / 20); sheep.count -= lost; ctx.report?.('agriculture', 'Rustlers on the drove road', `${lost} sheep are lost on the way to the summer pastures.`, 'info'); }
    }
    if (doy === SUMMER_PASTURE.to) { sheep.count += Math.floor(sheep.count * 8 / 100); ctx.report?.('agriculture', 'The flocks come home', 'Fattened on mountain grass, the sheep return with lambs.', 'info'); }
  }
}

/** Under a constitution there is one register, the household groups: this only copies its count. Nobody is made richer by a number, and those who run go somewhere. */
function register(w, ctx) {
  const s = w.settlement.world, group = w.society.groups.find(g => g.legalCondition === 'enslaved' && g.count), hard = group && (group.food < 60 || w.day % YEAR >= 90 && w.day % YEAR < 150);
  if (group && group.count > 6 && roll(w, 'world-runaways', w.day, 100) < (hard ? 6 : 2)) {
    const fled = 1 + roll(w, 'world-runaway-count', w.day, 3), where = harbourOf(w) ? 'A boat is missing too.' : 'Shepherds saw them on the high pastures.'; loseHeads(w, group, fled); ctx.refresh?.();
    ctx.report?.('population', 'Missing at the morning count', `${fled} who worked the estates did not come when they were called. ${where} Their names are written on a board at the gate.`, 'info');
  }
  s.enslaved = group?.count ?? 0;
}
/** Takes people out of a household group and its stratum together. */
function loseHeads(w, g, n) { const q = Math.min(n, g.count - 1); if (q <= 0) return 0; reconcileSociety(w); g.count -= q; w.cohorts[g.cohort].count -= q; w.society.aggregate.find(a => a.id === g.cohort).count -= q; return q; }
/** An illness goes from house to house: the crowded and the ill-fed first. It kills, and it leaves the rest weak. */
function sicken(w, severity, ctx) {
  const crowd = Math.max(0, Math.floor((w.population - w.housing) * 100 / Math.max(1, w.housing))); let dead = 0;
  for (const g of w.society.groups) if (g.count > 1) { const risk = severity * (g.cohort === 3 ? 3 : 6) + Math.floor((100 - g.food) / 5) + Math.min(20, crowd); dead += loseHeads(w, g, Math.floor((g.count * risk + roll(w, 'sickness', `${w.day}-${g.id}`, 1000)) / 1000)); g.health = clamp(g.health - severity * 4, 0, 100); }
  publishSociety(w); ctx.refresh?.();
  if (dead) ctx.report?.('population', 'Fever and funerals', `${dead} ${dead === 1 ? 'person has' : 'people have'} died this month. Cypress stands at the doors of the houses that lost them.`, 'urgent');
}
function enslavement(w, ctx) {
  if (w.constitution) { register(w, ctx); return; }
  const s = w.settlement.world, ratio = Math.floor(s.enslaved * 100 / Math.max(1, w.population));
  w.cohorts[3].wealth += s.enslaved;
  if (ratio > 12) { bump(w, [-1, 0, 0]); if (w.day % YEAR === 0) ctx.report?.('population', 'Free labourers undercut', 'Owners work their estates with enslaved hands; free day labourers find less work and lower wages.', 'info'); }
  const kinder = w.settlement.story?.arcs.find(a => a.id === 'henna')?.picks.includes('rations');
  if (s.enslaved >= 10 && roll(w, 'world-runaways', w.day, 200) < ratio * (kinder ? 1 : 2)) {
    const fled = Math.max(1, Math.floor(s.enslaved / 20)); s.enslaved -= fled; bump(w, [0, -2, 0]);
    ctx.report?.('population', 'Runaways from the estates', `${fled} enslaved workers escape into the hills. Owners demand that the roads be watched.`, 'info');
  }
}

/** Daily step: a threat strikes on the day it arrives, not at the next month's reckoning. ctx: {report}. */
export function dailyWorld(w, ctx) { for (const t of [...w.settlement.world.threats]) if (w.day >= t.arrives) (w.peers ? settle : strike)(w, t, ctx); }

/** Monthly step. ctx: {report, refresh, addDecision}. */
export function monthlyWorld(w, ctx) {
  const s = w.settlement.world, odds = difficultyOf(w), year = yearOf(w), doy = w.day % YEAR, italy = ITALY.includes(w.options.scenario) && !abroad(w);
  // Repute settles towards what can be seen of the town's strength, a step a month.
  shift(s, Math.sign(visibleDefence(w) - s.repute));
  if (!s.threats.length && daysPlayed(w) >= 60 && roll(w, 'world-threat', w.day, odds.threats) === 0) raiseThreat(w, ctx);
  relations(w, ctx);
  // Epidemics: the recorded years in Italy, or crowding and poor health anywhere.
  const dated = italy && doy === 120 ? PESTILENCES.find(p => p.yearBCE === year) : null;
  if (!s.epidemic && (dated || ((w.health < 60 || w.population > w.housing) && roll(w, 'world-epidemic', w.day, odds.epidemic) === 0))) {
    const care = working(w, ['clinic', 'baths', 'cistern']) ? 1 : 0;
    s.epidemic = { until: w.day + 90, severity: Math.max(1, 3 + odds.severity - care), source: dated?.source ?? null };
    if (!addPetition(w, 'pestilence', ctx)) ctx.report?.('population', 'Pestilence in the town', 'Sickness spreads through the crowded quarters.', 'urgent');
  }
  if (s.epidemic) { if (w.constitution) sicken(w, s.epidemic.severity, ctx); else publishHealth(w, -s.epidemic.severity); if (w.day >= s.epidemic.until) { s.epidemic = null; ctx.report?.('population', 'The pestilence passes', 'The sick recover and the markets fill again.', 'info'); } }
  if (w.options.scenario === 'sicily-agyrium' && ((year === ETNA && doy === 60) || roll(w, 'world-etna', w.day, 600) === 0) && !w.decisions.some(d => d.kind === 'prodigy')) {
    w.cohorts[1].wealth -= Math.floor(w.cohorts[1].wealth * 15 / 100); publishHealth(w, -3);
    if (!addPetition(w, 'prodigy', ctx)) ctx.report?.('environment', 'Etna erupts', 'Ash falls on the fields.', 'urgent');
  }
  if (w.day >= YEAR && w.herds.some(h => h.count >= 20) && roll(w, 'world-murrain', w.day, 48) === 0 && !w.decisions.some(d => d.kind === 'murrain')) {
    for (const h of w.herds) h.count -= Math.floor(h.count * 15 / 100);
    for (const k of ['pigs', 'goats']) s.livestock[k] -= Math.floor(s.livestock[k] / 10);
    if (!addPetition(w, 'murrain', ctx)) ctx.report?.('agriculture', 'Murrain among the herds', 'Cattle and sheep sicken and die.', 'significant');
  }
  livestock(w, ctx);
  enslavement(w, ctx);
  // Rome's calls and returning veterans wait for room at the council rather than lapse.
  const index = Math.floor(w.day / YEAR), o = s.owed;
  if (italy && doy >= 150 && o.captives < index && CAPTIVES.some(e => e.yearBCE === year)) {
    // Under a constitution this is no question for you: it is what other men do.
    if (w.constitution) { ctx.report?.('economy', 'Dealers on the road', `${CAPTIVES.find(e => e.yearBCE === year).text} The dealers come through with a column of people roped in pairs. Some of the landowners go out to meet it.`, 'info'); o.captives = index; }
    else if (addPetition(w, 'captives', ctx)) o.captives = index;
  }
  if ((LATIN.includes(w.options.scenario) || w.constitution && charterOf(w.options)?.profile === 'latin-colony') && doy >= 60 && o.contingent < index && addPetition(w, 'contingent', ctx)) o.contingent = index;
  if (s.war && !w.living.war && !sicilian(w)) o.veterans = true;
  if (o.veterans && addPetition(w, 'veterans', ctx)) o.veterans = false;
  s.war = w.living.war;
}
/** An unanswered contingent counts as pleading hardship; an unanswered threat strikes unprepared. */
export function expireWorldDecision(w, d, ctx) { if (d.kind === 'contingent') WORLD_PETITIONS.contingent.choices[1].effect(w, ctx); }

// ── Commands ──────────────────────────────────────────────────────────────
export const worldSyntax = c => Object.keys(c).length === 2 && ((c.type === 'settlement.transhumance' && typeof c.enabled === 'boolean') || (c.type === 'settlement.mules' && Number.isSafeInteger(c.count) && c.count >= 1 && c.count <= 20) || (c.type === 'settlement.sally' && Number.isSafeInteger(c.men) && c.men >= 0 && c.men <= MAX_SALLY));
export function worldIssue(w, c) {
  if (c.type === 'settlement.transhumance') return w.authority.trade || w.authority.construct ? null : { ok: false, code: 'AUTHORITY', message: 'Your office cannot regulate the drove roads.' };
  if (c.type === 'settlement.sally') {
    const t = threat(w);
    if (!t) return { ok: false, code: 'THREAT', message: 'No band is on its way.' };
    if (!w.authority.levy) return { ok: false, code: 'AUTHORITY', message: 'Your office cannot call the citizens to arms.' };
    if (t.prepared === 'tribute') return { ok: false, code: 'TRIBUTE', message: 'The band has been paid to stay away.' };
    return c.men > sallyCap(w) ? { ok: false, code: 'MEN', message: `The garrison and a quarter of the working hands come to ${sallyCap(w)} men.` } : null;
  }
  if (!w.authority.spend) return { ok: false, code: 'AUTHORITY', message: 'Your office cannot buy public animals.' };
  if (w.settlement.world.mules + c.count > MAX_MULES) return { ok: false, code: 'LIMIT', message: `The town can keep at most ${MAX_MULES} mules.` };
  return w.treasury < c.count * MULE_PRICE ? { ok: false, code: 'FUNDS', message: `${c.count} mules cost ${c.count * MULE_PRICE} coins.` } : null;
}
export function executeWorldCommand(w, c, ctx) {
  const s = w.settlement.world;
  if (c.type === 'settlement.transhumance') { s.transhumance = c.enabled; return; }
  if (c.type === 'settlement.sally') {
    const t = threat(w); t.sally = c.men;
    ctx.report?.('region', c.men ? 'The citizens take up arms' : 'The men stand down', c.men ? `${c.men} men march out to meet the ${t.kind} at ${targetOf(w, t)}. They are away from their work until the band is met.` : 'The men sent out against the band come home.');
    return;
  }
  s.mules += c.count; w.treasury -= c.count * MULE_PRICE;
  ctx.report?.('economy', 'Mules bought', `${c.count} mules join the public string. Without a farm track, each carries ten more units a month from the estates.`);
}
/** Units public mules can bring from an estate without a cart track in a month. */
export const muleLoad = w => 40 + (w.settlement.world?.mules ?? 0) * 10;

// ── The strategic map ─────────────────────────────────────────────────────
// Armies and fleets by the day, as the sources place them. Strict information shows last year's reports.
const THREAT_OFFSET = { sea: [-0.25, -0.15] };
/** Markers for the region and world maps: armies and fleets in the field, and threats to the town. */
export function strategicMarkers(w) {
  if (!w?.settlement?.world) return [];
  const strict = strictInformation(w), year = yearOf(w) + (strict ? 1 : 0), out = [];
  for (const a of armiesOf(year, w.day % YEAR)) out.push(strict ? { ...a, label: `${a.label} (last reported)` } : a);
  const home = PLACE_COORDINATES[HOME[w.options.scenario]];
  for (const t of w.settlement.world.threats) {
    const at = t.from === 'sea' ? home && [home[0] + THREAT_OFFSET.sea[0], home[1] + THREAT_OFFSET.sea[1]] : PLACE_COORDINATES[w.neighbors[t.from].name] ?? home;
    if (at) out.push({ label: threatName(t), kind: 'threat', lon: at[0], lat: at[1] });
  }
  return out;
}

export function validateWorldState(w, requireState, int) {
  const s = w.settlement.world, keys = o => Object.keys(o ?? {}).sort().join();
  requireState(keys(s) === 'arrears,enslaved,epidemic,livestock,mules,murrain,nextThreat,owed,relations,repelled,repute,threats,transhumance,war' && int(s.repute, 0, 100), 'world record');
  requireState(keys(s.owed) === 'captives,contingent,veterans' && int(s.owed.captives + 1, 0, w.day / YEAR + 1) && int(s.owed.contingent + 1, 0, w.day / YEAR + 1) && typeof s.owed.veterans === 'boolean', 'world obligations');
  requireState(Array.isArray(s.threats) && s.threats.length <= 1 && int(s.nextThreat) && int(s.repelled) && s.threats.every(t => keys(t) === 'arrives,from,id,kind,prepared,sally,site,strength,target' && Object.hasOwn(THREAT_NAMES, t.kind) && int(t.sally, 0, MAX_SALLY) && (t.target === 'estate' ? int(t.site, 0, w.estates.length - 1) : t.target === 'village' ? int(t.site, 0, (w.settlement.realm?.peoples.length ?? 0) - 1) : ['town', 'coast'].includes(t.target) && t.site === 0) && (t.target === 'coast') === (t.from === 'sea') && int(t.id, 0, s.nextThreat - 1) && (t.from === 'sea' ? ['pirates', 'raiders'].includes(t.kind) : t.kind !== 'pirates' && int(t.from, 0, w.neighbors.length - 1)) && int(t.strength, 1, MAX_THREAT) && int(t.arrives, 0, w.day + 60) && ['none', 'muster', 'tribute', 'shelter', 'allies'].includes(t.prepared)), 'world threats');
  requireState(Array.isArray(s.relations) && s.relations.length === w.neighbors.length && s.relations.every((r, i) => keys(r) === 'dependence,fear,neighbor,resentment,seen,trust' && r.neighbor === i && ['fear', 'dependence', 'resentment'].every(k => int(r[k], 0, 100)) && int(r.seen, 0, w.day + 1) && int(r.trust, 0, 100)), 'world relations');
  requireState(s.epidemic === null || (keys(s.epidemic) === 'severity,source,until' && int(s.epidemic.severity, 1, 9) && int(s.epidemic.until, 0, w.day + 90) && (s.epidemic.source === null || PESTILENCES.some(p => p.source === s.epidemic.source))), 'world epidemic');
  requireState(keys(s.livestock) === 'goats,pigs,poultry' && Object.entries(s.livestock).every(([k, v]) => int(v, 0, LIVESTOCK_CAPS[k])) && int(s.mules, 0, MAX_MULES) && typeof s.transhumance === 'boolean' && typeof s.murrain === 'boolean', 'world livestock');
  requireState(int(s.enslaved) && int(s.arrears, 0, 3) && (s.war === null || typeof s.war === 'string'), 'world labour and obligations');
  requireState(!w.decisions.some(d => d.kind === 'threat') || s.threats.length === 1, 'threat petition without a threat');
}
export function responseStrength(w,t){
 const field=t.target==='estate'||t.target==='village';
 const base=t.sally+(field?(t.prepared==='muster'?25:t.prepared==='allies'?20:0):defenceOf(w,t));
 return Math.max(0,watchStrength(w,base+(base>0&&alarm(w,t)?12:0)));
}
