// The living neighbours (civicRevision 'civic-v7'). The four towns round about eat, starve, grow, quarrel over water and boundary
// stones, and are besieged, fall and recover when the historians say so (sieges.js). What happens to them reaches this town as closed
// roads, dear grain, families at the gate, envoys, and enemies who have a base next door.
//
// Armies (wars.js) and sieges are history. Harvests, hunger and quarrels in small towns are a model: no historian troubled to record them.
import { clamp, dice } from './kernel.js';
import { PLACE_COORDINATES } from './settlement-catalog.js';
import { armiesOf, miles, named } from './wars.js';
import { SIEGES, siegeOn } from './sieges.js';
import { raiseRaid, targetOf, HOME } from './settlement-world.js';
import { bump } from './settlement-story.js';
import { takeIn } from './realm.js';
import { incolae } from './house.js';
import { accepted } from './polity/neighbours.js';
import { atTheWall, battlesDay, beginBattles, validateBattles } from './battle.js';
import { validateVisit, visitDay } from './visit.js';

const YEAR = 360, REACH = 70, RUIN = 720;
export const hasPeers = w => w.options?.civicRevision === 'civic-v7';
const yearOf = w => w.startYearBCE - Math.floor(w.day / YEAR);
const int = (v, a, b) => Number.isSafeInteger(v) && v >= a && v <= b;
export const MOODS = Object.freeze({ well: 'at peace', siege: 'besieged', taken: 'in enemy hands' });
export const CAUSES = Object.freeze(['a spring that both have always used', 'the boundary stones along the ridge', 'summer pasture in the hills', 'the toll at the bridge']);

export function beginPeers(w) {
  w.battles = beginBattles();
  w.peers = { towns: w.neighbors.map(n => ({ base: n.population, men: Math.floor(n.population / 12), hunger: 0, mood: 'well', until: 0, foe: null, pact: 0, grown: 0 })), quarrel: null, nextQuarrel: 90 + dice(w, 'peer-quarrel', 0, 180), refugees: null, visit: null, matter: null };
}
/** Both ledgers of friendship, the merchants' and the council's, move together. */
export function warm(w, i, n) {
  const a = w.neighbors[i], b = w.settlement.world.relations[i];
  a.trust = clamp(a.trust + n, 0, 100); if (b) b.trust = clamp(b.trust + n, 0, 100);
}
/** Enemy armies and fleets within reach of a neighbour this year, nearest first. */
export function armiesNear(w, i) {
  const at = PLACE_COORDINATES[w.neighbors[i].name];
  return at ? armiesOf(yearOf(w)).map(a => ({ ...a, miles: miles(at, [a.lon, a.lat]) })).filter(a => a.miles <= REACH).sort((a, b) => a.miles - b.miles) : [];
}
/** Enemy armies within reach of the town itself. */
export function armiesHere(w) {
  const at = PLACE_COORDINATES[HOME[w.options.scenario]];
  return at ? armiesOf(yearOf(w)).map(a => ({ ...a, miles: miles(at, [a.lon, a.lat]) })).filter(a => a.miles <= 2 * REACH).sort((a, b) => a.miles - b.miles) : [];
}
/** Months of bread a neighbour has left. */
export const breadOf = n => Math.floor(n.grain * 3 / Math.max(1, n.population));
export const stateOf = (w, i) => { const p = w.peers.towns[i]; return p.mood !== 'well' ? p.mood : p.hunger ? 'hungry' : p.grown ? 'thriving' : 'well'; };
const open = (w, i) => w.routes.some(r => r.from === i && r.open && r.closedUntil <= w.day);
const shut = (w, i, days) => { for (const r of w.routes) if (r.from === i) r.closedUntil = Math.max(r.closedUntil, w.day + days); };
const eat = (w, n, q) => { q = Math.min(n.grain, q); n.grain -= q; w.stats.regionalConsumed += q; };
const shrink = (n, share) => { n.population = Math.max(60, n.population - Math.floor(n.population * share / 100)); };

