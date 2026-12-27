import {touchHousing} from './built.js';
// The day the raiders come (civicRevision 'civic-v7'). Who stands against them, on what ground, and what is left afterwards. The fight itself
// is combat.js, man by man; the magistrate may lead it (his orders are entered in the journal and it is fought again from them) or
// leave it to his captains, and it is the same fight either way.
import { countryRaid } from './polity/country.js';
import { alarm } from './signals.js';
import { dice } from './kernel.js';
import { getBuildings } from './content.js';
import { PLACE_COORDINATES } from './settlement-catalog.js';
import { HOME, THREAT_NAMES, targetOf } from './settlement-world.js';
import { defenceParts, peopleDef } from './realm.js';
import { changePublic, consumeCommodity, publicStock } from './logistics.js';
import { bump, working } from './settlement-story.js';
import { ignite } from './fire.js';
import { CELL, GROUPS, ORDERS, createFight, down, field, fought, groundOf, near, resolve } from './combat.js';
import { notYours } from './polity/state.js';
import { chestLoss, mayLead, raidArms, raidOver, raidSpares } from './polity/raids.js';

export const BATTLE_ORDER = 'battle.fight', PURSUE_ORDER = 'battle.pursue', MEND_ORDER = 'battle.mend', RANSOM_ORDER = 'battle.ransom';
/** Days a band laden with plunder camps within reach; days its captives can still be bought back; timber and coins for a new gate. */
export const CAMP_DAYS = 4, RANSOM_DAYS = 60, GATE = Object.freeze({ timber: 12, coins: 20 }), MAX_ORDERS = 80, RANSOM = 25;
/** So many in the hundred must fall before men with ships behind them remember the ships. */
const SHY = 16;
/** How many in the hundred reach the shore in time, called out and not called out. */
const CALLED = 40, RAN = 25;
const hasBattles = w => !!w.peers;
export const beginBattles = () => ({ gates: [], camp: null, captives: null, last: null });
const roles = w => { const b = getBuildings(w); return t => t.building ? b[t.building.type]?.role ?? 'other' : ''; };
const centre = t => [t.x * 100 + 50, t.y * 100 + 50];
export const placeOf = w => w.geography?.placeId;

