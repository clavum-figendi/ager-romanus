import {protectedSites} from './quarter.js';
// Ground and footprints (settlementRevision 'settlement-v2'). Every parcel gets an elevation, and
// open water, marsh and shore are told apart. Marsh must be drained before building and breeds fever
// in summer; low ground by the water floods in storms; big works cover 2×2 parcels; burials belong
// outside the town circuit. Pure state transitions; the renderers only draw what is stored here.
import { TOWNS } from './towns.js';
import { roll } from './kernel.js';
import { insideCircuit } from './town-circuit.js';
import { hasTownSupply } from './town-supply.js';
export { insideCircuit };

const near4 = (map, t) => [[0, -1], [-1, 0], [1, 0], [0, 1]].map(([dx, dy]) => map.tiles[(t.y + dy) * map.width + t.x + dx]).filter(n => n && Math.abs(n.x - t.x) + Math.abs(n.y - t.y) === 1);
const at = (map, x, y) => x >= 0 && y >= 0 && x < map.width && y < map.height ? map.tiles[y * map.width + x] : null;

/** Breadth-first distance (4-neighbour steps, capped) from every parcel to the nearest parcel passing `test`. */
function distances(map, test, cap) {
  const d = new Uint8Array(map.tiles.length).fill(cap), queue = [];
  for (const t of map.tiles) if (test(t)) { d[t.id] = 0; queue.push(t); }
  for (let i = 0; i < queue.length; i++) { const t = queue[i]; if (d[t.id] >= cap) continue; for (const n of near4(map, t)) if (d[n.id] > d[t.id] + 1) { d[n.id] = d[t.id] + 1; queue.push(n); } }
  return d;
}

/** Elevation 0–9 from water and hills; open water (wide, reaching the map edge) is sea; marsh on
 *  low public grass beside the water (more beside sea and lagoons); dry land by the sea is shore. */
export function prepareGround(w) {
  const map = w.map, water = t => t.terrain === 'water';
  const fromWater = distances(map, water, 12), intoHill = distances(map, t => t.terrain !== 'hill', 6);
  for (const t of map.tiles) t.elevation = water(t) ? 0 : t.terrain === 'hill' ? Math.min(9, 4 + intoHill[t.id]) : Math.min(5, (fromWater[t.id] >> 1) + (t.terrain === 'forest' ? 1 : 0));
  // Open water: at least 20 of the 25 parcels around it are water, in a body touching the edge.
  // Beyond the map edge counts as water, so the open sea reaches the border.
  const open = t => { let n = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const o = at(map, t.x + dx, t.y + dy); n += !o || o.terrain === 'water' ? 1 : 0; } return n >= 20; };
  const seed = map.tiles.filter(t => water(t) && open(t)), body = new Set(), queue = [];
  for (const t of seed) if (t.x === 0 || t.y === 0 || t.x === map.width - 1 || t.y === map.height - 1) { body.add(t.id); queue.push(t); }
  for (let i = 0; i < queue.length; i++) for (const n of near4(map, queue[i])) if (water(n) && open(n) && !body.has(n.id)) { body.add(n.id); queue.push(n); }
  // The narrow fringe of water along the coast belongs to the sea too (two steps, so rivers stay rivers).
  for (let step = 0; step < 2; step++) for (const id of [...body]) for (const n of near4(map, map.tiles[id])) if (water(n)) body.add(n.id);
  for (const id of body) map.tiles[id].ground = 'sea';
  const sea = distances(map, t => t.ground === 'sea', 3), broad = distances(map, t => water(t) && open(t), 3);
  // The settled core has long been drained: no marsh within 12 parcels of the forum.
  const forum = map.tiles.find(t => t.building?.type === 'forum'), urban = t => forum && Math.max(Math.abs(t.x - forum.x), Math.abs(t.y - forum.y)) < 12;
  const low = t => t.owner === 'public' && t.terrain === 'grass' && t.elevation <= 1 && !urban(t), wet = t => roll(w, 'marsh', t.id, 100) < (broad[t.id] <= 2 ? 55 : 25);
  // Wet ground gathers. In campaigns with the town's supply whole hollows about five parcels wide are wet or dry, and
  // never at the foot of rock; before, wet parcels lay scattered one by one, on capes as in lagoons.
  const gathers = hasTownSupply(w), rock = gathers && distances(map, t => t.terrain === 'hill', 3);
  const pooled = t => { const row = Math.floor(t.y / 4); return rock[t.id] > 2 && roll(w, 'wetland', row * 64 + Math.floor((t.x + row % 2 * 2) / 5), 100) < (broad[t.id] <= 2 ? 45 : 15); };
  let marsh = 0;
  for (const t of map.tiles) {
    if (water(t) || t.building || t.road || t.estateId !== undefined) continue;
    if (low(t) && marsh < 160 && (gathers ? pooled(t) : wet(t))) { t.ground = 'marsh'; marsh++; }
    else if (sea[t.id] === 1) t.ground = 'shore';
  }
}

/** Build restrictions from the ground; null when the parcel will do. */
export function groundIssue(w, d, t) {
  if (t.ground === 'marsh') return 'This parcel is marsh. Drain it first.';
  if (d.visual === 'saltworks' && !near4(w.map, t).some(n => n.ground === 'sea')) return 'Salt pans need the open sea beside them.';
  if (d.role === 'necropolis' && insideCircuit(w.map, t, 3)) return 'Romans buried their dead outside the town: choose ground beyond the walls.';
  return null;
}