// ── Petitions ──
const ch = (id, label, description, o = {}) => ({ id, label, description, ...o });
const give = (w, n, q) => { w.grain -= q; w.stats.grainLedger.aid += q; n.grain += q; };
export const PEER_PETITIONS = Object.freeze({
  'peer-hunger': { title: m => `Hunger at ${m.a}`, text: m => `Three men of ${m.a} have come on foot. The harvest failed them, the old are dying first, and they have brought their silver cups to pawn.`, choices: [
    ch('gift', 'Send 300 grain as a gift', 'Trust +18. Fewer will die, and fewer will come to your gate.', { grain: 300, effect: (w, m) => { warm(w, m.i, 18); w.peers.towns[m.i].hunger = 0; } }),
    ch('sell', 'Sell them 300 grain · +330 coins', 'They pay with the temple silver: trust −4.', { grain: 300, effect: (w, m) => { w.treasury += 330; w.neighbors[m.i].wealth = Math.max(0, w.neighbors[m.i].wealth - 330); w.peers.towns[m.i].hunger = 1; warm(w, m.i, -4); } }),
    ch('refuse', 'Keep the stores closed', 'Trust −12. Some of them will take to the road, and to worse.', { effect: (w, m) => warm(w, m.i, -12) })] },
  'peer-refugees': { title: m => `Families from ${m.a} at the gate`, text: (m, w) => `${w.peers.refugees.heads} people stand before the gate with what they could carry. They ask for bread and a roof until ${m.siege ? 'the enemy has gone' : 'the next harvest'}.`, choices: [
    ch('admit', 'Take them in · 80 grain', 'They are entered as resident foreigners and look for work: trust +10, common households −2.', { grain: 80, effect: (w, m, ctx) => { const r = w.peers.refugees, n = w.neighbors[m.i]; if (incolae(w)) { takeIn(w, r.heads, 8); n.population = Math.max(60, n.population - r.heads); } w.peers.refugees = null; warm(w, m.i, 10); bump(w, [-2, 0, 1]); ctx.refresh(); } }),
    ch('camp', 'Let them camp outside · 60 grain', 'Bread is carried out to them for two months: trust +5.', { grain: 60, effect: (w, m) => { Object.assign(w.peers.refugees, { until: w.day + 60, fed: true }); warm(w, m.i, 5); } }),
    ch('close', 'Shut the gate', 'Trust −10, priests −4: strangers are under Jupiter’s protection.', { effect: (w, m) => { w.peers.refugees = null; warm(w, m.i, -10); bump(w, [0, 1, -4]); } })] },
  'peer-siege': { title: m => `${m.a} is under siege`, text: m => `${m.text} (${m.source}.) They ask the town for help.`, choices: [
    ch('men', 'Send 40 men', 'Trust +20. They stay until it ends. How it ends is on record; what you send decides how many live through it.', { men: 40, effect: (w, m, ctx) => { w.settlement.realm.lent = { men: 40, until: w.peers.towns[m.i].until }; w.peers.towns[m.i].men += 40; warm(w, m.i, 20); ctx.refresh(); } }),
    ch('grain', 'Send 200 grain', 'Trust +10. Fewer will starve.', { grain: 200, effect: (w, m) => { w.peers.towns[m.i].men += 20; warm(w, m.i, 10); } }),
    ch('refuse', 'Look to our own walls', 'Trust −15.', { effect: (w, m) => warm(w, m.i, -15) })] },
  'peer-quarrel': { title: m => `${m.a} and ${m.b} fall out`, text: m => m.asked ? `${m.a} and ${m.b} cannot agree about ${m.cause}, and neither would have chosen you. The senate has written that somebody close by is to hear them, and has named your town.` : `Spokesmen of ${m.a} and ${m.b} stand at opposite ends of your forum. They cannot agree about ${m.cause}, and both say they will take your word for it.`, choices: [
    ch('first', 'Find for the first', 'The town named first: trust +12. The other: −12.', { effect: (w, m) => { warm(w, m.i, 12); warm(w, m.j, -12); w.peers.quarrel = null; } }),
    ch('second', 'Find for the second', 'The town named second: trust +12. The other: −12.', { effect: (w, m) => { warm(w, m.j, 12); warm(w, m.i, -12); w.peers.quarrel = null; } }),
    ch('walk', 'Walk the ground and divide it · 60 coins', 'Judges, surveyors and new stones, as at Genua in 117 BCE: trust +4 with both.', { coins: 60, effect: (w, m) => { warm(w, m.i, 4); warm(w, m.j, 4); w.peers.quarrel = null; w.factions[1].support = clamp(w.factions[1].support + 2, 0, 100); } }),
    ch('out', 'Stay out of it', 'They may well come to blows, and the road runs between them.', {})] }
});
export const PEER_CHOICES = Object.freeze(Object.fromEntries(Object.entries(PEER_PETITIONS).map(([k, p]) => [k, p.choices.map(c => c.id)])));
function put(w, kind, matter, ctx) {
  const p = PEER_PETITIONS[kind];
  if (w.peers.matter && w.decisions.some(d => d.kind === w.peers.matter.kind)) return false;
  ctx.addDecision(kind, p.title(matter, w), p.text(matter, w), p.choices.map(({ id, label, description }) => ({ id, label: label.replace('the first', matter.a).replace('the second', matter.b), description })), 20);
  if (!w.decisions.some(d => d.kind === kind)) return false;
  w.peers.matter = { kind, i: matter.i, j: matter.j ?? null, foe: matter.foe ?? null }; return true;
}
const matterOf = w => { const m = w.peers.matter; return { ...m, a: w.neighbors[m.i].name, b: m.j === null ? null : w.neighbors[m.j].name }; };
export function peerDecisionIssue(w, d, id) {
  const x = PEER_PETITIONS[d.kind].choices.find(c => c.id === id), no = (code, message) => ({ ok: false, code, message });
  if (w.peers?.matter?.kind !== d.kind || d.kind === 'peer-refugees' && !w.peers.refugees) return no('DECISION', 'This petition has lapsed.');
  if (x.coins && (!w.authority.spend || w.treasury < x.coins)) return no('FUNDS', `This needs ${x.coins} coins and spending authority.`);
  if (x.grain && w.grain < x.grain) return no('GRAIN', `This needs ${x.grain} grain.`);
  if (x.men && (w.labor < x.men || w.settlement.realm.lent.men)) return no('LABOR', `${x.men} free hands are needed, and none may be lent already.`);
  return null;
}
export function resolvePeerDecision(w, d, id, ctx) {
  const x = PEER_PETITIONS[d.kind].choices.find(c => c.id === id), m = matterOf(w);
  if (x.coins) w.treasury -= x.coins;
  if (x.grain) give(w, w.neighbors[m.i], x.grain);
  x.effect?.(w, m, ctx); w.peers.matter = null;
}

