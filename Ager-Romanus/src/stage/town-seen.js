import { bankAt, defencesOf } from '../fortifications.js';
// The town as it is seen from its racecourse: the houses, temples and walls of the map, where they stand from the field in which
// the course is laid out. Read from the map; metres, with the course along x and the town behind the stand of the magistrates (-z).
import { visualFor, housingStanding, houseLevel } from '../scene-model.js';
import { townMask, wallPieces } from '../town-circuit.js';
import { dwelling, premises, temple, life } from '../building-ways.js';
import { houseOf } from '../domus.js';
import { workShape } from '../works.js';
import { courseOf, doorsOf } from '../happenings.js';
import { at } from './set.js';

const HALLS = new Set(['forum', 'basilica', 'curia', 'comitium']), PLAIN = new Set(['road', 'bridge', 'annex', 'well', 'market', 'pasture', 'landing', 'vineyard', 'olivegrove', 'orchard', 'threshingfloor', 'necropolis', 'claypit', 'saltworks', 'wall']);
/** The course is some 190 m by 100 with its stands: nothing of the town comes nearer than this. */
const CLEAR = [118, 84];

/** Null where the town has no field for a course, or no town to show. */
export function townSeen(w, defs) {
  const course = courseOf(w, defs); if (!course?.wide) return null;
  const { map } = w, c = Math.cos(course.turn), s = Math.sin(course.turn), rank = housingStanding(map, defs), mask = townMask(map), door = doorsOf(w, defs), out = [];
  const add = (x, z, turn, more) => { const dx = (x - course.x) * 10, dz = (z - course.z) * 10; out.push({ x: dx * c - dz * s, z: dx * s + dz * c, turn: turn - course.turn, ...more }); };
  for (const t of map.tiles) {
    const b = t.building, v = b && visualFor(b.type, defs); if (!b || b.progress !== 100 || b.condition === 0 || PLAIN.has(v)) continue;
    const { x, z, turn } = door(t); add(x, z, turn, { rural: !mask[t.id], ...v === 'housing' ? { house: t.id, level: houseLevel(t, rank.get(t.id)), rank: rank.get(t.id) } : v === 'temple' ? { shrine: t.id } : HALLS.has(v) ? { hall: t.id } : { shop: t.id, type: v } });
  }
  const town = () => out.filter(o => !o.rural); if (!town().length) return null;
  const policy = defencesOf(w);
  let tower = 0;
  for (const p of wallPieces(map, policy)) add(p.x, p.y, p.turn, { wall: p.kind, bank: bankAt(policy.style, p.turn), round: p.kind === 'tower' && policy.place === 'paestum' && tower++ % 5 === 3, long: p.kind === 'wall' ? Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]) : 1 });
  // The course is laid with its stand of honour against the town, as near as its own benches allow.
  const mean = k => town().reduce((n, o) => n + o[k], 0) / town().length, quarter = Math.round(Math.atan2(-mean('x'), -mean('z')) / (Math.PI / 2)), [u, v] = [[1, 0], [0, 1], [-1, 0], [0, -1]][(quarter + 4) % 4];
  for (const o of out) { [o.x, o.z] = [o.x * u - o.z * v, o.x * v + o.z * u]; o.turn -= quarter * Math.PI / 2; }
  const edge = Math.max(...town().map(o => o.z)), aside = mean('x') - Math.max(-60, Math.min(60, mean('x'))); for (const o of out) { o.z -= edge + CLEAR[1]; o.x -= aside; }
  return { pieces: out.filter(o => !o.rural || Math.abs(o.x) > CLEAR[0] || Math.abs(o.z) > CLEAR[1]), timber: policy.style.timber, fort: policy.style };
}
/** Puts it up on the stage of the race. */
export function raiseTown(stage, { pieces, timber, fort }, culture) {
  const lots = new Map(), { ways } = stage, stuff = fort ?? { stuff: ways.foot === 'polygon' ? 'polygon' : 'stone', timber };
  for (const o of pieces) {
    const far = Math.hypot(o.x, o.z) > 150, made = o.house !== undefined ? dwelling(ways, o.house, o.level, o.rank) : o.shop !== undefined ? premises(ways, o.type, o.shop) : o.shrine !== undefined ? temple(ways, culture, o.shrine) : o.hall !== undefined ? { key: 'hall', name: 'hall', style: {} } : { name: { wall: 'curtain', tower: 'bastion', gate: 'gatehouse' }[o.wall], style: {...stuff, bank:o.bank, round:o.round} };
    const key = (made.key ?? made.name) + far + (o.bank ? 'bank' : o.round ? 'round' : ''); if (!lots.has(key)) lots.set(key, { made, far, places: [] });
    const own = o.house ?? o.shop ?? o.shrine ?? 1; lots.get(key).places.push([at(o.x, 0, o.z, o.turn, 1, 1, o.wall === 'wall' ? o.long : 1), life(own, 1 + own % 3, 100, (o.level ?? 2) / 3)]);
  }
  for (const { made, far, places } of lots.values()) stage.raise(made.kind ? houseOf(made.kind, made.style, made.seed) : workShape(made.name, made.style), places, { far });
}
