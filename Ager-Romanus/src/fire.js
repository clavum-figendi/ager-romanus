import { roofState } from './river.js';
import {protectedSites} from './quarter.js';
// Spatial fire (opt-in hazardRevision 'spatial-v1'). Fires are parcel-level
// state that spreads by discrete daily rolls: dry weather, crowding and timber
// buildings feed it; wells and night watches check it; rain damps it. A bucket
// chain is a paid public response. Without the revision nothing here runs.
import { roll, clamp } from './kernel.js';
import {touchHousing, functioning } from './built.js';

export const HAZARD_REVISION = 'spatial-v1';
export const hasSpatialFire = w => w.options?.hazardRevision === HAZARD_REVISION;
export const BUCKET_CHAIN = Object.freeze({ coins: 20, labor: 20 });
const FLAMMABLE = new Set(['housing', 'market', 'granary', 'smithy', 'producer', 'forester', 'shipyard', 'barracks', 'landing', 'clinic', 'fishery', 'tavern', 'bakery', 'warehouse', 'theatre']);
const WEATHER = { dry: 14, fair: 7, normal: 7, rain: 1, storm: 3 };

function near(map, t) {
  const out = [];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = t.x + dx, y = t.y + dy;
    if (x >= 0 && y >= 0 && x < map.width && y < map.height) out.push(map.tiles[y * map.width + x]);
  }
  return out;
}
// Working wells and night watches, gathered once per day instead of per risk query.
export function guardSites(w, roleOf) {
  const wells = [], watches = [];
  for (const o of w.map.tiles) if (functioning(o)) { const r = roleOf(o.building.type); if (r === 'well') wells.push(o); else if (r === 'firewatch') watches.push(o); }
  return { wells, watches, patrol:protectedSites(w,'fire') };
}
// Chebyshev distance to the nearest site in a list, capped at `cap`.
function distanceTo(t, sites, cap) {
  let best = cap;
  for (const o of sites) best = Math.min(best, Math.max(Math.abs(o.x - t.x), Math.abs(o.y - t.y)));
  return best;
}
const flammable = (t, roleOf) => !!t?.building && t.building.progress === 100 && FLAMMABLE.has(roleOf(t.building.type));

/** Daily chance (percent) that flames reach this parcel from a burning neighbour. */
export function fireRisk(w, t, roleOf, sites = guardSites(w, roleOf)) {
  if (!flammable(t, roleOf)) return 0;
  const crowd = near(w.map, t).filter(o => o.building).length * 3;
  const well = distanceTo(t, sites.wells, 9) <= 4 ? -6 : 6;
  const watch = distanceTo(t, sites.watches, 9) <= 6 ? -8 : 0;
  const crowded = w.population > w.housing ? 4 : 0;
  return clamp((WEATHER[roofState(w)] ?? 7) + crowd + well + watch + crowded - (sites.patrol?.has(t.id)?10:0), 0, 40);
}

export function createFires(w) { if (hasSpatialFire(w)) w.fires = []; }

export function ignite(w, tile, ctx) {
  if (!w.fires || w.fires.some(f => f.tile === tile)) return false;
  w.fires.push({ tile, intensity: 1, since: w.day });
  w.fires.sort((a, b) => a.tile - b.tile);
  ctx?.report?.('environment', 'Fire!', 'Flames have caught in a crowded quarter. Send a bucket chain before they spread.', 'urgent');
  return true;
}