/** Parcels a work covers: its own, plus east, south and south-east for a 2×2 footprint. */
export function footprint(w, d, t) {
  if ((d.footprint ?? 1) === 1) return [t];
  const cells = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([dx, dy]) => at(w.map, t.x + dx, t.y + dy));
  return cells.every(Boolean) ? cells : null;
}
export function footprintIssue(w, d, t) {
  const cells = footprint(w, d, t);
  if (!cells) return 'There is no room for this large work here.';
  for (const c of cells.slice(1)) if (c.owner !== 'public' || c.terrain === 'water' || c.building || c.road || c.ground === 'marsh') return 'This large work needs 2×2 open public parcels.';
  return null;
}


/** Fever country around the town (ancient marshes, see ancient-coast.js): Ostia lies by the Tiber delta
 * and its salt marsh (Campus salinarum); Cosa by its lagoon. Low-lying houses there catch the fever too. */
export const FEVER_COUNTRY = Object.freeze({ ostia: 2, ...Object.fromEntries(Object.values(TOWNS).filter(t => t.fever).map(t => [t.place, t.fever])) });
export function floodSite(map,t){
 return !!t.building&&t.building.type!=='annex'&&t.elevation<=1&&near4(map,t).some(n=>n.terrain==='water');
}
export const floodChance=(weather,guarded)=>weather==='storm'?(guarded?10:40):weather==='rain'?(guarded?4:15):0;

// Calculate the same exposure and the same aggregate loss for the preview
// and the monthly review. Care mitigates health loss, not the marsh itself.
export function feverReview(w,homes,day,care=protectedSites(w,'fever')){
 const marsh=w.map.tiles.filter(t=>t.ground==='marsh'),country=FEVER_COUNTRY[w.geography?.placeId]??0;
 const low=homes.filter(h=>h.elevation<5);
 const near=low.filter(h=>marsh.some(m=>Math.max(Math.abs(m.x-h.x),Math.abs(m.y-h.y))<=3));
 const exposed=country?low:near,sick=near.length;
 const doy=(day-1+360)%360+1;
 const peak=doy>=240&&doy<=270?2:1;
 const base=(Math.ceil(3*sick/(homes.length||1))+Math.ceil(country*low.length/(homes.length||1)))*peak;
 const served=exposed.filter(h=>care.has(h.id)).length;
 const relief=Math.round(base*.6*served/(exposed.length||1));
 return {exposed,served,sick,country,low,relief:doy>=181&&doy<=300?relief:0,loss:doy>=181&&doy<=300?base-relief:0};
}
/** Monthly ground effects: publishes health change (negative = fever). */
export function groundMonth(w, ctx, publishHealth, homes, damage) {
  const map = w.map, doy = (w.day - 1 + 360) % 360 + 1;
  // Malaria: the fevers rise in Quinctilis and peak in Sextilis and September (the "autumnal fevers"
  // of Celsus 3.3–4 and Galen), among low houses near marsh and, in fever country, all low houses.
  if (doy >= 181 && doy <= 300 && homes.length) {
    const {sick,country,low,loss,served,relief}=feverReview(w,homes,w.day);
    if(relief)ctx.report?.('population','Care reaches the low quarters',`Crews visited ${served} exposed homes. The town lost ${relief} fewer health points to seasonal fever.`);
    if (loss) {
      publishHealth(-loss);
      if (doy === 240) ctx.report?.('population', 'Late-summer fever', `${sick ? `${sick} household${sick > 1 ? 's' : ''} near the marsh fall ill` : 'The fever comes in from the marshes around the town'}${country && low.length ? `, and the low-lying quarters suffer as every year here` : ''}. Drain the marsh and build on higher ground.`, w.day < 360 || sick > 2 ? 'significant' : 'info');
    }
  }
  // Storm floods: low buildings beside the water lose condition; granaries there lose grain.
  if (w.weather === 'storm' || w.weather === 'rain') {
    const guards=protectedSites(w,'flood');
    let flooded = 0, spared = 0;
    for (const t of map.tiles) {
      const b = t.building;
      if(!floodSite(map,t))continue;
      const draw=roll(w,'flood',w.day*4096+t.id,100);
      if(draw>=floodChance(w.weather,false))continue;
      if(guards.has(t.id)&&draw>=floodChance(w.weather,true)){spared++;continue;}
      b.condition = Math.max(0, b.condition - 6); flooded++; damage(t);
    }
    if(spared)ctx.report?.('environment','The bank holds',`Repairs kept the water out of ${spared} building${spared===1?'':'s'} this month.`);
    if (flooded && doy % 90 === 0) ctx.report?.('environment', 'Low ground floods', `High water damaged ${flooded} building${flooded > 1 ? 's' : ''} on the riverbank and shore.`, 'significant');
  }
}

export function validateGround(w, requireState, int) {
  const roles = w.content.buildings;
  for (const t of w.map.tiles) {
    requireState(int(t.elevation, 0, 9) && (!Object.hasOwn(t, 'ground') || ['sea', 'marsh', 'shore'].includes(t.ground)), 'parcel ground');
    requireState(t.ground !== 'sea' || t.terrain === 'water', 'sea on dry land');
    requireState(t.ground !== 'marsh' || (t.terrain !== 'water' && !t.building), 'built marsh');
    const b = t.building;
    if (b?.type === 'annex') {
      const main = w.map.tiles[b.of], d = roles[main?.building?.type];
      requireState(int(b.of, 0, w.map.tiles.length - 1) && d?.footprint === 2 && main.x <= t.x && t.x <= main.x + 1 && main.y <= t.y && t.y <= main.y + 1 && main.id !== t.id && t.owner === main.owner, 'annex parcel');
    } else requireState(!b || !Object.hasOwn(b, 'of'), 'annex reference');
    if (b && roles[b.type]?.footprint === 2) for (const c of footprint(w, roles[b.type], t).slice(1)) requireState(c.building?.type === 'annex' && c.building.of === t.id, 'large work footprint');
  }
}