// ── What befalls them ──
const free = (w, i) => Object.assign(w.peers.towns[i], { mood: 'well', until: 0, foe: null });
function flee(w, i, heads, siege, ctx) {
  if (w.peers.refugees) return;
  w.peers.refugees = { from: i, heads, until: w.day + 25, fed: false };
  if (!put(w, 'peer-refugees', { i, a: w.neighbors[i].name, siege }, ctx)) ctx.report('region', `Families from ${w.neighbors[i].name} pass the gate`, `${heads} people with carts and children sleep outside the walls and ask at every door.`, 'significant');
}
/** A recorded siege or raid begins. */
function befall(w, i, s, ctx) {
  const n = w.neighbors[i]; shut(w, i, s.days);
  if (s.kind === 'raid') { ctx.report('region', `The enemy at ${n.name}`, `${s.text} (${s.source}.)`, 'urgent'); return; }
  Object.assign(w.peers.towns[i], { mood: 'siege', until: w.day + s.days, foe: s.foe });
  if (n.name === 'Roma' || !put(w, 'peer-siege', { i, a: n.name, foe: s.foe, text: s.text, source: s.source }, ctx)) ctx.report('region', `${n.name} is under siege`, `${s.text} (${s.source}.)`, 'urgent');
}
function endSiege(w, i, ctx) {
  const p = w.peers.towns[i], n = w.neighbors[i], s = SIEGES.find(s => s.town === n.name && s.foe === p.foe && s.kind === 'siege'), helped = p.men > n.population / 12 + 15;
  if (s.ends === 'held') {
    free(w, i); p.men = Math.max(10, Math.floor(n.population / 12) - 15); shrink(n, helped ? 3 : 8);
    ctx.report('region', `${n.name} has held out`, `${s.foe[0].toUpperCase()}${s.foe.slice(1)} did not take it (${s.source}).${helped ? ' They do not forget who sent help.' : ''}`, 'significant');
  } else {
    Object.assign(p, { mood: 'taken', until: w.day + s.lost }); p.men = 0; shrink(n, helped ? 20 : 35); n.wealth = Math.floor(n.wealth / 2); eat(w, n, Math.floor(n.grain * 2 / 3)); shut(w, i, Math.min(s.lost, RUIN));
    ctx.report('region', `${n.name} has fallen`, `It is in the hands of ${s.foe} (${s.source}).`, 'urgent');
    for (const r of w.settlement.world.relations) r.fear = clamp(r.fear + 6, 0, 100);
    if (n.name !== 'Roma') flee(w, i, 25 + dice(w, 'peer-flee', w.day + i, 40), true, ctx);
  }
}
function quarrelMonth(w, ctx) {
  const s = w.peers, q = s.quarrel;
  if (q) {
    if (w.decisions.some(d => d.kind === 'peer-quarrel')) return;
    const [a, b] = [w.neighbors[q.a], w.neighbors[q.b]], heat = dice(w, 'peer-blows', w.day, 100);
    if (heat < 45) {
      for (const i of [q.a, q.b]) { const p = s.towns[i]; p.men = Math.max(5, p.men - 8); shrink(w.neighbors[i], 1); eat(w, w.neighbors[i], 200); shut(w, i, 25); }
      ctx.report('region', `Blood between ${a.name} and ${b.name}`, `Over ${CAUSES[q.cause]}. Barns were burned on both sides, and nobody will bring a cart that way this month.`, 'significant');
      s.quarrel = null;
    } else if (heat > 75) { s.quarrel = null; ctx.report('region', `${a.name} and ${b.name} make it up`, w.constitution && !accepted(w, q.a, q.b) ? 'Two men sent by the senate have walked the line with them, and had it cut in bronze.' : 'Older men than those who began it have settled it over a pig and a jar of wine.'); }
    return;
  }
  if (w.day < s.nextQuarrel) return;
  s.nextQuarrel = w.day + 480 + dice(w, 'peer-quarrel', w.day, 840);
  const calm = s.towns.flatMap((p, i) => p.mood === 'well' && w.neighbors[i].name !== 'Roma' ? [i] : []); if (calm.length < 2) return;
  const i = calm.splice(dice(w, 'peer-pair', w.day, calm.length), 1)[0], j = calm[dice(w, 'peer-pair', w.day + 1, calm.length)], cause = dice(w, 'peer-cause', w.day, CAUSES.length);
  s.quarrel = { a: i, b: j, cause, since: w.day };
  // Nobody judges between two towns uninvited: both must want him, or Rome must send him (Minucii, CIL V 7749).
  const trusted = !w.constitution || accepted(w, i, j), asked = !trusted && w.settlement.realm.rome.influence >= 30;
  if (!trusted && !asked) { ctx.report('region', `${w.neighbors[i].name} and ${w.neighbors[j].name} fall out`, `They cannot agree about ${CAUSES[cause]}. ${w.neighbors[w.settlement.world.relations[i].trust < w.settlement.world.relations[j].trust ? i : j].name} will not have you for a judge, and they have written to the senate.`); return; }
  if (!put(w, 'peer-quarrel', { i, j, a: w.neighbors[i].name, b: w.neighbors[j].name, cause: CAUSES[cause], asked }, ctx)) ctx.report('region', `${w.neighbors[i].name} and ${w.neighbors[j].name} fall out`, `They cannot agree about ${CAUSES[cause]}.`);
}
function townMonth(w, i, ctx) {
  const n = w.neighbors[i], p = w.peers.towns[i], year = Math.floor(w.day / YEAR), rome = n.name === 'Roma';
  // Seed corn, dues to Rome and what the dealers carry off, besides what is eaten; and what will not keep.
  if (!p.hunger) eat(w, n, Math.floor(n.population / 5));
  eat(w, n, Math.max(0, n.grain - n.population * 14));
  if (w.day % YEAR === 150 && !rome && dice(w, 'peer-blight', year * 4 + i, 100) < 14) {
    eat(w, n, Math.floor(n.grain * (45 + dice(w, 'peer-blight-share', year * 4 + i, 30)) / 100));
    ctx.report('region', `A bad harvest at ${n.name}`, 'Rust in the wheat, and then rain on the sheaves. Their barns are not half full.', 'significant');
  }
  if (p.mood === 'siege') { eat(w, n, Math.floor(n.population / 2)); if (p.until - w.day < 40) flee(w, i, 15 + dice(w, 'peer-flee', w.day + i, 25), true, ctx); return; }
  if (p.mood === 'taken') {
    if (w.day >= p.until) { free(w, i); p.men = 20; for (const r of w.routes) if (r.from === i) r.closedUntil = Math.min(r.closedUntil, w.day + 10); ctx.report('region', `${n.name} is free again`, 'The enemy’s garrison has gone and people are coming back.', 'significant'); return; }
    if (!w.settlement.world.threats.length && w.day % 90 === 0 && dice(w, 'peer-held', w.day + i, 100) < 16) raiseRaid(w, 'foragers', i, 40 + dice(w, 'peer-raid', w.day + i, 35), ctx);
    return;
  }
  const hungry = n.grain < n.population;
  p.hunger = clamp(p.hunger + (hungry ? 1 : -1), 0, 12);
  if (hungry) {
    shrink(n, 1 + Math.min(2, Math.floor(p.hunger / 3))); if (n.population < p.base) p.grown = 0;
    if (p.hunger === 2 && !rome) put(w, 'peer-hunger', { i, a: n.name }, ctx);
    if (p.hunger % 6 === 3 && !rome) flee(w, i, 12 + dice(w, 'peer-flee', w.day + i, 30), false, ctx);
  } else if (n.population < p.base * 3 / 2) {
    n.population += Math.floor(n.population * (3 + dice(w, 'peer-grow', w.day + i, 5)) / 1000) + 1; n.wealth += Math.floor(n.population / 20);
    if (!p.grown && n.population > p.base * 6 / 5) { p.grown = 1; ctx.report('region', `${n.name} is building`, `New houses stand outside the old wall of ${n.name}, and its council has voted a temple in stone. Its people buy more than they did.`, 'info'); }
  }
  p.men = Math.max(0, p.men + Math.sign(Math.floor(n.population / 12) - p.men) * 2);
}
/** The daily step: the monthly reckoning of each town, the end of a siege, the camp at the gate, and the magistrate on the road. */
export function peersDay(w, ctx) {
  const s = w.peers;
  for (let i = 0; i < 4; i++) { const at = siegeOn(w, w.neighbors[i].name); if (at) befall(w, i, at, ctx); else if (s.towns[i].mood === 'siege' && w.day >= s.towns[i].until) endSiege(w, i, ctx); }
  if (w.day % 30 === 0) { for (let i = 0; i < 4; i++) townMonth(w, i, ctx); quarrelMonth(w, ctx); }
  if (s.refugees && w.day >= s.refugees.until && !w.decisions.some(d => d.kind === 'peer-refugees')) {
    ctx.report('region', 'The camp at the gate is empty', s.refugees.fed ? `The people of ${w.neighbors[s.refugees.from].name} have gone home. They left the ground swept, and a garland on the gate.` : 'They went on in the night, nobody knows where.'); s.refugees = null;
  }
  if (s.matter && !w.decisions.some(d => d.kind === s.matter.kind)) s.matter = null;
  battlesDay(w, ctx);
  const t = atTheWall(w); if (t && !s.visit) ctx.report('region', 'The enemy is in sight', `${t.strength} ${t.kind}, making for ${targetOf(w, t)}. They will strike before tomorrow. Take the command yourself, or leave it to the captains.`, 'urgent');
  visitDay(w, ctx);
}

