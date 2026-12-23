// A chariot race on a levelled field: seven circuits, or three, round a bank of earth between two sets of turning posts.
// Pure and deterministic: the same seed and the same hands on the reins give the same race. Metres and seconds.
// The scene (stage/race-scene.js) draws what this module decides and never the other way round.
import { keyedRandom } from './kernel.js';

export const STEP = 1 / 60;
/** The bank (spina) runs along x between the posts; teams pass its near side (z > 0) towards +x: anticlockwise. */
export const TRACK = Object.freeze({ half: 72, bank: 4, width: 23, tribunal: { x: 0, z: -34 } });
const { half, bank, width } = TRACK;
const LINE = bank + 7;
/** Length of one circuit along the middle of the usual line. */
export const LAP = 4 * half + 2 * Math.PI * LINE;
const START = -half + 8;

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

/** Horses by the country that bred them (Varro 2.7.1 and 2.7.6 on Rosea and Apulia; Virgil, Aeneid 3.704 on Agrigentum). */
export const TEAMS = Object.freeze({
  rosea: { name: 'Rosean greys', land: 'Reate, in the Sabine hills', text: 'Long wind. They recover while others blow.', cruise: 10.1, top: 14.0, wind: 1.14, grip: 1 },
  apulia: { name: 'Apulian bays', land: 'The plain of Apulia', text: 'The fastest on the straight, the hardest to turn.', cruise: 10.2, top: 15.0, wind: 1.02, grip: .97 },
  agrigentum: { name: 'Agrigentine blacks', land: 'Acragas, in Sicily', text: 'Quick round the posts. They hold the inside line.', cruise: 10.2, top: 14.0, wind: 1.06, grip: 1.12 }
});
export const DRIVERS = Object.freeze([
  { name: 'Scorpus', nerve: .8, craft: .93 }, { name: 'Felix', nerve: .45, craft: .97 }, { name: 'Dama', nerve: .62, craft: .9 },
  { name: 'Eutyches', nerve: .3, craft: .94 }, { name: 'Menander', nerve: .7, craft: .88 }
]);

/** Where a point lies on the course: s along the circuit from the middle of the near side, d out from the bank, and the way the course runs there. */
export function project(x, z) {
  const straight = 2 * half, bend = Math.PI * LINE;
  if (Math.abs(x) <= half) return z >= 0
    ? { s: (x + straight + 2 * bend + half + half) % LAP, d: z - bank, tx: 1, tz: 0, turn: 0 }
    : { s: half + bend + (half - x), d: -z - bank, tx: -1, tz: 0, turn: 0 };
  const right = x > 0, dx = x - (right ? half : -half), r = Math.hypot(dx, z) || 1e-6;
  // Round the far post at the right, back round the near one at the left.
  const a = right ? Math.atan2(dx, z) : Math.atan2(-dx, -z);
  return { s: (right ? half : half + bend + straight) + clamp(a, 0, Math.PI) * LINE, d: r - bank, tx: z / r, tz: -dx / r, turn: 1 };
}
/** The point at distance s on the circuit and d out from the bank. */
export function onCourse(s, d) {
  const bend = Math.PI * LINE, straight = 2 * half, r = bank + d;
  s = ((s % LAP) + LAP) % LAP;
  if (s < half) return { x: s, z: r };
  if (s < half + bend) { const a = (s - half) / LINE; return { x: half + Math.sin(a) * r, z: Math.cos(a) * r }; }
  if (s < half + bend + straight) return { x: half - (s - half - bend), z: -r };
  if (s < half + 2 * bend + straight) { const a = (s - half - bend - straight) / LINE; return { x: -half - Math.sin(a) * r, z: -Math.cos(a) * r }; }
  return { x: s - LAP, z: r };
}
/** Distance along the line to the next bend; negative inside one. */
function toBend(s) {
  const bend = Math.PI * LINE, straight = 2 * half;
  if (s < half) return half - s;
  if (s < half + bend) return -1;
  if (s < half + bend + straight) return half + bend + straight - s;
  if (s < half + 2 * bend + straight) return -1;
  return LAP - s + half;
}

/**
 * A field of four. `player` is the player's place in it, or -1 to watch;
 * `pace` quickens or slows the rivals. The stalls go by lot.
 * Colours: Tertullian (On the Shows 9) says that at first there were two, white and red.
 */
