// Where the peoples on the borders have the village that the maps show: one answer for the one country in 3D and for the plan
// of the farms. A village lies on the side its people live on, where the ground is dry and nobody else has settled. It is a
// sign that they are there and how they stand to the town, not a site that has been found. Presentation only.
import { placeForWorld } from './atlas-data.js';
import { PLACE_COORDINATES } from './settlement-catalog.js';
import { peoplesOf } from './towns.js';

/** How far a village may lie beside the way its people take, nearest first, in radians; and how far out, in shares of its place. */
const TURNS = [.22, -.22, .5, -.5, .8, -.8, 1.1, -1.1], REACH = [1, .9, 1.12, 1.3, 1.5];
/** Those within the territory lie nearer to the town than those beyond it, in shares of the way to the edge of the map. */
const WITHIN = .72, BEYOND = .94;

/**
 * Everybody who has, had or may yet have a village or a camp near the town, those of the territory first: `{ id, def, p }`, where
 * `p` is how they are now. Whoever lives over the sea has none here, nor have the citizens of a city that is on the map itself.
 */
export function bordersOf(w) {
  const now = w?.settlement?.realm?.peoples ?? [];
  return peoplesOf(w?.options ?? {}).flatMap((def, id) => now[id] && !def.city && (def.subject || def.from !== 'sea') ? [{ id, def, p: now[id] }] : []).sort((a, b) => Number(!!b.def.subject) - Number(!!a.def.subject));
}

/**
 * Gives each of the `borders` a place: `{ ...border, x, y }`. `side(def)` is the direction in which a people lives, `at(angle, share)`
 * a point of the map, `dry(x, y)` whether one can live there, and `apart` how far from the next they would like to be. The first
 * place that is far enough serves, or else the farthest; one that finds no dry ground is left out.
 */
export function seatsOf(borders, { side, at, dry, apart }) {
  const seats = [];
  for (const border of borders) {
    const way = side(border.def), out = border.def.subject ? WITHIN : BEYOND; let best = null, most = -1;
    for (const k of REACH) for (const turn of TURNS) { const [x, y] = at(way + turn, out * k), room = seats.reduce((n, s) => Math.min(n, Math.hypot(s.x - x, s.y - y)), apart); if (room > most && dry(x, y)) { most = room; best = { ...border, x, y }; } }
    if (best) seats.push(best);
  }
  return seats;
}

/** The room a village takes in the 3D country, from its middle, and how far from the edge of the town's own map it begins, in parcels. */
export const VILLAGE = 4.4;
const MARGIN = 7, DEPTH = 46;
/** The same round the town of the 3D picture, in its parcels: beyond the map of the rules, off the rivers and the roads (`ways`, lists of [x, z]). */
export function villagesOn(w, land, ways = []) {
  const { width: W, height: H } = w.map, { x: cx, z: cz } = land.centre, place = land.own ? placeForWorld(w) : null;
  const edge = (c, s) => Math.min(Math.abs(c) < 1e-6 ? Infinity : (c > 0 ? W - cx : cx) / Math.abs(c), Math.abs(s) < 1e-6 ? Infinity : (s > 0 ? H - cz : cz) / Math.abs(s));
  const around = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4) * VILLAGE, Math.sin(i * Math.PI / 4) * VILLAGE]);
  return seatsOf(bordersOf(w), {
    apart: 24,
    side(def) { const known = def.at ?? PLACE_COORDINATES[w.neighbors[def.from]?.name]; if (!place || !known) return def.from * Math.PI / 2 + Math.PI / 4; const [x, z] = land.project(...known, place); return Math.atan2(z - cz, x - cx); },
    at(a, share) { const c = Math.cos(a), s = Math.sin(a), r = edge(c, s) + MARGIN + DEPTH * Math.max(0, share - WITHIN * REACH[1]); return [cx + c * r, cz + s * r]; },
    dry(x, z) {
      const h = land.at(x, z), rim = around.map(([u, v]) => land.at(x + u, z + v)), low = Math.min(h, ...rim), high = Math.max(h, ...rim);
      return low > .07 && high - low < 2.4 && land.riverAt(x, z) > VILLAGE + 1 && !(x > -VILLAGE && z > -VILLAGE && x < W + VILLAGE && z < H + VILLAGE) && ways.every(line => line.every(([u, v]) => Math.abs(u - x) + Math.abs(v - z) > VILLAGE + 1));
    }
  });
}

/** How a people stands to the town, in the words that the maps set beside its name. */
export const standingWord = (def, p) => def.subject
  ? p.stance === 'hostile' ? 'in revolt' : p.temper >= 70 ? 'loyal' : p.temper < 30 ? 'sullen' : 'quiet'
  : { hostile: 'at war', ally: 'allied', tributary: 'pays tribute', friendly: 'at peace', truce: def.party ? 'keeping quiet' : 'truce' }[p.stance];