/** Ladders and rams belong to armies. Bandits and pirates come before first light, two times in three, and make for a gate. */
export const byNight = (w, t) => !!w.constitution && ['brigands', 'pirates'].includes(t?.kind) && dice(w, 'by-night', t.id, 3) > 0;
/** Every body of men that would stand against a band, by name: `[id, men, arms]`; with no band, those who would stand at the town. */
export function menAgainst(w, t) {
  const r = w.settlement.realm, field = t?.target === 'estate', part = Object.fromEntries(defenceParts(w, t)), sworn = 12 * w.peers.towns.filter(n => n.pact > w.day && n.mood === 'well').length, sally = t?.sally ?? 0;
  const muster = [['muster', t?.prepared === 'muster' ? Math.min(60, Math.max(20, Math.floor(w.baseLabor / 5))) : 0, 'militia'], ['friends', t?.prepared === 'allies' ? 30 : 0, 'ally'], ['sally', sally, 'sally']];
  if (w.constitution) { const own = raidArms(w, t); if (own.men) muster.push(['yours', own.men, 'militia']); if (own.fewer) for (const m of muster) if (m[0] === 'muster' && m[1]) m[1] = Math.max(5, m[1] - own.fewer); }
  // Out in the fields stand only those who were sent there. At the town, everybody who is in it: ten men are always on watch, and one labourer in twelve has a spear at home and comes running; in the dark, when nobody has given the alarm, one in thirty.
  const all = (field ? muster : [['garrison', Math.max(0, r.garrison - sally), 'garrison'], ['base', working(w, ['tower', 'barracks']) * 6, 'garrison'], ['army', part.army, 'garrison'], ['warship', part.warship, 'garrison'], ['watch', 10 + Math.floor(w.baseLabor / (byNight(w, t) && !alarm(w, t) ? 30 : 12)), 'militia'], ['tumultus', part.tumultus, 'militia'], ['enrolled', part.enrolled, 'militia'],
    ['auxilia', part.auxilia, 'ally'], ['relief', part.relief, 'ally'], ['allies', part.allies, 'ally'], ['villages', part.villages, 'ally'], ['sworn', sworn, 'ally'], ...muster]).filter(([, n]) => n > 0);
  // Men with ships choose the beach. Under a constitution only part of the town is there before they are gone again: more of it when it was called out or saw a signal.
  const reach = w.constitution && t?.target === 'coast' ? t.prepared === 'muster' || alarm(w, t) ? CALLED : RAN : 100; return reach === 100 ? all : all.map(([id, n, arms]) => [id, id === 'yours' ? n : Math.max(1, Math.floor(n * reach / 100)), arms]);
}
/** The same as the fight takes them: how many of each arm, how well armed and how forewarned. */
export function defenders(w, t) {
  const own = raidArms(w, t), watch = w.civic?.watch, sum = arm => menAgainst(w, t).reduce((n, [, men, as]) => n + (as === arm ? men : 0), 0);
  return { garrison: sum('garrison'), militia: sum('militia'), ally: sum('ally'), sally: sum('sally'), arms: Math.min(10, Math.floor(publicStock(w, 'arms') / 30)) + Math.max(-8, Math.min(8, Math.trunc(((watch?.morale ?? 60) - 60) / 5))) + own.arms, barred: own.barred ?? (alarm(w, t) || t.prepared !== 'none'), walls: Math.min(5, working(w, ['wall'])), reserve: watch?.formation === 'reserve' };
}
/** What lies on the shore for men with ships: whatever stands outside the wall, and the farms nearest to the water. Under a constitution nobody lands to climb a hill and storm a gate. */
function ashore(w, list, ground) {
  const { map } = w, open = list.filter(p => { const t = map.tiles[p.tile]; return !ground.inside[t.y * 2 * ground.W + t.x * 2]; }), wet = map.tiles.filter(p => p.terrain === 'water');
  const near_ = p => wet.reduce((d, q) => Math.min(d, Math.abs(q.x - p.x) + Math.abs(q.y - p.y)), 99), farms = map.tiles.filter(p => Number.isInteger(p.estateId)).map(p => ({ x: p.x * 100 + 50, y: p.y * 100 + 50, tile: p.id, kind: p.building ? 'houses' : p.id % 3 ? 'grain' : 'cattle', worth: 3, d: near_(p) })).sort((a, b) => a.d - b.d || a.tile - b.tile).slice(0, 8);
  return [...open, ...farms.map(({ d: _d, ...p }) => p)].slice(0, 10);
}
/** What they have come for: the houses, barns and market of the town, the quays, or one farm. */
function sitesOf(w, t, role, from, ground) {
  const all = w.map.tiles, sheltered = t.prepared === 'shelter';
  if (t.target === 'estate') return all.filter(p => p.estateId === t.site).map(p => ({ x: p.x * 100 + 50, y: p.y * 100 + 50, tile: p.id, kind: p.building ? 'houses' : p.id % 3 ? 'grain' : 'cattle', worth: sheltered ? 1 : 3 }));
  const kinds = { granary: ['grain', 10], warehouse: ['grain', 6], market: ['coins', 8], macellum: ['coins', 8], emporium: ['coins', 10], housing: ['houses', 3], harbor: ['coins', 6], landing: ['coins', 5], fishery: ['coins', 3], stabulum: ['cattle', 4], pasture: ['cattle', 4] };
  const list = all.filter(p => p.building?.progress === 100 && p.building.condition > 0 && kinds[role(p)]).map(p => { const [kind, worth] = kinds[role(p)], [x, y] = centre(p); return { x, y, tile: p.id, kind, worth: sheltered && kind === 'cattle' ? 1 : worth, d: Math.abs(x - from[0]) + Math.abs(y - from[1]) }; }).sort((a, b) => a.d - b.d || a.tile - b.tile);
  // Men with an hour to spend go for what stands nearest; those who land from ships do not go far from them.
  const most = list.map(({ d, ...p }) => p); if (w.constitution && t.kind === 'pirates') { const shore = ashore(w, most, ground); if (shore.length) return shore; }
  return most.slice(0, t.kind === 'pirates' ? 10 : 24);
}
/** The point at the edge of the fields where they form up: on the side they come from, or the beach. */
function comingFrom(w, t, ground, aim) {
  const { W, H, kind, inside } = ground, map = w.map, target = near(ground, ...aim), dist = field({ ground }, 'town', [Math.floor(target[1] / CELL) * W + Math.floor(target[0] / CELL)]), good = c => dist[c] < 1e9 && kind[c] === 0, built = [];
  // Well clear of every house and wall, so that they have ground to cross and the town has time to see them.
  for (const p of map.tiles) if (p.building && !Number.isInteger(p.estateId) && p.building.type !== 'road' && !p.road || inside[p.y * 2 * W + p.x * 2]) built.push(p.y * 2 * W + p.x * 2); const clear = field({ ground }, 'town', built.length ? built : [0]), close = (c, least) => clear[c] < least ? 1e5 + (least - clear[c]) * 1e3 : 0;
  const best = score => { let at = null, least = Infinity; for (let c = 0; c < W * H; c++) if (good(c)) { const v = score(c % W, Math.floor(c / W), c); if (v < least) { least = v; at = c; } } return at === null ? target : [(at % W) * CELL + 25, Math.floor(at / W) * CELL + 25]; };
  const tx = Math.floor(target[0] / CELL), ty = Math.floor(target[1] / CELL);
  if (t.from === 'sea') { const shore = best((x, y, c) => { const wet = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const p = x + dx >= 0 && y + dy >= 0 && x + dx < W && y + dy < H && map.tiles[((y + dy) >> 1) * map.width + ((x + dx) >> 1)]; return p && p.terrain === 'water'; }); return wet ? (x - tx) ** 2 + (y - ty) ** 2 + close(c, 36) : 1e9; }); return shore; }
  const home = PLACE_COORDINATES[HOME[w.options.scenario]], there = PLACE_COORDINATES[w.neighbors[t.from].name]; let dx = 1, dy = 0;
  if (home && there && (home[0] !== there[0] || home[1] !== there[1])) { dx = Math.round((there[0] - home[0]) * 760); dy = Math.round((home[1] - there[1]) * 1000); } else [dx, dy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][t.from % 4];
  // Out along that bearing until the houses and the wall are well behind: twenty parcels beyond the last of them, or the map's edge.
  const big = Math.max(Math.abs(dx), Math.abs(dy)), walled = (x, y) => { const p = map.tiles[y * map.width + x]; return p && (inside[y * 2 * W + x * 2] || p.building && !Number.isInteger(p.estateId)); }; let last = 0, edge = 0;
  const cx = Math.floor(aim[0] / 100), cy = Math.floor(aim[1] / 100), spot = d => [cx + Math.round(dx * d / big), cy + Math.round(dy * d / big)];
  for (let d = 1; ; d++) { const [x, y] = spot(d); if (x < 1 || y < 1 || x >= map.width - 1 || y >= map.height - 1) break; edge = d; if (walled(x, y) && d - last < 9) last = d; }
  const [x, y] = spot(Math.min(edge, last + 20)); return best((X, Y, c) => (X - x * 2) ** 2 + (Y - y * 2) ** 2 + close(c, 64));
}
const grounds = new WeakMap();
/** The day's ground: rebuilt when a building or a gate has changed. */
function groundFor(w) { const role = roles(w), key = `${w.day}/${w.journal.length}/${w.battles.gates.map(g => g.gate)}`, held = grounds.get(w.map); if (held?.key === key) return held.ground; const ground = groundOf(w.map, placeOf(w), role, w.battles.gates.map(g => g.gate)); grounds.set(w.map, { key, ground }); return ground; }
const forumOf = (w, role) => { const f = w.map.tiles.find(p => role(p) === 'forum'); return f ? centre(f) : [w.map.width * 50, w.map.height * 50]; };