export function validatePeers(w, must, record) {
  if (!hasPeers(w)) return must(w.peers === undefined, 'peers revision');
  const s = w.peers; record(s, 'towns quarrel nextQuarrel refugees visit matter');
  must(Array.isArray(s.towns) && s.towns.length === w.neighbors.length && int(s.nextQuarrel, 0, 1e9), 'peers');
  for (const p of s.towns) { record(p, 'base men hunger mood until foe pact grown'); must(int(p.base, 1, 1e6) && int(p.men, 0, 1e5) && int(p.hunger, 0, 12) && Object.hasOwn(MOODS, p.mood) && int(p.until, 0, 1e9) && int(p.pact, 0, 1e9) && int(p.grown, 0, 1) && (p.mood === 'well' ? p.foe === null && p.until === 0 : typeof p.foe === 'string' && p.foe.length <= 60), 'peer town'); }
  if (s.quarrel) { record(s.quarrel, 'a b cause since'); must(int(s.quarrel.a, 0, 3) && int(s.quarrel.b, 0, 3) && s.quarrel.a !== s.quarrel.b && int(s.quarrel.cause, 0, CAUSES.length - 1) && int(s.quarrel.since, 0, w.day), 'peer quarrel'); } else must(s.quarrel === null, 'peer quarrel');
  if (s.refugees) { record(s.refugees, 'from heads until fed'); must(int(s.refugees.from, 0, 3) && int(s.refugees.heads, 1, 500) && int(s.refugees.until, 0, 1e9) && typeof s.refugees.fed === 'boolean', 'peer refugees'); } else must(s.refugees === null, 'peer refugees');
  if (s.matter) { record(s.matter, 'kind i j foe'); must(Object.hasOwn(PEER_PETITIONS, s.matter.kind) && int(s.matter.i, 0, 3) && (s.matter.j === null || int(s.matter.j, 0, 3)) && (s.matter.foe === null || typeof s.matter.foe === 'string'), 'peer matter'); } else must(s.matter === null, 'peer matter');
  validateVisit(w, must, record); validateBattles(w, must, record);
}
export { open as roadOpen };