export function createRace({ seed = 240, laps = 7, team = 'rosea', player = 0, pace = 1 } = {}) {
  let state = keyedRandom(seed, 'race', laps) >>> 0;
  const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  const stalls = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [stalls[i], stalls[j]] = [stalls[j], stalls[i]]; }
  const breeds = Object.keys(TEAMS), men = [...DRIVERS];
  const cars = stalls.map((stall, i) => {
    const own = i === player, driver = own ? null : men.splice(Math.floor(random() * men.length), 1)[0];
    const breed = own ? team : breeds[Math.floor(random() * 3)], d = 3.4 + stall * 5;
    return {
      id: i, player: own, driver, breed, ...TEAMS[breed], cruise: TEAMS[breed].cruise * (own ? 1 : pace), top: TEAMS[breed].top * (own ? 1 : pace), wind0: TEAMS[breed].wind, stall, x: START - 6, z: bank + d, heading: 0, v: 0, slip: 0,
      wind: 1, axle: 1, calls: 2, surge: 0, blown: false, lap: 0, s: 0, run: 0, d, dust: 0, scrape: 0, wreck: 0, finish: null, place: stall + 1,
      steer: 0, urge: 0, rein: 0, line: d, mood: random(), hold: 0
    };
  });
  for (const c of cars) { const p = project(c.x, c.z); c.s = p.s; c.run = p.s - LAP; }
  return { seed, laps, time: 0, count: 3, cars, player, events: [], random, over: false, order: cars.map(c => c.id) };
}

const GRIP = 7.6;
/** The pace a bend of this radius allows a team. */
export const bendPace = (radius, grip = 1) => Math.sqrt(GRIP * grip * radius);
/** The ground beside the bank is cut up by every wheel that hugs it. */
const rutted = (race, d) => d < 3.2 ? .035 * Math.min(4, race.cars[race.order[0]].lap) * (1 - d / 3.2) : 0;

/** The hands of a hired driver, or of the player's team when the player only watches. */
function drive(race, c) {
  const { nerve, craft } = c.driver ?? { nerve: .5, craft: .95 }, near = toBend(c.s), left = race.laps * LAP - c.run;
  // Wide before the posts, close at them, and out again as the bank falls away.
  let want = near < 0 ? 2.1 + (1 - craft) * 14 : near < 30 ? 6.4 - (1 - near / 30) * 1.5 : 3.6 + c.stall * .9;
  let ahead = null, gap = 13, beside = 0;
  for (const o of race.cars) {
    if (o === c || o.wreck > 5) continue;
    const lead = o.run - c.run - Math.round((o.run - c.run) / LAP) * LAP;
    if (lead > .5 && lead < gap && Math.abs(o.d - c.d) < 3.1) { ahead = o; gap = lead; }
    // Nobody drives into the wheels of the man beside him.
    if (Math.abs(lead) < 6.5 && o.d < c.d) beside = Math.max(beside, o.d + 2.7);
    // A bold man shuts the door on whoever comes up inside him.
    if (!o.wreck && nerve > .6 && lead < -.5 && lead > -7 && o.d < c.d && near > 24) want = Math.min(want, Math.max(2.4, o.d + .4));
  }
  if (ahead) want = ahead.d > 5.6 || near > 0 && near < 26 && ahead.d > 4 ? ahead.d - 3.4 : ahead.d + 3.6;
  want = Math.max(want, beside);
  c.line += clamp(clamp(want, 1.9, width - 3) - c.line, -4.4 * STEP, 4.4 * STEP);
  const look = 5 + c.v * .55, at = onCourse(c.s + look, c.line);
  c.steer = clamp(wrap(Math.atan2(at.z - c.z, at.x - c.x) - c.heading) * -2.6, -1, 1);
  const r = bank + Math.max(1.6, c.line), pace = bendPace(r + (near < 0 ? .8 : 1.6), c.grip) * craft;
  const braking = near > 0 ? Math.sqrt(pace * pace + 2 * 4.4 * Math.max(0, near - 3)) : pace;
  c.rein = c.v > braking ? 1 : 0;
  // Keep some wind for the last circuit.
  const reserve = left < LAP * .8 ? .04 : .3 + .25 * (1 - nerve);
  c.urge = !c.rein && !c.blown && (c.hold ? c.wind > reserve : c.wind > reserve + .28) && near > 12 ? 1 : 0;
  c.hold = c.urge;
  if (c.calls && !c.surge && near > 45 && left < LAP * 1.2) call(c);
}
/** Call the horses by name: a short surge, a few times in a race. */
export function call(c) {
  if (!c.calls || c.wreck || c.finish !== null) return false;
  c.calls--; c.surge = 2.4;
  return true;
}
function damage(race, c, amount, kind) {
  if (c.wreck || c.finish !== null) return;
  c.axle -= amount; c.scrape = .35;
  if (amount > .03) race.events.push({ kind, car: c.id, power: amount });
  if (c.axle <= 0) {
    c.axle = 0; c.wreck = 1e-6; c.urge = c.rein = c.steer = 0;
    race.events.push({ kind: 'wreck', car: c.id });
  }
}

/**
 * One sixtieth of a second. `hands` is { steer: -1 left .. 1 right, urge, rein, free }, or { auto } to leave it to the hired driver. Unless the player asks for the
 * reins alone (`free`), the horses follow the course as horses that know it do, and the hands move the team across it.
 */