/** Everything that decides the fight this threat would be today. */
export function planOf(w, t) {
  const role = roles(w), ground = groundFor(w), forum = forumOf(w, role), field = t.target === 'estate', farm = field ? w.map.tiles.filter(p => p.estateId === t.site) : [], quay = t.target === 'coast' && w.map.tiles.find(p => ['harbor', 'landing', 'emporium', 'fishery'].includes(role(p)));
  const beach = w.constitution && t.kind === 'pirates' && !quay ? sitesOf(w, t, role, forum, ground)[0] : null, aim = farm.length ? centre(farm[farm.length >> 1]) : quay ? centre(quay) : beach ? [beach.x, beach.y] : forum, from = comingFrom(w, t, ground, aim), town = defenders(w, t), far = p => { const [x, y] = centre(p); return (x - from[0]) ** 2 + (y - from[1]) ** 2; };
  return { ground, foe: { kind: t.kind, count: t.strength, from, field, ladders: !w.constitution, ...(w.constitution && t.kind === 'pirates' ? { shy: SHY } : {}) }, town, sites: sitesOf(w, t, role, from, ground), forum, muster: farm.length ? centre(farm.reduce((a, b) => far(b) < far(a) ? b : a)) : forum, seed: dice(w, 'battle', t.id * 64 + w.day % 64, 2147483647) };
}
/** That fight, ready to be stepped. */
export const fightOf = (w, t) => createFight(planOf(w, t));
/** The attack on a camp that has not yet broken up. */
export function pursuitOf(w, men) {
  const c = w.battles.camp, ground = groundFor(w), role = roles(w), soldiers = Math.min(men, w.settlement.realm.garrison), from = near(ground, c.x, c.y), [fx, fy] = forumOf(w, role), dx = fx - from[0], dy = fy - from[1], len = Math.max(1, Math.floor(Math.sqrt(dx * dx + dy * dy)));
  const start = near(ground, from[0] + Math.floor(dx * Math.min(len - 1, 1100) / len), from[1] + Math.floor(dy * Math.min(len - 1, 1100) / len));
  return createFight({ ground, foe: { kind: c.kind, count: c.men, from }, town: { garrison: soldiers, militia: men - soldiers, ally: 0, sally: 0, arms: Math.min(10, Math.floor(publicStock(w, 'arms') / 30)), barred: false, walls: 0, reserve: false }, sites: [{ x: from[0], y: from[1], tile: 0, kind: 'coins', worth: 1 }], forum: start, seed: dice(w, 'pursuit', c.day + men, 2147483647), camp: true });
}

