// An hour on the wall. Raiders come on in waves against two ladders and a gate; the magistrate runs along the wall-walk between the
// three, and where he stands the men stand. Decided here step by step from a seed; the scene only shows it.
export const STEP = 1 / 30, LANES = Object.freeze([-15, 0, 15]), GATE = 1, DUSK = 120;
const WAVES = [0, 15, 32, 50], REACH = 5.5, PACE = 7.5, TOP = 4;
/** Seconds before each order can be given again. */
export const REST = Object.freeze({ volley: 4.2, stones: 2.4, shove: 6 });
const seeded = seed => () => { seed = (Math.imul(seed ^ (seed >>> 15), 2246822507) + 0x9e3779b9) >>> 0; return ((seed ^ (seed >>> 13)) >>> 0) / 4294967296; };
/** `strength` and `defence` are the campaign's own points. */
export function createSiege({ seed = 1, strength = 45, defence = 40 } = {}) {
  const random = seeded(seed), count = Math.max(26, Math.min(78, Math.round(22 + strength * .85))), firm = Math.max(.75, Math.min(1.35, .7 + defence / 130));
  return { random, firm, time: -3, x: 0, vx: 0, foes: Array.from({ length: count }, (_, i) => ({ id: i, lane: Math.floor(random() * 3), aside: (random() - .5) * 6.5, z: 58 + random() * 13, wave: Math.min(3, Math.floor(i / count * 4)), state: 'wait', at: 0, pace: 2.6 + random() * .8 })),
    lanes: LANES.map(x => ({ x, hold: 100, low: 100, ladder: 0, next: 0, breaches: 0, stun: 0 })), stones: 7, reserve: 2, rest: { volley: 0, stones: 0, shove: 0 }, dead: 0, events: [], over: false, fled: false };
}
export const laneOf = s => { const i = LANES.reduce((b, x, k) => Math.abs(x - s.x) < Math.abs(LANES[b] - s.x) ? k : b, 0); return Math.abs(LANES[i] - s.x) < REACH ? i : null; };
const alive = f => f.state !== 'dead' && f.state !== 'gone';
const kill = (s, f, how) => { f.state = 'dead'; f.at = 0; s.dead++; s.events.push({ kind: 'dead', foe: f.id, how }); };
/** What he can do where he stands now; null when he can. */
export function orderIssue(s, order) {
  if (s.over || s.time < 0) return 'wait';
  if (order === 'reserve') return !s.reserve ? 'none' : laneOf(s) === null ? 'where' : null;
  const lane = laneOf(s); if (lane === null) return 'where'; if (s.rest[order] > 0) return 'rest'; if (order === 'stones' && !s.stones) return 'none';
  return order === 'shove' && lane !== GATE && s.lanes[lane].ladder < .45 ? 'nothing' : null;
}
export function order(s, what) {
  if (orderIssue(s, what)) return false;
  const i = laneOf(s), lane = s.lanes[i], here = s.foes.filter(f => f.lane === i);
  if (what in s.rest) s.rest[what] = REST[what];
  s.events.push({ kind: what, lane: i });
  if (what === 'volley') { for (const f of here) if ((f.state === 'come' || f.state === 'foot') && f.z < 30 && s.random() < (f.state === 'foot' ? .1 : .2) * s.firm) kill(s, f, 'javelin'); }
  else if (what === 'stones') { s.stones--; let n = 0; for (const f of here.filter(f => f.state === 'foot' || f.state === 'climb').sort((a, b) => a.z - b.z)) if (n < 3 && s.random() < .65) { kill(s, f, 'stone'); n++; } }
  else if (what === 'reserve') { s.reserve--; lane.hold = Math.min(100, lane.hold + 45); for (const f of here) if (f.state === 'top') kill(s, f, 'sword'); }
  else if (i === GATE) { lane.hold = Math.min(100, lane.hold + 8); lane.stun = 1.2; }
  else { for (const f of here) if (f.state === 'climb') kill(s, f, 'fall'); lane.ladder = .3; lane.stun = .6; s.events.push({ kind: 'down', lane: i }); }
  return true;
}
/** One step. `way` is -1, 0 or 1 along the wall. */
export function step(s, way = 0) {
  const dt = STEP; s.time += dt; if (s.over) return;
  s.vx += (way * PACE - s.vx) * Math.min(1, dt * 9); s.x = Math.max(LANES[0] - 3, Math.min(LANES[2] + 3, s.x + s.vx * dt));
  for (const k in s.rest) s.rest[k] = Math.max(0, s.rest[k] - dt);
  const own = laneOf(s);
  for (const f of s.foes) {
    f.at += dt;
    if (f.state === 'wait' && s.time >= WAVES[f.wave]) f.state = 'come';
    else if (f.state === 'come') { f.z -= f.pace * dt; if (f.z < 1.7 + (f.id % 4) * .8) { f.state = 'foot'; f.at = 0; } }
    else if (f.state === 'climb' && f.at > 2.4) { f.state = 'top'; f.at = 0; s.events.push({ kind: 'top', lane: f.lane }); }
    else if (f.state === 'flee') { f.z += f.pace * 1.5 * dt; if (f.z > 72) f.state = 'gone'; }
  }
  s.lanes.forEach((lane, i) => {
    const here = s.foes.filter(f => f.lane === i), foot = here.filter(f => f.state === 'foot'), top = here.filter(f => f.state === 'top'), led = own === i;
    lane.stun = Math.max(0, lane.stun - dt); lane.next -= dt;
    if (!lane.stun && foot.length >= (i === GATE ? 4 : 2)) lane.ladder = Math.min(1, lane.ladder + dt / 4 * Math.min(1.4, foot.length / 4));
    else if (foot.length < 2 && !here.some(f => f.state === 'climb')) lane.ladder = Math.max(0, lane.ladder - dt / 6);
    if (lane.ladder >= 1 && lane.next <= 0 && !lane.stun) {
      if (i === GATE) { if (foot.length >= 4) { lane.hold -= 6 / s.firm * (led ? .7 : 1); lane.next = 1.7; s.events.push({ kind: 'ram', lane: i }); } }
      else if (foot.length) { const f = foot[0]; f.state = 'climb'; f.at = 0; lane.next = .95; }
    }
    if (top.length) { lane.hold -= dt * 4.4 * Math.min(TOP, top.length) / s.firm * (led ? .7 : 1); if (s.random() < dt * (.28 + .012 * lane.hold) * s.firm * (led ? 1.7 : 1) * .75) kill(s, top[0], 'sword'); }
    else if (i !== GATE || lane.ladder < 1) lane.hold = Math.min(100, lane.hold + dt * (led ? 2 : 1.2));
    lane.low = Math.min(lane.low, lane.hold);
    if (lane.hold <= 0) { lane.breaches++; lane.hold = 42; lane.ladder = 0; lane.stun = 6; s.events.push({ kind: 'breach', lane: i }); for (const f of top) kill(s, f, 'sword'); }
  });
  const left = s.foes.filter(alive), came = s.foes.filter(f => f.state !== 'wait').length;
  // They give it up when more than half of them lie under the wall.
  if (!s.fled && s.time > WAVES[3] + 6 && s.dead > came * .64 || !s.fled && s.time > DUSK) { s.fled = true; for (const f of left) if (f.state !== 'gone') { f.state = 'flee'; f.at = 0; } s.events.push({ kind: 'flee' }); }
  if (breaches(s) >= 3 || s.fled && s.foes.every(f => !alive(f) || f.z > 46)) { s.over = true; s.events.push({ kind: 'end' }); }
}
export const breaches = s => s.lanes.reduce((n, l) => n + l.breaches, 0);
/** How well the wall was held, 0 to 4: what the campaign enters. */
export function score(s) { const b = breaches(s), low = Math.min(...s.lanes.map(l => l.low)); return b > 1 ? 0 : b ? 1 : low >= 66 ? 4 : low >= 36 ? 3 : 2; }
/** What an officer who knows his trade does: where he should be, and what he orders there. */
const worst = s => s.lanes.map((l, i) => { const here = s.foes.filter(f => f.lane === i); return { i, need: 110 - l.hold + 40 * l.ladder + 5 * here.filter(f => ['foot', 'climb', 'top'].includes(f.state)).length + 2 * here.filter(f => f.state === 'come' && f.z < 25).length }; }).reduce((a, b) => b.need > a.need ? b : a).i;
export function officer(s, orders = true) {
  const aim = LANES[worst(s)], here = laneOf(s);
  if (orders && here !== null) { const l = s.lanes[here]; if (l.hold < 28) order(s, 'reserve'); if (l.ladder > .8) order(s, 'shove'); if (s.foes.filter(f => f.lane === here && f.state === 'foot').length >= 3) order(s, 'stones'); order(s, 'volley'); }
  return Math.abs(aim - s.x) < 1 ? 0 : Math.sign(aim - s.x);
}
/** The wall left to the watch's own officers: they know the trade, but nobody runs for them. */
export function unseen(options) { const s = createSiege(options); for (let n = 0; !s.over; n++) step(s, officer(s, n % 540 === 0)); return score(s); }
