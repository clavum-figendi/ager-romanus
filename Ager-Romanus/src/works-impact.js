// Read-only consequence estimates. These use the same distance, repair and
// alternative-service rules as houseOutlook; they never grant service or build.
import { role, siteFor } from './polity/asking.js';
import { getBuildings } from './content.js';
import { functioning } from './built.js';
import { reachOf, serviceGroup } from './settlement-catalog.js';
import { connectedRoads, hasRoadAccess } from './transport-graph.js';
import { benefaction, benefactionCost, validateCommand } from './sim.js';
import { settlementLevel } from './settlement.js';

export const WORKS_COLORS = Object.freeze({ new: '#53c997', covered: '#67b9ee', edge: '#f2d36b', overlap: '#ca9bea' });

const distance = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

function forumStarts(w) {
  const defs = getBuildings(w);
  return w.map.tiles.filter(t => functioning(t) && defs[t.building.type]?.role === 'forum').flatMap(t => [t.id, ...w.map.tiles.filter(o => Math.abs(o.x - t.x) + Math.abs(o.y - t.y) === 1).map(o => o.id)]);
}

/** Project finished streets without commissioning them, including any branches they reconnect. */
export function roadBenefit(world, ids) {
  const { map } = world, defs = getBuildings(world);
  const proposed = { ...map, tiles: map.tiles.slice() };
  for (const id of ids) proposed.tiles[id] = { ...map.tiles[id], road: true };
  const starts = forumStarts(world), after = connectedRoads(proposed, starts);
  if (!ids.some(id => after.has(id))) return 'No link to the forum yet';
  const before = connectedRoads(map, starts);
  const plural = (n, name) => `${n} ${name}${n === 1 ? '' : 's'}`;
  let homes = 0, works = 0;
  for (const t of map.tiles) {
    if (!functioning(t) || hasRoadAccess(map, t.id, before) || !hasRoadAccess(proposed, t.id, after)) continue;
    const role = defs[t.building.type]?.role;
    if (role === 'housing') homes++;
    else if (t.owner === 'public' && !['forum', 'annex', 'road', 'bridge'].includes(role)) works++;
  }
  return homes || works ? `New forum links · ${plural(homes, 'home')} · ${plural(works, 'public work')}`
    : 'Extends the forum road · no new buildings linked';
}

/** Works that stand across a street by design: a town gate, and an arch the street runs under. */
const spansStreet = d => d.role === 'wall' || d.visual === 'arch';
/**
 * Whether a work may be commissioned on a parcel, for every way a player can place one. The rules themselves accept a
 * building on a finished street, which walls the street up; released saves and replays depend on that, so the refusal
 * is made here, before the order is given.
 */
/** Whether a work may stand there: for somebody who builds, whether he may build it now; for anybody else, whether he could ask for it there. */
export function siteCheck(w, key, tile) {
  const t = w.map.tiles[tile], d = getBuildings(w)[key];
  if (t?.road && !t.building && d && !['road', 'bridge'].includes(d.role) && !spansStreet(d)) return { ok: false, code: 'STREET', message: 'A street runs here. Building on it would block the way: choose open ground beside it.' };
  return role(w, key) === 'ask' ? siteFor(w, key, tile) : validateCommand(w, { type: 'build', building: key, tile });
}

/** Refusals that hold for the whole town: another parcel would get the same answer. */
const TOWNWIDE = new Set(['AUTHORITY', 'BUILDING', 'ERA', 'LIMIT', 'FUNDS', 'RESOURCES', 'LABOR', 'NO_DECREE', 'NO_OFFICE', 'NOT_PRESENT', 'NO_TIME']);
/** Refusals that say something about one parcel and nothing about the work. */
const ELSEWHERE = new Set(['OWNERSHIP', 'OCCUPIED', 'STREET']);
/** The first of these parcels where the work may stand, or what stands in its way: a code, or an empty string where every parcel is only taken. */
export function siteSearch(w, key, tiles = w.map.tiles) {
  let refusal = '';
  for (const t of tiles) { const check = siteCheck(w, key, t.id); if (check.ok) return { tile: t, refusal: '' }; if (TOWNWIDE.has(check.code)) return { tile: null, refusal: check.code }; if (!ELSEWHERE.has(check.code)) refusal = check.code; }
  return { tile: null, refusal };
}
export const firstSite = (w, key, tiles) => siteSearch(w, key, tiles).tile;

export function isServiceWork(w, key) {
  const d = getBuildings(w)[key];
  return !!d?.placeable && (!!serviceGroup(d.role) || ['clinic', 'firewatch'].includes(d.role));
}

/** A map tap only selects a service site; only an explicit button consumes it.
 * Context binds it to a campaign/session, not an obsolete simulation snapshot:
 * the client must validate against the current world again before dispatch. */
export class WorksPlacement {
  pending = null;
  select({ key, tile, touch, service, context }) {
    this.cancel();
    if (!touch || !service) return 'build';
    this.pending = { key, tile, context };
    return 'preview';
  }
  take(context) {
    const p = this.pending;
    this.cancel();
    return p?.context === context ? p : null;
  }
  cancel() { this.pending = null; }
}

