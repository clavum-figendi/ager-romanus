import { complete, inTurns } from './scene-preparation.js';
import {TERRITORY_LAND} from './atlas-data.js';
import {measuredRelief} from './colony-relief.js';
// Georeferenced countryside: a 9 × 7 km window around the real town, with land, ancient waters,
// relief, rivers and roads from the atlas data. Allotments are laid on a centuriation grid of
// 20 × 20 actus (about 710 m) on open, low ground; Greek Agyrium keeps irregular fields.
// The grid and the allotments are illustrative: they show how the ager was organised, not the
// surveyed limits of any recorded estate.
import { placeForWorld } from './atlas-data.js';
import { REGIONAL_BOUNDS, terrainElevation } from './regional-geography.js';
import { romanRoads } from './roman-roads.js';
import { FRONTIER_REGIONS } from './frontier-region.js';
import { PLACE_COORDINATES } from './settlement-catalog.js';
import { profileElevation } from './cartography.js';
import { ancientWater, marshAt, ANCIENT_RIVERS } from './ancient-coast.js';
import { noise } from './scene-model.js';

export const RURAL_WIDTH = 1800, RURAL_HEIGHT = 1360, METRES_PER_PX = 5, CENTURIA_M = 710;
const LAND = TERRITORY_LAND.flatMap(f => f.geometry.type === 'Polygon' ? f.geometry.coordinates : f.geometry.coordinates.flat());
/**
 * Dry land between two latitudes. Land polygons do not overlap and their holes lie inside them, so a point is on land
 * when a ray from it crosses an odd number of ring edges; only the edges that span the band can be crossed.
 */
export function landBetween(south, north) {
  const edges = [];
  for (const ring of LAND) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (Math.max(yi, yj) >= south && Math.min(yi, yj) <= north) edges.push(xi, yi, xj, yj);
  }
  return (lon, lat) => {
    if (lat < south || lat > north) return landBetween(lat, lat)(lon, lat);
    let inside = false;
    for (let k = 0; k < edges.length; k += 4) {
      const xi = edges[k], yi = edges[k + 1], xj = edges[k + 2], yj = edges[k + 3];
      if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside && !ancientWater(lon, lat);
  };
}
/**
 * The same test for the middle of every cell of a grid, row by row from its north-western corner: 1 on dry land. Along a row the
 * land begins and ends only where a ring edge crosses it, so each edge is looked at once and not once for each cell.
 */
export function landGrid(west, north, cell, cols, rows) {
  const dry = new Uint8Array(cols * rows), shores = Array.from({ length: rows }, () => []), row = lat => Math.floor((north - lat) / cell - .5);
  for (const ring of LAND) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j], last = Math.min(rows - 1, row(Math.min(yi, yj)));
    for (let r = Math.max(0, row(Math.max(yi, yj)) + 1); r <= last; r++) shores[r].push((xj - xi) * (north - (r + .5) * cell - yi) / (yj - yi) + xi);
  }
  for (const [r, shore] of shores.entries()) {
    shore.sort((a, b) => a - b);
    for (let k = 0; k < shore.length; k += 2) for (let c = Math.max(0, Math.ceil((shore[k] - west) / cell - .5)); c < cols && west + (c + .5) * cell < shore[k + 1]; c++) if (!ancientWater(west + (c + .5) * cell, north - (r + .5) * cell)) dry[r * cols + c] = 1;
  }
  return dry;
}

