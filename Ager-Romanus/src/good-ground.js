// Where a public work would do the most good: the parcel that newly serves the most homes, and the good parcels round it. The
// tutorial and the hints mark it on the map; the rules of building (sim.js) have the last word on every parcel.
import { getBuildings } from './sim.js';
import { functioning } from './built.js';
import { RADIUS } from './settlement-catalog.js';
import { enceinte } from './town-circuit.js';
import { siteCheck, firstSite } from './works-impact.js';

/** For every parcel, how many of `homes` lie within `r` parcels (Chebyshev). Linear in parcels plus homes. */
function reachCounts({ width, height }, homes, r) {
  const stride = width + 1, sum = new Int32Array(stride * (height + 1));
  for (const { x, y } of homes) {
    const x0 = Math.max(0, x - r), x1 = Math.min(width, x + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(height, y + r + 1);
    sum[y0 * stride + x0]++; sum[y0 * stride + x1]--; sum[y1 * stride + x0]--; sum[y1 * stride + x1]++;
  }
  for (let y = 0; y <= height; y++) for (let x = 0; x <= width; x++) {
    const i = y * stride + x;
    sum[i] += (x ? sum[i - 1] : 0) + (y ? sum[i - stride] : 0) - (x && y ? sum[i - stride - 1] : 0);
  }
  return (x, y) => sum[y * stride + x];
}
const SITE_SPREAD = 2, SITE_SHARE = .75, FORUM_CLEAR = 2;
/** The parcel from which a work would newly serve the most homes, and the good parcels around it: { tile, cells, homes }, or null. */
function serviceSites(w, key, radius, rivals) {
  const defs = getBuildings(w), tiles = w.map.tiles, homes = [], served = [], forum = tiles.find(t => defs[t.building?.type]?.role === 'forum');
  // Within the walls and a parcel back from them, where houses are; and not on the open ground of the forum, which is
  // for market and assembly.
  const { width } = w.map, inside = enceinte(w.map), walled = inside.length > 0 && (id => [id, id - 1, id + 1, id - width, id + width].every(i => inside[i]));
  const clear = t => (!forum || Math.max(Math.abs(t.x - forum.x), Math.abs(t.y - forum.y)) > FORUM_CLEAR) && (!walled || walled(t.id));
  for (const t of tiles) if (functioning(t)) {
    const role = defs[t.building.type]?.role;
    if (role === 'housing') homes.push(t); else if (rivals.includes(role)) served.push(t);
  }
  const covered = reachCounts(w.map, served, radius), count = reachCounts(w.map, homes.filter(h => !covered(h.x, h.y)), radius);
  // The most homes first; only the few leading parcels need the full rules.
  const ranked = tiles.filter(t => t.owner === 'public' && !t.road && !t.building && t.terrain !== 'water' && clear(t) && count(t.x, t.y)).sort((a, b) => count(b.x, b.y) - count(a.x, a.y) || a.id - b.id);
  const best = firstSite(w, key, ranked);
  if (!best) return null;
  const homesServed = count(best.x, best.y);
  const cells = tiles.filter(t => Math.max(Math.abs(t.x - best.x), Math.abs(t.y - best.y)) <= SITE_SPREAD && clear(t) && count(t.x, t.y) >= homesServed * SITE_SHARE && siteCheck(w, key, t.id).ok).map(t => t.id);
  return { tile: best.id, cells, homes: homesServed };
}
/** Ground for a well or a cistern among houses that have no water yet. */
export const waterSite = (w, key) => serviceSites(w, key, RADIUS.water, ['well', 'cistern']);
