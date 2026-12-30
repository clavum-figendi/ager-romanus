// The land round every real town as the 3D world shows it: node tools/build-landforms.mjs [--preview dir] [place …]
// With places named, only their sheets are drawn again and the others stay as they are.
//
// The rules know a town and its fields as a map of 96 by 96 parcels, which stands for several kilometres of country drawn
// closer together. This finds, for each town, by how much and round which point the measured country has to be drawn
// together for its coast to meet the coast of that map, and writes the measured relief out to the horizon in the parcels
// of the scene. Near the town a parcel stands for `k` metres; farther off for more, so that whatever is seen from the
// walls on a clear day stands on the horizon at its true bearing. Heights keep the angle at which they are seen, times LIFT.
//
// Sources: the relief sheets of tools/colony-relief.py (Mapzen Terrain Tiles) and tools/gazetteer-relief.py (GeoNames), Natural Earth coasts, ancient-coast.js.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { startCampaign, scenarios } from './start-campaign.mjs';
import { measuredRelief } from '../src/colony-relief.js';
import { terrainElevation } from '../src/regional-geography.js';
import { landBetween } from '../src/hinterland-geo.js';
import { ancientWater, inRing } from '../src/ancient-coast.js';
import { placeForWorld } from '../src/atlas-data.js';
import { distances } from '../src/landform.js';

/** How much steeper the country is drawn than it is; parcels at which distances begin to be drawn together; heights are stored in this part of a parcel. */
const LIFT = 1.75, GATHER = 330, UNIT = 500;
const NEAR = { reach: 160, n: 257 }, FAR = { reach: 1100, n: 257 };
/** Metres above the sea of the water nearest the town, where that is not the sea. */
const LEVEL = { fregellae: 74, agyrium: 420, 'alba-fucens': 667, placentia: 44, lugdunum: 163, equestris: 370, muranum: 540 };
/** The Fucine lake, drained in the nineteenth century, stood at about 667 metres in the basin below Alba. */
const FUCINUS = [[13.40, 42.05], [13.47, 42.075], [13.56, 42.06], [13.66, 42.02], [13.68, 41.95], [13.60, 41.91], [13.48, 41.94], [13.40, 41.99]];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Height and water of the measured country round a place, by metres east and south of it. */
function country(place) {
  const near = measuredRelief(place.id), far = measuredRelief(place.id, true), east = 111320 * Math.cos(place.lat * Math.PI / 180);
  const height = (lon, lat) => near?.sample(lon, lat) ?? far?.sample(lon, lat) ?? terrainElevation(lon, lat) ?? 0;
  const bands = new Map(), dry = (lon, lat) => { const b = Math.floor(lat * 10); if (!bands.has(b)) bands.set(b, landBetween(b / 10, (b + 1) / 10)); return bands.get(b)(lon, lat); };
  const at = (x, z) => [place.lon + x / east, place.lat - z / 111320];
  /** Coasts of the outline are drawn with a broad pen: within `slack` metres of its sea the fine relief decides. */
  const slack = 750, ring = [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]];
  const wet = (x, z) => {
    const [lon, lat] = at(x, z);
    if (ancientWater(lon, lat)) return true;
    if (place.id === 'alba-fucens') return inRing(lon, lat, FUCINUS) && height(lon, lat) < 667;
    const h = height(lon, lat), sea = !dry(lon, lat), fine = near?.sample(lon, lat) != null;
    if (sea) return h < (fine ? 3 : 25);
    return fine && h <= .6 && ring.some(([i, j]) => !dry(...at(x + i * slack, z + j * slack)));
  };
  return { wet, height: (x, z) => height(...at(x, z)) };
}

/** The scale (metres to a parcel) and the shift (parcels) at which the measured sea lies best over the sea of the map. */
function fit(map, land, centre) {
  const { width: w, tiles } = map, STEP = 2, water = distances(w, w, i => tiles[i].terrain !== 'water');
  const points = [];
  for (let y = 1; y < w; y += STEP) for (let x = 1; x < w; x += STEP) points.push([x, y, water[y * w + x] >= 1.6]);
  if (points.filter(p => p[2]).length < 40) return { k: 50, dx: 0, dz: 0, overlap: null };
  let best = null;
  const memo = new Map(), sea = (x, z) => { const i = Math.round(x / 60), j = Math.round(z / 60), key = i * 4096 + j; if (!memo.has(key)) memo.set(key, land.wet(i * 60, j * 60)); return memo.get(key); };
  for (let k = 26; k <= 110; k += 6) for (let dx = -9; dx <= 9; dx += 3) for (let dz = -9; dz <= 9; dz += 3) {
    let both = 0, either = 0;
    for (const [x, y, wet] of points) { const real = sea((x - centre.x + dx) * k, (y - centre.y + dz) * k); if (real && wet) both++; if (real || wet) either++; }
    const overlap = both / Math.max(1, either), score = overlap - .0011 * Math.abs(k - 50) - .006 * Math.hypot(dx, dz) - (sea(dx * k, dz * k) ? 1 : 0);
    if (!best || score > best.score) best = { k, dx, dz, overlap: Math.round(overlap * 100) / 100, score };
  }
  delete best.score; return best;
}