// Reserve complete groups of five. On a headland a simple list of the
// closest plots can split a hamlet between opposite sides of a bay.
function* groupPlots(candidates, want, cell, town, dry) {
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const anchors=[];
  for(const c of candidates) for(const [dx,dy] of [[-1,-1],[-1,1],[1,-1],[1,1]]){
    const a={x:c.x+dx*cell/2,y:c.y+dy*cell/2};
    if(distance(a,town)<cell*1.35 || a.x<55 || a.y<50 || a.x>RURAL_WIDTH-55 || a.y>RURAL_HEIGHT-50)continue;
    if(anchors.some(b=>distance(a,b)<1)||!dry(a.x,a.y))continue;
    anchors.push(a);
  }
  const groups=[];
  // Order each neighbourhood only once. Removing taken plots from the
  // ordered list preserves the score and the original stable tie breaks.
  const around = new Map(), taken = new Set();
  for (const a of anchors) {
    yield;
    around.set(a, candidates.map(c => ({ c, d: distance(a,c) }))
      .filter(x => x.d < 3.8*cell)
      .sort((b,c) => b.d-c.d || b.c.score-c.c.score).map(x => x.c));
  }
  for(let i=0;i<want;i+=5){
    const count=Math.min(5,want-i);
    let best=null,score=Infinity;
    for(const a of anchors){
      if(groups.some(g=>distance(g.anchor,a)<cell))continue;
      const near=[];
      for (const c of around.get(a)) if (!taken.has(c)) {
        near.push(c);
        if (near.length === count) break;
      }
      if(near.length<count)continue;
      const cost=near.reduce((v,c)=>v+c.score+distance(a,c)*1.6,0);
      if(cost<score){score=cost;best={anchor:a,plots:near};}
    }
    if(!best)return null;
    groups.push(best);for(const c of best.plots)taken.add(c);
  }
  return groups;
}
const cache = new Map();
/** The town's rural window, or null for places without real coordinates. */
export function ruralGeography(w) { return complete(placePlots(w)); }
export function prepareCountry(w, current) { return inTurns(placePlots(w), current); }
function* placePlots(w) {
  const place = placeForWorld(w);
  if (!place || w.options?.scenario === 'generated-colony' || !Number.isFinite(place.lon)) return null;
  const year=(w.startYearBCE??240)-Math.floor((w.day??0)/360);
  const corridors=romanRoads(year);
  const key=JSON.stringify([place.id,w.options.scenario,w.estates?.length??20,corridors.map(r=>[r.id,r.lines.length]),w.neighbors?.map(n=>n.name)]);
  if (cache.has(key)) return cache.get(key);
  if(cache.size>=64)cache.delete(cache.keys().next().value);
  const cos = Math.cos(place.lat * Math.PI / 180), latSpan = RURAL_HEIGHT * METRES_PER_PX / 111320, lonSpan = RURAL_WIDTH * METRES_PER_PX / (111320 * cos);
  const bounds = [place.lon - lonSpan / 2, place.lat - latSpan / 2, place.lon + lonSpan / 2, place.lat + latSpan / 2];
  const project = (lon, lat) => [(lon - bounds[0]) / lonSpan * RURAL_WIDTH, (bounds[3] - lat) / latSpan * RURAL_HEIGHT];
  const unproject = (x, y) => [bounds[0] + x / RURAL_WIDTH * lonSpan, bounds[3] - y / RURAL_HEIGHT * latSpan];
  const [W0, S0, E0, N0] = REGIONAL_BOUNDS, latium = place.lon > W0 && place.lon < E0 && place.lat > S0 && place.lat < N0;
  const profile = FRONTIER_REGIONS[place.id], hills = profile ? profileElevation(profile) : null;
  const sheet=measuredRelief(place.id);
  const contourStep=sheet&&sheet.max-sheet.min>350?50:sheet&&sheet.max-sheet.min>150?25:10;
  const elevation = (lon, lat, coastKm = 12) => sheet?.sample(lon,lat) ?? (latium ? Math.max(0, terrainElevation(lon, lat) ?? 0) : hills ? hills(lon, lat, coastKm) : 40);
  const onLand = landBetween(bounds[1] - latSpan, bounds[3] + latSpan);
  const town = { x: RURAL_WIDTH / 2, y: RURAL_HEIGHT / 2, name: place.name, elevation: elevation(place.lon, place.lat) };
  const irregular = place.id === 'agyrium', cell = CENTURIA_M / METRES_PER_PX;
  // At Ostia the reconstructed mouth replaces the modern lower Tiber.
  // Reserve its channel before placing plots, including the spaces between
  // corner probes. One model pixel represents five metres.
  const delta=place.id==='ostia', banks=[];
  // Clip before sampling. Long segments may cross the whole sheet
  // without a single vertex in it.
  function segments(line){
    const out=[];
    for(let i=1;i<line.length;i++){
      const [x,y]=line[i-1],[u,v]=line[i];
      let lo=0,hi=1;
      for(const [a,d,max] of [[x,u-x,RURAL_WIDTH],[y,v-y,RURAL_HEIGHT]]){
        if(!d){if(a< -100||a>max+100)hi=-1;continue;}
        const t=(-100-a)/d,r=(max+100-a)/d;
        lo=Math.max(lo,Math.min(t,r));hi=Math.min(hi,Math.max(t,r));
      }
      if(hi<=lo)continue;
      const at=t=>[x+(u-x)*t,y+(v-y)*t];
      if(lo===0&&out.at(-1)?.at(-1)===line[i-1])out.at(-1).push(hi===1?line[i]:at(hi));
      else out.push([at(lo),hi===1?line[i]:at(hi)]);
    }
    return out;
  }
  const lines=delta?ANCIENT_RIVERS.map(r=>r.line):profile?.rivers??[];
  const channels=lines.map(r=>r.map(p=>project(...p))).flatMap(segments);
  for(const points of channels){
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],[u,v]=points[i],steps=Math.ceil(Math.hypot(u-x,v-y)/4);
      for(let j=0;j<=steps;j++)banks.push([x+(u-x)*j/steps,y+(v-y)*j/steps]);
    }
  }
  const bank=(x,y,r)=>banks.some(([u,v])=>Math.abs(x-u)<r+12&&Math.abs(y-v)<r+12);
  const ok = (x, y) => { const [lon, lat] = unproject(x, y); return onLand(lon, lat) && !marshAt(lon, lat) && !bank(x,y,0); };
  // Candidate allotments: grid cells (or jittered points) on dry land, near the town, away from steep or high ground.
  // Move the entire survey grid on narrow coasts instead of filling the last
  // holdings with partial sea cells. Preserve the spacing and the town anchor.
  const want = w.estates?.length ?? 20, candidates = [];
  const offsets = [0,1,-1,2,-2,3,-3,4].map(n=>n*cell/8);
  const shifts = offsets.flatMap(dx=>offsets.map(dy=>[dx,dy]));
  let gridShift, groups;
  for (const shift of shifts) {
    gridShift = shift;
    candidates.length = 0;
    for (let j = -5; j <= 5; j++) for (let i = -7; i <= 7; i++) {
      yield;
      const jitter = irregular ? [(noise(i + 40, j + 40) - .5) * cell * .5, (noise(j + 80, i + 80) - .5) * cell * .5] : [0, 0];
      const x = town.x + (i + .5) * cell + shift[0] + jitter[0], y = town.y + (j + .5) * cell + shift[1] + jitter[1], d = Math.hypot(x - town.x, y - town.y);
      const h = cell / 2 - 6;
      if (d < cell * 1.2 || x < h || y < h || x > RURAL_WIDTH - h || y > RURAL_HEIGHT - h || !ok(x, y) || bank(x,y,h)) continue;
      if (![[-h,-h],[h,-h],[h,h],[-h,h],[0,-h],[0,h],[-h,0],[h,0]].every(([dx,dy])=>ok(x+dx,y+dy))) continue;
      const [lon, lat] = unproject(x, y), e = elevation(lon, lat), slope = Math.max(...[[h,0],[-h,0],[0,h],[0,-h]].map(([dx,dy])=>Math.abs(elevation(...unproject(x+dx,y+dy))-e)));
      candidates.push({ x, y, score: d + Math.max(0, e - town.elevation - 60) * 2.2 + slope * 6 });
    }
    if(candidates.length<want)continue;
    groups=yield* groupPlots(candidates,want,cell,town,ok);
    if(groups)break;
  }
  // Unknown places without room for all their plots use the authored
  // countryside rather than showing wet fields or dropping real holdings.
  if(!groups){cache.set(key,null);return null;}
  const cells = groups.flatMap(({plots})=>plots).map(({ x, y }) => ({ x, y, polygon: irregular ? null : [[x - cell / 2 + 6, y - cell / 2 + 6], [x + cell / 2 - 6, y - cell / 2 + 6], [x + cell / 2 - 6, y + cell / 2 - 6], [x - cell / 2 + 6, y + cell / 2 - 6]] }));
  if (irregular) for (const c of cells) {
    let polygon = Array.from({ length: 10 }, (_, k) => { const a = k / 10 * Math.PI * 2, r = cell * (.62 + noise(Math.round(c.x), k) * .18); return [c.x + Math.cos(a) * r, c.y + Math.sin(a) * r]; });
    for (const o of cells) {
      if (o === c) continue;
      const nx = o.x - c.x, ny = o.y - c.y, k = (o.x ** 2 + o.y ** 2 - c.x ** 2 - c.y ** 2) / 2, next = [];
      for (let i = 0; i < polygon.length; i++) { const a = polygon[i], b = polygon[(i + 1) % polygon.length], da = a[0] * nx + a[1] * ny - k, db = b[0] * nx + b[1] * ny - k; if (da <= 0) next.push(a); if ((da <= 0) !== (db <= 0)) { const t = da / (da - db); next.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); } }
      polygon = next;
    }
    c.polygon = polygon;
  }
  // Lines drawn over the land only: rivers, roads and tracks are split where they leave it.
  const landRuns = line => { const runs = []; let run = [];
    for (let i = 0; i < line.length; i++) { const steps = i ? Math.max(1, Math.ceil(Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]) / 14)) : 1;
      for (let k = i ? 1 : 0; k <= steps; k++) { const t = i ? k / steps : 0, p = i ? [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t] : line[0], [lon, lat] = unproject(...p);
        if (onLand(lon, lat)) run.push(p); else { if (run.length > 1) runs.push(run); run = []; } } }
    if (run.length > 1) runs.push(run); return runs; };
  // The named Roman roads that cross the window (roman-roads.js), and tracks towards the neighbours.
  const named = corridors.map(road => ({ road, runs: road.lines.map(line => line.map(([lon, lat]) => project(lon, lat))).flatMap(segments).flatMap(landRuns) })).filter(r => r.runs.length), roads = named.flatMap(r => r.runs);
  const tracks = (w.neighbors ?? []).map(n => PLACE_COORDINATES[n.name]).filter(Boolean).map(([lon, lat]) => {
    const [x, y] = project(lon, lat), a = Math.atan2(y - town.y, x - town.x), r = Math.hypot(RURAL_WIDTH, RURAL_HEIGHT);
    return [[town.x, town.y], [town.x + Math.cos(a) * r * .25 + Math.sin(a) * 24, town.y + Math.sin(a) * r * .25 - Math.cos(a) * 24], [town.x + Math.cos(a) * r, town.y + Math.sin(a) * r]];
  }).flatMap(landRuns);
  const rivers = channels.flatMap(landRuns);
  const sanctuary = [1.5, 2.2, 3].flatMap(r => Array.from({ length: 12 }, (_, k) => ({ x: town.x + Math.cos(k * Math.PI / 6 + .3) * r * cell, y: town.y + Math.sin(k * Math.PI / 6 + .3) * r * cell }))).find(p => ok(p.x, p.y) && !cells.some(c => Math.hypot(c.x - p.x, c.y - p.y) < cell * .6)) ?? { x: town.x, y: town.y + cell * 1.2 };
  // The compass bearing from the town towards each neighbour, for anything that comes or goes by that road.
  const bearings = (w.neighbors ?? []).map((n, i) => { const at = PLACE_COORDINATES[n.name]; if (!at) return i * Math.PI / 2 + Math.PI / 4; const [x, y] = project(...at); return Math.atan2(y - town.y, x - town.x); });
  const geo = { place, bounds, cos, project, unproject, elevation, onLand, town, cell, gridShift, anchors:groups.map(g=>g.anchor), irregular, cells, roads, named, tracks, bearings, rivers, sanctuary, inDem:!!sheet||latium, contourStep, profile };
  cache.set(key, geo);
  return geo;
}