// ── The orders ──
/** The band that will strike tomorrow at the latest: today the magistrate can still take the command. */
export function atTheWall(w) {
  return hasBattles(w) && (w.constitution ? mayLead(w) : w.authority.levy) ? striking(w) : null;
}
const striking = w => { const t = w.settlement.world.threats[0]; return t && t.arrives > w.day && t.arrives - w.day <= 1 && t.prepared !== 'tribute' ? t : null; };
/** The same band for somebody who stands in the line and commands nobody: he sees the fight, and gives no orders in it. */
export const fromTheLine = w => w.constitution?.raid?.line && !mayLead(w) ? striking(w) : null;
export const pursuers = w => Math.min(120, w.settlement.realm.garrison + Math.floor(w.labor / 3));
const orderly = list => Array.isArray(list) && list.length <= MAX_ORDERS && list.every((o, i) => Array.isArray(o) && (o.length === 3 || o.length === 5) && Number.isSafeInteger(o[0]) && o[0] >= (i ? list[i - 1][0] : 0) && o[0] <= 3600 && GROUPS.includes(o[1]) && Object.hasOwn(ORDERS, o[2]) && (o.length === 5) === (o[2] === 'stand') && o.slice(3).every(v => Number.isSafeInteger(v) && v >= 0 && v < 1e5));
const keys = (c, n) => Object.keys(c).length === n;
export const fight = Object.freeze({
  syntax: c => keys(c, 3) && Number.isSafeInteger(c.threat) && c.threat >= 0 && orderly(c.orders),
  issue: (w, c) => (atTheWall(w) ?? (c.orders.length ? null : fromTheLine(w)))?.id === c.threat ? '' : 'No enemy stands before the town.',
  run: (w, c, ctx) => settle(w, atTheWall(w) ?? fromTheLine(w), ctx, c.orders)
});
export const pursue = Object.freeze({
  syntax: c => keys(c, 3) && Number.isSafeInteger(c.men) && c.men >= 5 && c.men <= 120 && orderly(c.orders),
  issue: (w, c) => !(w.constitution ? mayLead(w) : w.authority.levy) ? notYours(w, 'alarm') ?? 'Your office cannot call the citizens to arms.' : !w.battles?.camp ? 'There is no camp to attack.' : c.men > pursuers(w) ? `No more than ${pursuers(w)} men can go.` : '',
  run(w, c, ctx) {
    const camp = w.battles.camp, s = pursuitOf(w, c.men), r = resolve(s, c.orders), n = camp.captives; bury(w, r, ctx); w.battles.last = record(w, s, r, 'camp', camp.kind);
    if (r.won) {
      w.battles.camp = null; w.battles.captives = null; w.cohorts[0].count += n; w.cohorts[1].wealth += camp.coins; w.settlement.world.repute = Math.min(100, w.settlement.world.repute + 12); if (camp.grain) { w.grain += camp.grain; w.stats.grainLedger.imports += camp.grain; } w.herds[0].count += camp.cattle; bump(w, [n ? 6 : 3, 4, 1]);
      ctx.report('region', 'The camp is taken', `${r.foeDead} of them were killed and the rest ran.${n ? ` ${n} of our people came home.` : ''} ${camp.coins} coins, ${camp.grain} grain and ${camp.cattle} cattle were brought back. We lost ${r.dead}.`, 'significant');
    } else { camp.men = Math.max(1, r.foeLeft); camp.until = w.day + 1; bump(w, [-4, -2, 0]); ctx.report('region', 'The pursuit fails', `The men were beaten back from the camp and ${r.dead} did not return.${n ? ` The ${n} captives are still there.` : ''}`, 'urgent'); }
    ctx.refresh();
  }
});
export const mend = Object.freeze({
  syntax: c => keys(c, 2) && Number.isSafeInteger(c.gate) && c.gate >= 0 && c.gate < 64,
  issue: (w, c) => !w.battles?.gates.some(g => g.gate === c.gate) ? 'That gate is sound.' : !w.authority.construct ? notYours(w, 'works') ?? 'Your office cannot order public works.' : w.timber < GATE.timber || w.treasury < GATE.coins ? `New gates need ${GATE.timber} timber and ${GATE.coins} coins.` : '',
  run(w, c, ctx) { changePublic(w, 'timber', -GATE.timber); consumeCommodity(w, 'timber', GATE.timber); w.treasury -= GATE.coins; w.battles.gates = w.battles.gates.filter(g => g.gate !== c.gate); ctx.report('construction', 'The gate is hung again', 'New leaves of oak, and the old hinges.'); }
});
export const priceOf = w => (w.battles?.captives?.heads ?? 0) * RANSOM;
export const ransom = Object.freeze({
  syntax: c => keys(c, 1), issue: w => !w.battles?.captives ? 'Nobody is held for ransom.' : !w.authority.spend || w.treasury < priceOf(w) ? `They ask ${priceOf(w)} coins.` : '',
  run(w, c, ctx) { const { heads } = w.battles.captives; w.treasury -= priceOf(w); w.battles.captives = null; if (w.battles.camp) w.battles.camp.captives = 0; w.cohorts[0].count += heads; bump(w, [6, 0, 2]); ctx.refresh(); ctx.report('population', 'The captives come home', `${heads === 1 ? 'one person' : `${heads} people`}, bought back at ${RANSOM} coins a head.`, 'significant'); }
});