export function worksImpact(w, key, tile, { overlay = 'none', existing = false } = {}) {
  const defs = getBuildings(w), def = defs[key], at = w.map.tiles[tile];
  if (!def) return null;
  const fire = w.options.hazardRevision === 'spatial-v1' && (def.role === 'firewatch' || !w.settlement && def.role === 'well');
  const roles = fire ? [def.role] : serviceGroup(def.role);
  const radius = fire ? def.role === 'well' ? 4 : 6 : w.settlement && roles ? reachOf(def) : 0;
  const providerRadius = d => fire ? radius : reachOf(d);
  const homes = at ? w.map.tiles.filter(t => functioning(t) && defs[t.building.type]?.role === 'housing' && distance(at, t) <= radius) : [];
  const sites = w.map.tiles.filter(t => t.id !== tile && functioning(t) && roles?.includes(defs[t.building.type]?.role));
  const newHomes = [], coveredHomes = [], overlap = new Set(), notes = [];
  const inactive = existing && !functioning(at);
  if (radius && !inactive) for (const home of homes) {
    const providers = sites.filter(t => distance(t, home) <= providerRadius(defs[t.building.type]));
    if (providers.length) { coveredHomes.push(home.id); for (const t of providers) overlap.add(t.id); }
    else newHomes.push(home.id);
  }
  if (at && radius && !inactive) for (const t of sites) if (distance(t, at) <= radius + providerRadius(defs[t.building.type])) overlap.add(t.id);
  let basis = inactive ? 'inactive' : fire ? 'fire' : radius ? 'comfort' : 'none';
  if (radius) {
    notes.push('Finished homes in fair repair only; homes are not household or resident counts.');
    notes.push('Unfinished works and sites below 25% condition are excluded from existing coverage and overlap.');
    notes.push(existing ? 'Current reach, not a health or growth forecast.' : 'Potential reach after completion, not a health or growth forecast. Other services, goods and household means still govern comfort.');
    if (def.role === 'bakery' || def.role === 'granary') notes.push('Bread reach can overlap a granary or mill-bakery; elegant homes additionally need a mill-bakery once professional bakers are available.');
    if (fire) notes.push('Fire protection reach, not housing comfort or a prediction of fires prevented.');
    if (Object.hasOwn(def, 'reach')) notes.push(fire ? `Authored reach ${def.reach} is not read by fire rules; these use ${radius} parcels.` : `Authored reach: ${radius} parcels, as read by the comfort rules.`);
    if (def.role === 'baths' || def.role === 'tavern') {
      if (!inactive) basis = 'nominal';
      notes.push(def.role === 'baths' ? 'Nominal reach: each bath needs 3 timber per month; competing baths consume stock first.' : 'Nominal reach: each tavern needs 2 wine per month and household purchasing means; competing taverns consume stock first.');
    }
    if (sites.some(t => ['baths', 'tavern'].includes(defs[t.building.type]?.role))) {
      if (!inactive) basis = 'nominal';
      notes.push('Overlap is nominal where baths or taverns still need their monthly supplies.');
    }
  }
  if (!radius) notes.push(Object.hasOwn(def, 'reach') ? `Authored reach ${def.reach} does not define a modeled local household benefit for this role.` : 'No local household comfort radius in these rules; any town-wide effects are not a per-home forecast.');
  // Match sim.privateInvestment’s functioning, catalogue-role forum origins.
  const starts = forumStarts(w);
  const roadAccess = at ? hasRoadAccess(w.map, tile, connectedRoads(w.map, starts)) : null;
  if (at) notes.push(roadAccess ? 'Street to the forum: connected.' : 'No street to the forum.');
  if (radius) notes.push(`${fire ? 'Fire protection' : 'Comfort'} reach uses distance, not a road requirement; road access matters to other work and transport rules.`);
  if (inactive) notes.push(at?.building?.progress < 100 ? 'Unfinished work: no service yet.' : 'Work below 25% condition: no service until repaired.');
  const overlaps = sites.filter(t => overlap.has(t.id)).map(t => ({ id: t.id, type: t.building.type }));
  const cells = [];
  if (at && radius && !inactive && overlay === 'none') {
    for (const t of w.map.tiles) if (distance(t, at) === radius) cells.push({ id: t.id, color: WORKS_COLORS.edge, kind: 'edge' });
    for (const [kind, ids] of [['new', newHomes], ['covered', coveredHomes]]) for (const id of ids) cells.push({ id, color: WORKS_COLORS[kind], kind });
    for (const { id } of overlaps) cells.push({ id, color: WORKS_COLORS.overlap, kind: 'overlap' });
  }
  if (radius && overlay !== 'none') notes.push('Active map overlay: reach colors are hidden. Choose no overlay to see them.');
  const own = benefaction(w), materials = { timber: def.timber, stone: def.stone };
  for (const [k, q] of Object.entries(def.materials ?? {})) materials[k] = (materials[k] ?? 0) + q;
  const cost = { coins: own ? benefactionCost(def) : def.cost, purse: own ? 'family' : 'treasury', materials };
  const annexes = settlementLevel(w) >= 2 && def.footprint === 2 ? 3 : 0;
  const road = ['road', 'bridge'].includes(def.role), roads = w.map.tiles.filter(t => t.road).length;
  const monthlyUpkeep = road ? Math.floor((roads + 1) / 8) - Math.floor(roads / 8) : 3 * (1 + annexes);
  if (!existing) {
    notes.push(`Upkeep +${monthlyUpkeep} coins/month when complete${annexes ? '; annex parcels add 9 of this even while the main work is under construction' : ''}.`);
    notes.push(`${w.labor} free hands now; 12 free hands required to commission. Nominal ${def.days} days at a 6-person crew; allocation, levies and festivals may delay completion.`);
  }
  const check = at && !existing ? siteCheck(w, key, tile) : null;
  return { radius, basis, newHomes, coveredHomes, notes, overlaps, cells, roadAccess, cost, monthlyUpkeep, check };
}
