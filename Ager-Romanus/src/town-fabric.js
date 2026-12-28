// How a town closes up. Houses are drawn one to a parcel; between them people build: a room against both neighbours' walls, a
// shed, a chamber over the passage, a wall between two yards, a roof run out over the edge of the street. The longer a town has
// stood, the less of it is open. In 45 Rome told owners to keep the street before their houses (Tabula Heracleensis 20-55) and
// officials to see that nobody built it up (68-72): that is, people did. Presentation only.
import { noise, townYears, visualFor } from './scene-model.js';
import { townMask } from './town-circuit.js';

const SIDES = [[0, 1], [1, 0], [0, -1], [-1, 0]], SIDES8 = [...SIDES, [1, 1], [-1, 1], [1, -1], [-1, -1]];
/**
 * What to draw with the house on parcel `t`, which looks to side `front` (an index of SIDES): `[kind, id, along, out]`, with
 * `along` the way beside it (to its left as one looks at the front) and `out` the way towards the street, in parcels.
 * `home(x, y)` gives the front of a finished house there, or null; `years` is the age of the town.
 */
export function fabricOf(t, front, home, years) {
  const [ox, oy] = SIDES[front], [ax, ay] = SIDES[(front + 1) % 4], full = Math.min(1, years / 160), out = [];
  if (home(t.x + ax, t.y + ay) === front && noise(t.id, 971) < .4 + .5 * full) out.push(['infill', t.id * 2 + 1, .5, 0]);
  const rear = home(t.x - ox, t.y - oy); if (rear !== null && (rear !== (front + 2) % 4 || front < 2)) out.push(['bounds', t.id * 2, 0, -.5]);
  if (noise(t.id, 972) < .08 + .3 * full) out.push(['pentice', t.id * 3, noise(t.id, 973) < .5 ? .2 : -.2, .43]);
  return out;
}
/** Which way an open lot inside the walls looks when somebody keeps it, or null when it lies waste: the nearer the houses and the older the town, the more are kept. */
export function keptLot(t, home, street, years) {
  const homes = SIDES.filter(([x, y]) => home(t.x + x, t.y + y) !== null).length; if (noise(t.id, 974) > .4 + Math.min(.3, homes * .15) + .2 * Math.min(1, years / 80)) return null;
  const way = SIDES.findIndex(([x, y]) => street(t.x + x, t.y + y)); return way >= 0 ? way : Math.floor(noise(t.id, 975) * 4);
}
/** The gardens of a town by parcel: `{x, y, front}` for every open lot inside the walls that somebody keeps. The square is nobody's garden. */
export function gardensOf(world, definitions) {
  const { map } = world, { tiles, width, height } = map, inside = townMask(map), out = new Map();
  // The town is drawn anew every ten years: its gardens change hands at the same time.
  const years = Math.floor(townYears(world) / 10) * 10;
  const at = (x, y) => x >= 0 && y >= 0 && x < width && y < height ? tiles[y * width + x] : null, visual = t => visualFor(t.building?.type, definitions);
  const home = (x, y) => { const t = at(x, y); return t?.building?.progress === 100 && t.building.condition > 0 && visual(t) === 'housing' ? 0 : null; };
  const street = (x, y) => { const t = at(x, y); return !!t && (t.road || !!t.building && visual(t) === 'road'); };
  const square = (x, y) => SIDES8.some(([u, v]) => { const t = at(x + u, y + v); return t?.building?.progress === 100 && visual(t) === 'forum'; });
  for (const t of tiles) {
    if (!inside[t.id] || t.terrain !== 'grass' || t.ground === 'marsh' || t.building || t.road || t.owner === 'sacred' || square(t.x, t.y)) continue;
    const front = keptLot(t, home, street, years); if (front !== null) out.set(t.id, { x: t.x, y: t.y, front });
  }
  return out;
}
/** The side of the forum on which most ground lies open, as a step: the hall looks out over it, and what the whole town comes to is held there. */
export function forumFront(map, forum) {
  const free = (x, y) => { const t = x >= 0 && y >= 0 && x < map.width && y < map.height ? map.tiles[y * map.width + x] : null; return !!t && !t.building && t.terrain !== 'water'; };
  const ground = ([x, y]) => [1, 2].reduce((n, j) => n + [-1, 0, 1].filter(i => free(forum.x + x * j - y * i, forum.y + y * j + x * i)).length * (3 - j), 0);
  return SIDES.map(side => [side, ground(side)]).reduce((a, b) => b[1] > a[1] ? b : a)[0];
}
/** What a walker cannot step through round a kept lot: its fence on three sides and either side of the way in from the street. */
export const fencesOf = lots => [...lots].flatMap(([, { x, y, front }]) => { const turn = front * Math.PI / 2, c = Math.cos(turn), s = Math.sin(turn); return [[.46, 0, .02, .46], [-.46, 0, .02, .46], [0, -.46, .46, .02], [.29, .46, .17, .02], [-.29, .46, .17, .02]].map(([u, v, hx, hz]) => ({ x: x + .5 + u * c + v * s, z: y + .5 - u * s + v * c, hx, hz, turn })); });