export function step(race, hands = {}) {
  if (race.over) return race;
  if (race.count > 0) {
    race.count -= STEP;
    if (race.count <= 0) race.events.push({ kind: 'start' });
    return race;
  }
  race.time += STEP;
  const { cars } = race;
  for (const c of cars) {
    if (c.scrape > 0) c.scrape -= STEP;
    if (c.surge > 0) c.surge = Math.max(0, c.surge - STEP);
    if (c.wreck) {
      c.wreck += STEP; c.v *= 1 - 2.6 * STEP; c.slip *= 1 - 4 * STEP;
    } else if (c.player && !hands.auto && c.finish === null) {
      const p = project(c.x, c.z), lean = clamp(hands.steer || 0, -1, 1);
      c.urge = hands.urge ? 1 : 0; c.rein = hands.rein ? 1 : 0;
      if (hands.free) c.steer = -lean;
      else {
        // Left is always towards the bank. Without a hand on them the horses keep their distance from it.
        if (Math.abs(lean) > .05) c.line = clamp(p.d + lean * (3.4 + c.v * .16), 1.1, width - 1);
        // Too fast for the posts: they are carried wide.
        if (Math.abs(c.slip) > 1.2) c.line = clamp(Math.max(c.line, p.d + 1.2), 1.1, width - 1);
        const at = onCourse(c.s + 4.5 + c.v * .5, c.line);
        c.steer = clamp(wrap(Math.atan2(at.z - c.z, at.x - c.x) - c.heading) * -2.6, -1, 1);
      }
    } else drive(race, c);
    if (c.finish !== null) { c.urge = 0; c.rein = race.time - c.finish > 3 ? .5 : 0; }
    // Dust behind another team: harder breathing, and nothing to see.
    let thick = 0;
    for (const o of cars) if (o !== c) {
      const dx = o.x - c.x, dz = o.z - c.z, far = Math.hypot(dx, dz);
      if (far > 3 && far < 17 && (dx * Math.cos(c.heading) + dz * Math.sin(c.heading)) / far > .93) thick = Math.max(thick, (1 - far / 17) * Math.min(1, o.v / 9));
    }
    c.dust += (thick - c.dust) * 3 * STEP;
    // Wind: spent by the whip, won back at a hand gallop.
    const drain = c.urge && !c.blown ? (1 / 15 + c.dust * .03) / c.wind0 : -(c.v < 10.6 ? 1 / 24 : 1 / 42) * c.wind0 * (1 - c.dust * .6);
    c.wind = clamp(c.wind - drain * STEP, 0, 1);
    if (c.wind <= 0 && !c.blown) { c.blown = true; race.events.push({ kind: 'blown', car: c.id }); }
    if (c.blown && c.wind > .24) c.blown = false;
    const worn = .9 + .1 * c.axle, goal = c.wreck ? 0 : (c.rein ? 4.6 + 2.2 * (1 - c.rein) : c.blown ? 9 : c.urge ? c.top : c.cruise) * worn + (c.surge ? 1.9 : 0);
    if (!c.wreck) c.v += clamp(goal - c.v, -(c.rein ? 5.2 : 1.7) * STEP, (c.v < 7 ? 3.6 : 1.5) * STEP);
    // The team turns; what the wheels cannot hold, slides.
    const swing = c.wreck ? 0 : -c.steer * Math.min(1.25, 10.5 / Math.max(5, c.v)) * STEP;
    c.heading = wrap(c.heading + swing);
    const cos = Math.cos(swing), sin = Math.sin(swing), v = c.v * cos + c.slip * sin, slip = c.slip * cos - c.v * sin;
    const hold = GRIP * c.grip * (1 - rutted(race, c.d)) * (c.wreck ? .3 : 1) * STEP;
    c.v = v; c.slip = Math.abs(slip) <= hold ? 0 : slip - Math.sign(slip) * hold;
    if (Math.abs(c.slip) > 1) { c.v *= 1 - .16 * STEP * Math.abs(c.slip); if (Math.abs(c.slip) > 4.5) damage(race, c, .05 * STEP * Math.abs(c.slip), 'slide'); }
    const fx = Math.cos(c.heading), fz = Math.sin(c.heading);
    c.x += (fx * c.v - fz * c.slip) * STEP; c.z += (fz * c.v + fx * c.slip) * STEP;
  }
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) touch(race, cars[i], cars[j]);
  for (const c of cars) rail(race, c);
  standings(race);
  return race;
}

