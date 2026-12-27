import { builtTiles, functioning } from './built.js';
// Waterfront and military works of the expanded campaigns. Pure functions over
// the world: none of these roles exist in released content, so classic and
// Living saves never reach a branch that changes their state.
export const WORKS_ROLES = Object.freeze(['harbor', 'shipyard', 'fishery', 'tower', 'barracks']);

/** Counts of functioning works by role, in one pass over the map. */
export function worksCount(w, roleOf) {
  const out = { harbor: 0, shipyard: 0, fishery: 0, tower: 0, barracks: 0, landing: 0 }, tiles = builtTiles(w);
  for (let i = 0; i < tiles.length; i++) { const t = tiles[i]; if (functioning(t)) { const r = roleOf(t.building.type); if (r in out) out[r]++; } }
  return out;
}

/** A stone quay serves as a landing, lifts water capacity and rides out storms. */
export const harborCapacityBp = n => 10000 + 3000 * Math.min(2, n.harbor);
export const hasWaterAccess = n => n.landing > 0 || n.harbor > 0;
export const stormFactor = n => n.harbor ? 70 : 35;
/** Watchtowers make roads and coasts safer: 6% each, at most three counted. */
export const securityBonusBp = n => 600 * Math.min(3, n.tower);
/** Trained men from the drill ground: each cuts the levy's labor drain by a fifth. */
export const levyShareBp = n => 10000 - 2000 * Math.min(2, n.barracks);
/** Towers shorten a war's closure of the routes by a quarter each, at most half. */
export const closureDays = (days, n) => Math.ceil(days * (100 - 25 * Math.min(2, n.tower)) / 100);

/**
 * Monthly upkeep and yield. Shipyards spend timber to keep water routes sound;
 * fish-salting works sell their catch in town. Returns a summary for reports.
 */
export function monthlyWorks(w, n) {
  let repaired = 0, sold = 0;
  for (let i = 0; i < n.shipyard && w.timber >= 6; i++) {
    w.timber -= 6;
    for (const r of w.routes) if (r.type !== 'road' && r.condition < 100) { r.condition = Math.min(100, r.condition + 10); repaired++; }
  }
  if (n.fishery) { sold = 24 * n.fishery; w.treasury += sold; }
  return { repaired, sold };
}