function sheet(land, { k, dx, dz }, { reach, n }, level) {
  const step = 2 * reach / (n - 1), raw = new Float32Array(n * n), wet = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = -reach + i * step, z = -reach + j * step, r = Math.hypot(x, z), gather = 1 + (r / GATHER) ** 2, metres = k * gather;
    const X = (x + dx) * metres, Z = (z + dz) * metres, at = j * n + i;
    wet[at] = land.wet(X, Z) ? 1 : 0;
    raw[at] = Math.max(0, land.height(X, Z) - level) * LIFT / metres;
  }
  const inland = distances(n, n, i => wet[i]), out = distances(n, n, i => !wet[i]), stored = new Int16Array(n * n);
  for (let i = 0; i < raw.length; i++) {
    const h = wet[i] ? -Math.min(3, .04 + .05 * out[i] * step) : Math.max(raw[i], .03 + .012 * Math.min(8, inland[i] * step));
    stored[i] = clamp(Math.round(h * UNIT), -32768, 32767);
  }
  return stored;
}
const packed = heights => { const d = new Int16Array(heights.length); for (let i = 0, last = 0; i < heights.length; i++) { d[i] = heights[i] - last; last = heights[i]; } return deflateSync(Buffer.from(d.buffer), { level: 9 }).toString('base64'); };

export async function buildLandforms({ preview = null, only = [] } = {}) {
  const file = fileURLToPath(new URL('../content/geography/landforms.js', import.meta.url)), lines = new Map(), seen = new Set();
  if (only.length) for (const [line, id] of (await readFile(file, 'utf8')).matchAll(/^ "([a-z-]+)":\[.*?\](?=,?$)/gm)) lines.set(id, line);
  for (const scenario of scenarios) {
    const w = startCampaign(scenario, { seed: 240 }), place = placeForWorld(w);
    if (!place || seen.has(place.id) || scenario === 'generated-colony' || !Number.isFinite(place.lon) || only.length && !only.includes(place.id)) continue; seen.add(place.id);
    const forum = w.map.tiles.find(t => t.building?.type === 'forum'), centre = { x: forum.x + .5, y: forum.y + .5 };
    const land = country(place), fitted = fit(w.map, land, centre), level = LEVEL[place.id] ?? 0;
    const near = sheet(land, fitted, NEAR, level), far = sheet(land, fitted, FAR, level);
    lines.set(place.id, ` ${JSON.stringify(place.id)}:[${JSON.stringify([fitted.k, fitted.dx, fitted.dz, level])},"${packed(near)}","${packed(far)}"]`);
    console.log(place.id.padEnd(12), `${fitted.k} m to a parcel, shifted ${fitted.dx}, ${fitted.dz}; seas overlap ${fitted.overlap ?? '(inland)'}; highest ${(Math.max(...near) / UNIT).toFixed(1)} near, ${(Math.max(...far) / UNIT).toFixed(1)} far`);
    if (preview) { await mkdir(preview, { recursive: true }); await writeFile(resolve(preview, `${place.id}.json`), JSON.stringify({ near: [...near], far: [...far], centre, tiles: w.map.tiles.map(t => t.building ? 6 : t.road ? 5 : { water: 0, grass: 1, field: 2, forest: 3, hill: 4 }[t.terrain] ?? 7).join('') })); }
  }
  await writeFile(file, `// The country round each town out to the horizon, in parcels of the scene · tools/build-landforms.mjs\nexport const SHEETS=Object.freeze({unit:${UNIT},near:${JSON.stringify(NEAR)},far:${JSON.stringify(FAR)}});\nexport default {\n${[...lines.values()].join(',\n')}\n};\n`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) { const args = process.argv.slice(2), i = args.indexOf('--preview'), [, preview = null] = i < 0 ? [] : args.splice(i, 2); await buildLandforms({ preview, only: args }); }