// ── What is left afterwards ──
const record = (w, s, r, where, kind) => ({ day: w.day, where, kind, won: r.won, foe: r.foeDead, town: r.dead, fallen: s.men.filter(down).slice(0, 60).map(m => [m.x, m.y, m.side === 'foe' ? 1 : 0]), burnt: r.burnt.slice(0, 24) });
/** Those of the town who fell: soldiers off the strength, the rest from the labouring households. */
function bury(w, r, ctx) { const g = w.settlement.realm, soldiers = Math.min(g.garrison, r.garrison); g.garrison -= soldiers; w.cohorts[0].count = Math.max(1, w.cohorts[0].count - Math.max(0, r.dead - soldiers - r.ally)); ctx.refresh?.(); }
export function settle(w, t, ctx, orders = []) {
  const world = w.settlement.world, shut = (i, days) => { for (const x of w.routes) if (i === 'sea' ? x.type === 'sea' || x.type === 'river' : x.from === i) x.closedUntil = Math.max(x.closedUntil, w.day + days); };
  world.threats = world.threats.filter(x => x.id !== t.id);
  if (t.prepared === 'tribute') { world.repute = Math.max(0, world.repute - 12); if (t.from !== 'sea') world.relations[t.from].fear = Math.max(0, world.relations[t.from].fear - 10); ctx.report('region', 'The raiders take their price', `Paid off, the ${t.kind} go by without a blow. Word gets round that the town pays.`); if (w.constitution) raidOver(w, t, { how: 'paid', lost: { coins: 0, chest: 0, grain: 0, cattle: 0, captives: 0, burnt: 0, gates: 0, farm: 0 } }); return; }
  // Before anybody sees the wall, the farms on the way have seen the enemy.
  if (w.constitution && t.kind !== 'pirates') countryRaid(w, t.strength, ctx);
  const s = fought(planOf(w, t), w.civic?.watch.formation === 'withdraw' && !orders.length ? [[0, 'garrison', 'forum'], [0, 'militia', 'forum']] : orders), r = raidSpares(w, t, s.outcome, t.target === 'estate'), q = r.taken, where = t.target === 'estate' ? targetOf(w, t) : t.target === 'coast' ? 'the harbour' : 'the town', field = t.target === 'estate';
  w.battles.last = record(w, s, r, t.target, t.kind); bury(w, r, ctx);
  const watch = w.civic?.watch; if (watch) { watch.last = r.won ? 'held' : 'retreat'; watch.day = w.day; watch.morale = Math.max(0, Math.min(100, watch.morale + (r.won ? 8 : -12))); }
  // What was carried off comes from those who had it.
  const heads = Math.min(q.captives, Math.floor(w.cohorts[0].count / 10)), cattle = Math.min(q.cattle, w.herds[0].count), store = field ? w.estates[t.site] : w, grain = Math.min(store.grain, q.grain * 4), coins = Math.min(w.cohorts[1].wealth, q.coins);
  store.grain -= grain; w.stats.losses += grain; if (!field) w.stats.grainLedger.losses += grain; w.cohorts[1].wealth -= coins; w.herds[0].count -= cattle; w.cohorts[0].count -= heads;
  const chest = chestLoss(w, t, r, field); w.treasury -= chest;
  if(r.burnt.length)touchHousing(w);
  for (const id of r.burnt) { const b = w.map.tiles[id].building; if (!b) continue; b.condition = Math.max(0, b.condition - (field ? 60 : 25)); if (!field) ignite(w, id); }
  for (const gate of r.gates) if (!w.battles.gates.some(g => g.gate === gate)) w.battles.gates.push({ gate, day: w.day });
  if (r.foeLeft >= 5 && (heads || coins + grain + cattle > 0) && t.kind !== 'pirates') { const [x, y] = s.foe.from; w.battles.camp = { kind: t.kind, from: t.from, men: r.foeLeft, coins, grain, cattle, captives: heads, day: w.day, until: w.day + CAMP_DAYS, x, y }; }
  if (heads) w.battles.captives = { heads: heads + (w.battles.captives?.heads ?? 0), kind: t.kind, until: w.day + RANSOM_DAYS };
  const dead = `They left ${r.foeDead} dead of ${t.strength}; we lost ${r.dead || 'nobody'}.`, lost = [coins && `${coins} coins`, chest && `${chest} coins out of the chest`, grain && `${grain} grain`, cattle && `${cattle} cattle`, heads && `${heads === 1 ? 'one person' : `${heads} people`}`].filter(Boolean), gates = r.gates.length ? ` ${r.gates.length > 1 ? 'Gates lie' : 'A gate lies'} broken.` : '', fires = r.burnt.length ? ` ${r.burnt.length} ${r.burnt.length > 1 ? 'places' : 'place'} set alight.` : '';
  if (r.won) {
    world.repelled++; world.repute = Math.min(100, world.repute + 10); if (w.settlement.story) w.settlement.story.career.points++;
    for (const p of w.settlement.realm.peoples) if (p.stance === 'hostile' && t.kind === 'raiders' && peopleDef(w, p.id).from === t.from) p.strength = Math.max(5, p.strength - 5 - r.foeDead);
    for (const x of world.relations) x.fear = Math.min(100, x.fear + 5); bump(w, [2, 2, 1]);
    ctx.report('region', field ? 'The band is caught in the fields' : 'Raiders driven off', `${dead}${gates}${fires}`, 'significant');
  } else {
    world.repute = Math.max(0, world.repute - 8); shut(t.from, t.kind === 'pirates' ? 45 : 25); bump(w, [heads ? -5 : -3, -3, 0]);
    ctx.report('region', field ? 'An estate is plundered' : t.kind === 'pirates' ? 'Pirates strike' : t.kind === 'foragers' ? 'Foragers strip the countryside' : 'Raiders are in the streets', `The ${t.kind} fell on ${where}${byNight(w, t) ? ' before first light' : ''} and carried off ${lost.join(', ') || 'little'}. ${dead}${gates}${fires}${w.battles.camp?.day === w.day ? ` They are camped within sight, and will be gone in ${CAMP_DAYS} days.` : ''}`, 'urgent');
  }
  if (w.constitution) raidOver(w, t, { r, lost: { coins, chest, grain, cattle, captives: heads, burnt: r.burnt.length, gates: r.gates.length, farm: 0 } });
  ctx.refresh();
}
export function battlesDay(w, ctx) {
  const b = w.battles;
  if (b.camp && w.day >= b.camp.until) { ctx.report('region', 'The camp in the hills is empty', b.camp.captives ? 'They have gone, and our people with them. A herdsman brings word of the price.' : 'They have gone home with what they took.'); b.camp = null; }
  if (b.captives && w.day >= b.captives.until) { ctx.report('population', 'Sold over the sea', `Nobody paid for the ${b.captives.heads === 1 ? 'one' : `${b.captives.heads} people`} who had been carried off. ${b.captives.heads === 1 ? 'He has' : 'They have'} been sold.`, 'urgent'); bump(w, [-8, 0, -2]); b.captives = null; }
}
export function validateBattles(w, must, record) {
  if (!w.peers) return must(w.battles === undefined, 'battles revision'); const b = w.battles, int = (v, a, z) => Number.isSafeInteger(v) && v >= a && v <= z; record(b, 'gates camp captives last');
  must(Array.isArray(b.gates) && b.gates.length <= 32 && new Set(b.gates.map(g => g.gate)).size === b.gates.length, 'broken gates'); for (const g of b.gates) { record(g, 'gate day'); must(int(g.gate, 0, 63) && int(g.day, 0, w.day), 'broken gate'); }
  if (b.camp) { record(b.camp, 'kind from men coins grain cattle captives day until x y'); const c = b.camp; must(Object.hasOwn(THREAT_NAMES, c.kind) && (c.from === 'sea' || int(c.from, 0, 3)) && int(c.men, 1, 200) && ['coins', 'grain', 'cattle', 'captives'].every(k => int(c[k], 0, 1e6)) && int(c.day, 0, w.day) && int(c.until, c.day, c.day + 2 * CAMP_DAYS) && int(c.x, 0, 1e5) && int(c.y, 0, 1e5), 'enemy camp'); } else must(b.camp === null, 'enemy camp');
  if (b.captives) { record(b.captives, 'heads kind until'); must(int(b.captives.heads, 1, 1e4) && Object.hasOwn(THREAT_NAMES, b.captives.kind) && int(b.captives.until, 0, w.day + RANSOM_DAYS), 'captives'); } else must(b.captives === null, 'captives');
  if (b.last) { const l = b.last; record(l, 'day where kind won foe town fallen burnt'); must(int(l.day, 0, w.day) && ['town', 'coast', 'estate', 'camp'].includes(l.where) && Object.hasOwn(THREAT_NAMES, l.kind) && typeof l.won === 'boolean' && int(l.foe, 0, 500) && int(l.town, 0, 1000) && Array.isArray(l.fallen) && l.fallen.length <= 60 && l.fallen.every(f => Array.isArray(f) && f.length === 3 && int(f[0], 0, 1e5) && int(f[1], 0, 1e5) && int(f[2], 0, 1)) && Array.isArray(l.burnt) && l.burnt.length <= 24 && l.burnt.every(i => int(i, 0, w.map.tiles.length - 1)), 'last battle'); } else must(b.last === null, 'last battle');
}
