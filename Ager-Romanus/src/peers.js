// The living neighbours (civicRevision 'civic-v5'). The four towns round about eat, starve, grow, quarrel over water and boundary
// stones, are besieged when an army of the time stands near them, fall and recover. What happens to them reaches this town as closed
// roads, dear grain, families at the gate, envoys, and enemies who have a base next door.
//
// Which army stood where is history (wars.js). Which small town it troubled, and how the quarrels end, are the game's own.
import { clamp, dice } from './kernel.js';
import { PLACE_COORDINATES } from './settlement-catalog.js';
import { armiesOf, miles, named } from './wars.js';
import { raiseRaid, HOME } from './settlement-world.js';
import { bump } from './settlement-story.js';
import { takeIn } from './realm.js';
import { incolae } from './house.js';
import { atTheWall } from './battle.js';
import { validateVisit, visitDay } from './visit.js';

const YEAR = 360, REACH = 70, RUIN = 720;
export const hasPeers = w => w.options?.civicRevision === 'civic-v5';
const yearOf = w => w.startYearBCE - Math.floor(w.day / YEAR);
const int = (v, a, b) => Number.isSafeInteger(v) && v >= a && v <= b;
export const MOODS = Object.freeze({ well: 'at peace', siege: 'besieged', taken: 'in enemy hands' });
export const CAUSES = Object.freeze(['a spring that both have always used', 'the boundary stones along the ridge', 'summer pasture in the hills', 'the toll at the bridge']);

