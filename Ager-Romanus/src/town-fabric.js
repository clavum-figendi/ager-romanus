// How a town closes up. Houses are drawn one to a parcel; between them people build: a room against both neighbours' walls, a
// shed, a chamber over the passage, a wall between two yards, a roof run out over the edge of the street. The longer a town has
// stood, the less of it is open. In 45 Rome told owners to keep the street before their houses (Tabula Heracleensis 20-55) and
// officials to see that nobody built it up (68-72): that is, people did. Presentation only.
import { noise } from './scene-model.js';

const SIDES = [[0, 1], [1, 0], [0, -1], [-1, 0]];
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
/** What a walker cannot step through round a kept lot: its fence on three sides and either side of the way in from the street. */
export const fencesOf = lots => [...lots].flatMap(([, { x, y, front }]) => { const turn = front * Math.PI / 2, c = Math.cos(turn), s = Math.sin(turn); return [[.46, 0, .02, .46], [-.46, 0, .02, .46], [0, -.46, .46, .02], [.29, .46, .17, .02], [-.29, .46, .17, .02]].map(([u, v, hx, hz]) => ({ x: x + .5 + u * c + v * s, z: y + .5 - u * s + v * c, hx, hz, turn })); });
export { SIDES };