const NOSE = 2.5, TAIL = -.7, GIRTH = 2.05;
/** Two teams wheel to wheel: each is two circles, one at the horses and one at the car. */
function touch(race, a, b) {
  if (a.wreck > 5 || b.wreck > 5 || Math.abs(a.x - b.x) > 8 || Math.abs(a.z - b.z) > 8) return;
  for (const p of [NOSE, TAIL]) for (const q of [NOSE, TAIL]) {
    const dx = b.x + Math.cos(b.heading) * q - a.x - Math.cos(a.heading) * p, dz = b.z + Math.sin(b.heading) * q - a.z - Math.sin(a.heading) * p;
    const far = Math.hypot(dx, dz);
    if (far >= GIRTH || far < 1e-6) continue;
    const nx = dx / far, nz = dz / far, push = (GIRTH - far) / 2;
    a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push;
    const speed = c => [Math.cos(c.heading) * c.v - Math.sin(c.heading) * c.slip, Math.sin(c.heading) * c.v + Math.cos(c.heading) * c.slip];
    const [ax, az] = speed(a), [bx, bz] = speed(b), closing = (ax - bx) * nx + (az - bz) * nz;
    if (closing <= 0) continue;
    for (const [c, sign] of [[a, -1], [b, 1]]) {
      const f = nx * Math.cos(c.heading) + nz * Math.sin(c.heading), l = -nx * Math.sin(c.heading) + nz * Math.cos(c.heading);
      c.v = Math.max(0, c.v + sign * closing * .5 * f); c.slip += sign * closing * .5 * l;
      if (c.scrape <= 0) damage(race, c, clamp((closing - .7) * .2 / (race.laps + 1), 0, .4), 'wheel');
    }
  }
}
/** The bank inside and the rope and stakes outside. */
function rail(race, c) {
  const p = project(c.x, c.z), least = .95, most = width - 1.1;
  if (p.d < least || p.d > most) {
    const inside = p.d < least, out = inside ? least - p.d : most - p.d;
    // Outwards from the bank is to the right of the way the course runs.
    const nx = -p.tz, nz = p.tx, fx = Math.cos(c.heading), fz = Math.sin(c.heading);
    c.x += nx * out; c.z += nz * out;
    const across = (fx * c.v - fz * c.slip) * nx + (fz * c.v + fx * c.slip) * nz, into = inside ? -across : across;
    if (into > 0) {
      const f = nx * fx + nz * fz, l = -nx * fz + nz * fx, sign = inside ? 1 : -1;
      c.v = Math.max(0, c.v + sign * into * 1.15 * f); c.slip += sign * into * 1.15 * l;
      c.v *= 1 - Math.min(.2, into * .035);
      damage(race, c, clamp((into - .5) * (p.turn && inside ? .085 : .05), 0, 1), inside ? p.turn ? 'post' : 'bank' : 'rope');
      // The horses shy along the obstacle.
      c.heading = wrap(c.heading + clamp(wrap(Math.atan2(p.tz, p.tx) - c.heading), -.05, .05));
    }
  }
  const at = project(c.x, c.z);
  let moved = at.s - c.s;
  if (moved > LAP / 2) moved -= LAP; else if (moved < -LAP / 2) moved += LAP;
  c.s = at.s; c.d = at.d; c.run += moved;
}
function standings(race) {
  const goal = race.laps * LAP;
  for (const c of race.cars) {
    const lap = clamp(Math.floor(c.run / LAP), 0, race.laps);
    if (lap > c.lap) { c.lap = lap; if (lap < race.laps) race.events.push({ kind: 'lap', car: c.id, lap }); }
    if (c.finish === null && !c.wreck && c.run >= goal) { c.finish = race.time; race.events.push({ kind: 'finish', car: c.id }); }
  }
  const rank = c => c.finish !== null ? 1e7 - c.finish : c.wreck ? c.run - 1e7 : c.run;
  const before = race.order;
  race.order = race.cars.map(c => c.id).sort((a, b) => rank(race.cars[b]) - rank(race.cars[a]) || a - b);
  race.order.forEach((id, i) => { race.cars[id].place = i + 1; });
  const own = race.cars[race.player];
  if (own && !own.wreck && own.finish === null && race.time > 4) {
    const was = before.indexOf(own.id), now = race.order.indexOf(own.id);
    if (now < was) {
      race.events.push({ kind: 'pass', car: own.id, place: now + 1 });
      // The crowd's shout lifts them (Pliny 8.159: racing horses understand encouragement and applause).
      if (own.calls < 3 && !race.cars[before[now]].wreck) own.calls++;
    } else if (now > was) race.events.push({ kind: 'passed', car: own.id, place: now + 1 });
  }
  const done = c => c.finish !== null || c.wreck > 0;
  if (own ? done(own) && (own.wreck > 4 || race.time - (own.finish ?? race.time) > 5) : race.cars.every(done) || race.time > 600) race.over = true;
}

/** The player's place when the race is over: 1 to 4, or 0 for a wreck. */
export const result = race => { const c = race.cars[race.player]; return !c ? 0 : c.wreck ? 0 : c.place; };