export function beginPeers(w) {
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
  'peer-siege': { title: m => `${m.a} is under siege`, text: m => `A boy got out through a drain by night. Outside is ${m.foe}; the gates are shut and the fields are burning. They hold out, and beg for anything.`, choices: [
    ch('men', 'Send 40 men by the hill paths', 'Trust +20 if the town is saved. They will be gone until it ends.', { men: 40, effect: (w, m, ctx) => { w.settlement.realm.lent = { men: 40, until: w.peers.towns[m.i].until }; w.peers.towns[m.i].men += 40; warm(w, m.i, 14); ctx.refresh(); } }),
    ch('grain', 'Run 200 grain in by night', 'Bread holds a wall as well as men do: trust +10.', { grain: 200, effect: (w, m) => { w.peers.towns[m.i].men += 18; warm(w, m.i, 10); } }),
    ch('refuse', 'Look to our own walls', 'Trust −15, whichever way it ends.', { effect: (w, m) => warm(w, m.i, -15) })] },
  'peer-quarrel': { title: m => `${m.a} and ${m.b} fall out`, text: m => `Spokesmen of ${m.a} and ${m.b} stand at opposite ends of your forum. They cannot agree about ${m.cause}, and both say they will take your word for it.`, choices: [
    ch('first', 'Find for the first', 'The town named first: trust +12. The other: −12.', { effect: (w, m) => { warm(w, m.i, 12); warm(w, m.j, -12); w.peers.quarrel = null; } }),
    ch('second', 'Find for the second', 'The town named second: trust +12. The other: −12.', { effect: (w, m) => { warm(w, m.j, 12); warm(w, m.i, -12); w.peers.quarrel = null; } }),
    ch('walk', 'Walk the ground and divide it · 60 coins', 'Judges, surveyors and new stones, as at Genua in 117 BCE: trust +4 with both.', { coins: 60, effect: (w, m) => { warm(w, m.i, 4); warm(w, m.j, 4); w.peers.quarrel = null; w.factions[1].support = clamp(w.factions[1].support + 2, 0, 100); } }),
    ch('out', 'Stay out of it', 'They may well come to blows, and the road runs between them.', {})] },
  'peer-ransom': { title: m => `${m.a} asks to be bought free`, text: m => `${m.a} is in the hands of ${m.foe}, who will sell it back to its own people. They have collected half the price among themselves.`, choices: [
    ch('pay', 'Pay the other half · 260 coins', 'The garrison marches out. Trust +30.', { coins: 260, effect: (w, m, ctx) => { free(w, m.i); warm(w, m.i, 30); ctx.report('region', `${m.a} is free`, 'The enemy’s garrison counted the silver twice and went. The gates stand open, and there is smoke from the kitchens.', 'significant'); } }),
    ch('refuse', 'Pay nothing to the enemy', 'The landed council approves +2. The enemy stays next door.', { effect: w => bump(w, [0, 2, 0]) })] }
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
function besiege(w, i, army, ctx) {
  const p = w.peers.towns[i], n = w.neighbors[i], days = 60 + dice(w, 'peer-siege-days', w.day + i, 80);
  Object.assign(p, { mood: 'siege', until: w.day + days, foe: named(army.label) }); shut(w, i, days);
  if (!put(w, 'peer-siege', { i, a: n.name, foe: named(army.label) }, ctx)) ctx.report('region', `${n.name} is under siege`, `It is ${named(army.label)}. Nothing goes in or out.`, 'urgent');
}
function endSiege(w, i, ctx) {
  const p = w.peers.towns[i], n = w.neighbors[i], odds = clamp(22 + Math.floor(p.men / 3) + breadOf(n) * 3, 15, 88);
  if (dice(w, 'peer-siege-end', w.day + i, 100) < odds) {
    free(w, i); p.men = Math.max(10, p.men - 20); shrink(n, 6);
    ctx.report('region', `${n.name} has held out`, 'The enemy broke camp in the night. The people are out in the ditches gathering firewood from the siege works.', 'significant');
  } else {
    Object.assign(p, { mood: 'taken', until: w.day + RUIN }); p.men = 0; shrink(n, 35); n.wealth = Math.floor(n.wealth / 2); eat(w, n, Math.floor(n.grain * 2 / 3)); shut(w, i, RUIN);
    ctx.report('region', `${n.name} has fallen`, `The gate was opened from inside to ${p.foe}. Smoke has stood over it since yesterday, and the dealers in captives have followed the army in.`, 'urgent');
    for (const r of w.settlement.world.relations) r.fear = clamp(r.fear + 6, 0, 100);
    flee(w, i, 25 + dice(w, 'peer-flee', w.day + i, 40), true, ctx);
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
    } else if (heat > 75) { s.quarrel = null; ctx.report('region', `${a.name} and ${b.name} make it up`, 'Older men than those who began it have settled it over a pig and a jar of wine.'); }
    return;
  }
  if (w.day < s.nextQuarrel) return;
  s.nextQuarrel = w.day + 240 + dice(w, 'peer-quarrel', w.day, 360);
  const calm = s.towns.flatMap((p, i) => p.mood === 'well' && w.neighbors[i].name !== 'Roma' ? [i] : []); if (calm.length < 2) return;
  const i = calm.splice(dice(w, 'peer-pair', w.day, calm.length), 1)[0], j = calm[dice(w, 'peer-pair', w.day + 1, calm.length)], cause = dice(w, 'peer-cause', w.day, CAUSES.length);
  s.quarrel = { a: i, b: j, cause, since: w.day };
  if (!put(w, 'peer-quarrel', { i, j, a: w.neighbors[i].name, b: w.neighbors[j].name, cause: CAUSES[cause] }, ctx)) ctx.report('region', `${w.neighbors[i].name} and ${w.neighbors[j].name} fall out`, `They cannot agree about ${CAUSES[cause]}.`);
}
function townMonth(w, i, ctx) {
  const n = w.neighbors[i], p = w.peers.towns[i], year = Math.floor(w.day / YEAR), rome = n.name === 'Roma';
  // Seed corn, dues to Rome and what the dealers carry off, besides what is eaten; and what will not keep.
  if (!p.hunger) eat(w, n, Math.floor(n.population / 3));
  eat(w, n, Math.max(0, n.grain - n.population * 14));
  if (w.day % YEAR === 150 && !rome && dice(w, 'peer-blight', year * 4 + i, 100) < 16) {
    eat(w, n, Math.floor(n.grain * (60 + dice(w, 'peer-blight-share', year * 4 + i, 30)) / 100));
    ctx.report('region', `A bad harvest at ${n.name}`, 'Rust in the wheat, and then rain on the sheaves. Their barns are a third full.', 'significant');
  }
  if (p.mood === 'siege') { eat(w, n, Math.floor(n.population / 2)); if (p.until - w.day < 40) flee(w, i, 15 + dice(w, 'peer-flee', w.day + i, 25), true, ctx); return; }
  if (p.mood === 'taken') {
    const near = armiesNear(w, i);
    if (!near.length) { free(w, i); p.men = 20; for (const r of w.routes) if (r.from === i) r.closedUntil = Math.min(r.closedUntil, w.day + 10); ctx.report('region', `${n.name} is free again`, 'The enemy’s army has moved off and its garrison with it. People are coming back to see what is left.', 'significant'); return; }
    const k = dice(w, 'peer-held', w.day + i, 100);
    if (k < 16 && !w.settlement.world.threats.length) raiseRaid(w, near[0].kind === 'fleet' ? 'pirates' : 'foragers', near[0].kind === 'fleet' ? 'sea' : i, 40 + dice(w, 'peer-raid', w.day + i, 35), ctx);
    else if (k > 82) put(w, 'peer-ransom', { i, a: n.name, foe: p.foe }, ctx);
    return;
  }
  const hungry = n.grain < n.population;
  p.hunger = clamp(p.hunger + (hungry ? 1 : -1), 0, 12);
  if (hungry) {
    shrink(n, 1 + Math.min(2, Math.floor(p.hunger / 3))); p.grown = 0;
    if (p.hunger === 2 && !rome) put(w, 'peer-hunger', { i, a: n.name }, ctx);
    if (p.hunger % 4 === 3 && !rome) flee(w, i, 12 + dice(w, 'peer-flee', w.day + i, 30), false, ctx);
  } else if (n.population < p.base * 3 / 2) {
    n.population += Math.floor(n.population * (3 + dice(w, 'peer-grow', w.day + i, 5)) / 1000) + 1; n.wealth += Math.floor(n.population / 20);
    if (!p.grown && n.population > p.base * 6 / 5) { p.grown = 1; ctx.report('region', `${n.name} is building`, `New houses stand outside the old wall of ${n.name}, and its council has voted a temple in stone. Its people buy more than they did.`, 'info'); }
  }
  p.men = Math.max(0, p.men + Math.sign(Math.floor(n.population / 12) - p.men) * 2);
  // An army within reach may turn aside for a town of this size once a season.
  const near = rome ? [] : armiesNear(w, i);
  if (near.length && w.day > 60 && dice(w, 'peer-siege', w.day + i, 100) < (near[0].miles < 35 ? 14 : 6)) besiege(w, i, near[0], ctx);
}
/** The daily step: the monthly reckoning of each town, the end of a siege, the camp at the gate, and the magistrate on the road. */
export function peersDay(w, ctx) {
  const s = w.peers;
  for (let i = 0; i < 4; i++) if (s.towns[i].mood === 'siege' && w.day >= s.towns[i].until) endSiege(w, i, ctx);
  if (w.day % 30 === 0) { for (let i = 0; i < 4; i++) townMonth(w, i, ctx); quarrelMonth(w, ctx); }
  if (s.refugees && w.day >= s.refugees.until && !w.decisions.some(d => d.kind === 'peer-refugees')) {
    ctx.report('region', 'The camp at the gate is empty', s.refugees.fed ? `The people of ${w.neighbors[s.refugees.from].name} have gone home. They left the ground swept, and a garland on the gate.` : 'They went on in the night, nobody knows where.'); s.refugees = null;
  }
  if (s.matter && !w.decisions.some(d => d.kind === s.matter.kind)) s.matter = null;
  const t = atTheWall(w); if (t && t.arrives - w.day === 3 && !s.visit) ctx.report('region', 'They are before the walls', `About ${t.strength} of them, with ladders. The men are on the wall already and look round for whoever commands.`, 'urgent');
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
  validateVisit(w, must, record);
}
export { open as roadOpen };