/** One day of burning, spreading, watch response and burn-out. */
export function dailyFire(w, roleOf, ctx) {
  if (!w.fires) return;
  // Crowded, dry summers start fires on their own.
  // Keyed rolls are pure, so the (rare) ignition roll comes before the parcel scan.
  if (roofState(w) === 'dry' && w.fires.length === 0 && roll(w, 'fire-ignite', w.day, 1000) < (w.population > w.housing ? 8 : 3)) {
    const homes = w.map.tiles.filter(t => flammable(t, roleOf) && roleOf(t.building.type) === 'housing');
    if (homes.length) ignite(w, homes[roll(w, 'fire-site', w.day, homes.length)].id, ctx);
  }
  if (!w.fires.length) return;
  const sites = guardSites(w, roleOf), watches = sites.watches;
  const next = [], spread = [];
  for (const f of w.fires) {
    const t = w.map.tiles[f.tile], b = t.building;
    if (!b) continue;
    touchHousing(w); b.condition = Math.max(0, (b.condition ?? 100) - (sites.patrol.has(f.tile)?3:6) * f.intensity);
    if (roleOf(b.type) === 'granary' && w.grain > 0) { const lost = Math.min(w.grain, Math.ceil(w.grain * f.intensity / 40)); w.grain -= lost; w.stats.losses += lost; w.stats.grainLedger.losses += lost; }
    let intensity = f.intensity;
    if (roofState(w) === 'rain' || roofState(w) === 'storm') intensity -= 2;
    else if (roll(w, 'fire-grow', w.day * 4096 + f.tile, 100) < fireRisk(w, t, roleOf, sites) * 2) intensity++;
    // Each night watch within six parcels fights the nearest blaze a little.
    if (watches.some(o => Math.max(Math.abs(o.x - t.x), Math.abs(o.y - t.y)) <= 6)) intensity--;
    if(sites.patrol.has(f.tile))intensity--;
    intensity = clamp(intensity, 0, 5);
    for (const [k, o] of near(w.map, t).entries())
      if (!w.fires.some(x => x.tile === o.id) && roll(w, 'fire-spread', (w.day * 4096 + f.tile) * 4 + k, 100) < fireRisk(w, o, roleOf, sites) * intensity / 2) spread.push(o.id);
    if (intensity > 0 && b.condition > 0 && w.day - f.since < 8) next.push({ ...f, intensity });
    else ctx?.report?.('environment', b.condition > 0 ? 'Fire out' : 'A building burned down', b.condition > 0 ? 'The flames are out; repairs can begin.' : 'Only charred beams remain. It must be rebuilt.', b.condition > 0 ? 'info' : 'significant');
  }
  for (const id of [...new Set(spread)].sort((a, b) => a - b)) if (!next.some(f => f.tile === id)) next.push({ tile: id, intensity: 1, since: w.day });
  if (spread.length) ctx?.report?.('environment', 'The fire spreads', `Flames leap to ${new Set(spread).size} more building${new Set(spread).size > 1 ? 's' : ''}.`, 'urgent');
  w.fires = next.sort((a, b) => a.tile - b.tile);
}

export function fightIssue(w, c) {
  if (!w.fires) return 'There is no fire service in this campaign.';
  if (!w.fires.some(f => f.tile === c.tile)) return 'That parcel is not burning.';
  if (w.treasury < BUCKET_CHAIN.coins) return `A bucket chain costs ${BUCKET_CHAIN.coins} coins.`;
  if (w.labor < BUCKET_CHAIN.labor) return `A bucket chain needs ${BUCKET_CHAIN.labor} free hands.`;
  return null;
}
/** A paid bucket chain: knocks three points off the blaze (four with a well within four parcels). */
export function fightFire(w, tile, roleOf, ctx) {
  const f = w.fires.find(x => x.tile === tile), t = w.map.tiles[tile];
  w.treasury -= BUCKET_CHAIN.coins;
  f.intensity -= distanceTo(t, guardSites(w, roleOf).wells, 9) <= 4 ? 4 : 3;
  if (f.intensity <= 0) { w.fires = w.fires.filter(x => x !== f); ctx?.report?.('environment', 'Fire out', 'The bucket chain beat the flames back.', 'info'); }
}

export function validateFires(w, requireState, int) {
  if (!hasSpatialFire(w)) { requireState(!Object.hasOwn(w, 'fires'), 'fires without the spatial hazard revision'); return; }
  requireState(Array.isArray(w.fires) && w.fires.length <= w.map.tiles.length, 'fires');
  let last = -1;
  for (const f of w.fires) {
    requireState(f && Object.keys(f).sort().join() === 'intensity,since,tile' && int(f.tile, 0, w.map.tiles.length - 1) && f.tile > last && int(f.intensity, 1, 5) && int(f.since, 0, w.day) && !!w.map.tiles[f.tile].building, 'fire record');
    last = f.tile;
  }
}
