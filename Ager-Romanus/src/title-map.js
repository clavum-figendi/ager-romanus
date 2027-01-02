// Title-screen map of the Roman Mediterranean with campaign pins (presentation only).
// The coast is Natural Earth's (public domain), thinned to the scale of the drawing; the few rivers are traced by hand.
// Equirectangular, corrected for latitude 38°N.
import { ico } from './icons.js';
import { TOWNS } from './towns.js';
import { ATLAS_GEOGRAPHY } from './atlas-data.js';

const LON0 = -8, LON1 = 37, LAT0 = 46.9, LAT1 = 29.9, COS = 0.788, W = 560, K = W / ((LON1 - LON0) * COS), H = Math.round((LAT0 - LAT1) * K);
export const project = (lon, lat) => [(lon - LON0) * COS * K, (LAT0 - lat) * K];
const line = pts => 'M' + pts.map(([lon, lat]) => project(lon, lat).map(v => v.toFixed(1)).join(',')).join('L');
// Keeps the points of a ring that stand more than `tolerance` drawing units off the line between their kept neighbours.
function thin(ring, tolerance) {
  const pts = ring.map(([lon, lat]) => project(lon, lat)), keep = new Uint8Array(pts.length), stack = [[0, pts.length - 1]], limit = tolerance * tolerance;
  keep[0] = keep[pts.length - 1] = 1;
  while (stack.length) {
    const [a, b] = stack.pop(), [ax, ay] = pts[a], dx = pts[b][0] - ax, dy = pts[b][1] - ay, len = dx * dx + dy * dy;
    let far = -1, worst = limit;
    for (let i = a + 1; i < b; i++) {
      const px = pts[i][0] - ax, py = pts[i][1] - ay, t = len ? Math.max(0, Math.min(1, (px * dx + py * dy) / len)) : 0, d = (px - t * dx) ** 2 + (py - t * dy) ** 2;
      if (d > worst) { worst = d; far = i; }
    }
    if (far > 0) { keep[far] = 1; stack.push([a, far], [far, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
let coast = null;
/** The land as one SVG path (built on first use). */
function landPath() {
  if (coast !== null) return coast;
  const parts = [];
  for (const feature of ATLAS_GEOGRAPHY.world.land.features) for (const polygon of feature.geometry.coordinates) {
    const ring = thin(polygon[0], .32);
    if (ring.length > 3) parts.push('M' + ring.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L') + 'Z');
  }
  return coast = parts.join('');
}
const RIVERS = [
  [[12.3, 41.73], [12.45, 41.9], [12.6, 42.3], [12.5, 42.8], [12.3, 43.2]],
  [[12.5, 44.95], [11.5, 45.0], [10.5, 45.05], [9.5, 45.15], [8.0, 45.1], [7.6, 45.0]],
  [[4.83, 43.35], [4.65, 43.9], [4.85, 44.9], [4.83, 45.75], [5.9, 46.2], [6.15, 46.21]],
  [[0.8, 40.72], [0.55, 41.0], [0.3, 41.3], [0.0, 41.55], [-1.0, 41.9], [-2.4, 42.5]],
  [[-6.35, 36.8], [-6.0, 37.4], [-5.0, 37.7], [-4.0, 38.0], [-3.0, 38.0]],
  [[29.6, 45.2], [28.2, 45.3], [27.3, 44.1], [25.0, 43.7], [22.7, 44.5], [20.5, 44.8], [18.9, 45.5], [18.9, 46.9]],
  [[30.4, 31.45], [31.2, 30.1], [31.2, 29.9]], [[31.8, 31.5], [31.2, 30.1]],
];
/** Lake Lemannus, out of which the Rhône runs. */
const LAKE = [[6.15, 46.21], [6.24, 46.38], [6.42, 46.47], [6.6, 46.52], [6.84, 46.46], [6.93, 46.4], [6.7, 46.4], [6.45, 46.36], [6.25, 46.3]];
// Lands, seas and great cities named for bearings: [text, lon, lat].
const LANDS = [['Hispania', -4.2, 40.2], ['Gallia', 0.8, 44.7], ['Africa', 9.4, 35.2], ['Numidia', 3.0, 35.6], ['Illyricum', 18.1, 43.9], ['Macedonia', 22.3, 41.3], ['Asia', 29.3, 38.9], ['Pontus', 34.0, 40.6], ['Aegyptus', 27.2, 30.5], ['Cyrenaica', 22.6, 31.0]];
const SEAS = [['Mare Internum', 18.6, 34.6], ['Pontus Euxinus', 33.2, 43.6], ['Mare Aegaeum', 25.6, 35.6], ['Mare Balearicum', 3.75, 37.28]];
const CITIES = [['Massilia', 5.37, 43.3, 'above'], ['Gades', -6.29, 36.53, 'left'], ['Carthago Nova', -0.98, 37.6, 'left'], ['Syracusae', 15.29, 37.06, 'right'], ['Athenae', 23.72, 37.97, 'right'], ['Byzantium', 28.98, 41.01, 'above'], ['Ephesus', 27.34, 37.94, 'right'], ['Antiochia', 36.16, 36.2, 'left'], ['Alexandria', 29.9, 31.2, 'above'], ['Cyrene', 21.86, 32.82, 'above'], ['Rhodus', 28.22, 36.44, 'below']];

/** Campaign places. `scenarios` are content scenario ids in display order. */
export const PLACES = [
  { id: 'cosa', name: 'Cosa', region: 'Etruria · Tyrrhenian coast', at: [11.29, 42.41], icon: 'fish', scenarios: ['cosa-218'], tags: [['shield', 'Walled hilltop'], ['fish', 'Fishing & salt'], ['landing', 'Coastal trade']] },
  { id: 'ostia', name: 'Ostia', region: 'Latium · mouth of the Tiber', at: [12.29, 41.75], icon: 'forum', scenarios: ['colony', 'harbor', 'wartime-218'], tags: [['landing', 'River harbour'], ['grain', 'Grain for Rome'], ['amphora', 'Salt & trade']] },
  { id: 'fregellae', name: 'Fregellae', region: 'Latium · the Liris crossing', at: [13.538889, 41.536667], icon: 'road', scenarios: ['fregellae-209', 'fregellae-328'], tags: [['road', 'Inland roads'], ['military', 'Allied levies'], ['farm', 'Grain & beans']], label: 'right' },
  { id: 'agyrium', name: 'Agyrium', region: 'Sicily · the grain interior', at: [14.52, 37.65], icon: 'grain', scenarios: ['sicily-agyrium'], tags: [['grain', 'Grain tithe'], ['council', 'Greek civic life'], ['petition', 'Roman governors']], label: 'right' },
  ...Object.entries(TOWNS).filter(([, t]) => t.title).map(([id, t]) => ({ id: t.place, name: t.town, scenarios: [id], ...t.title })),
];
// Where each town's name stands beside its pin on this map, and a small shift (in drawing units) where two pins would touch.
const SETTING = { tarracina: ['left', [-1.6, 3.9]], cosa: ['above', [-1, -1]], ostia: ['left', [-1, 2]], fregellae: ['right', [3.5, -.5]], 'alba-fucens': ['right', [2, -4]], agyrium: ['right'], paestum: ['left', [1, 3.5]], puteoli: ['right', [0, -1.1]], placentia: ['right', [3.5, 1]], brundisium: ['right'], aquileia: ['right'], tarraco: ['left'], carteia: ['below'], narbo: ['left'], corinth: ['below'], carthage: ['above'], palma: ['below'], sinope: ['above'], lugdunum: ['left'], luna: ['right', [0, -3]], copia: ['below right', [4, -.5]], turris: ['below', [0, 2]], buthrotum: ['right'], aleria: ['left', [-1, -4]], equestris: ['below right', [-4, 2]], muranum: ['left', [-2.6, 3.6]] };

export const PITCH = {
  colony: 'Govern the mouth of the Tiber. Feed the colony, build its streets and win another year in office.',
  harbor: 'Rome’s river harbour: ships, salt marshes and grain for the city.',
  'wartime-218': 'Hannibal crosses the Alps. Keep Ostia fed and loyal through the storm.',
  'sicily-agyrium': 'A Sicilian grain town under a greedy governor. Pay the tithe, protect your farmers.',
  'cosa-218': 'A walled hilltop colony above the Tyrrhenian sea. Fish, salt and coastal trade.',
  'fregellae-328': 'A Latin colony planted on disputed land. Lay out a town and defend the crossing before war reaches the Liris.',
  'fregellae-209': 'The Liris crossing, loyal while twelve colonies refuse Rome. Roads, levies and harvests.',
  ...Object.fromEntries(Object.entries(TOWNS).filter(([, t]) => t.title).map(([id, t]) => [id, t.title.blurb])),
  'generated-colony': 'A town that never was: a new colony or an old one, a post in Spain, a Greek city of Sicily. You choose the kind and the year. The land is drawn from the world seed.',
};

export const placeOf = scenario => PLACES.find(p => p.scenarios.includes(scenario)) || null;

/** A close crop of the map around one town, for small cards. */
export function titleMapCrop(placeId, w = 176, h = 99) {
  const p = PLACES.find(x => x.id === placeId), [x, y] = p ? pinAt(p) : project(12.48, 41.89);
  return titleMapSVG(placeId, true).replace(`viewBox="0 0 ${W} ${H}"`, `viewBox="${(x - w / 2).toFixed(1)} ${(y - h / 2).toFixed(1)} ${w} ${h}" preserveAspectRatio="xMidYMid slice"`);
}
// Label offsets from a pin or a city mark: [x, y, anchor], scaled by the mark's radius.
const LABEL = { left: [-1.5, .55, 'end'], right: [1.5, .55, 'start'], below: [0, 2.7, 'middle'], above: [0, -1.6, 'middle'], 'below left': [.6, 2.7, 'end'], 'below right': [-.6, 2.7, 'start'] };
const labelAt = (side, r) => { const [x, y, anchor] = LABEL[side] ?? LABEL.right; return `x="${(x * r).toFixed(1)}" y="${(y * r).toFixed(1)}" text-anchor="${anchor}"`; };
const pinAt = p => { const [x, y] = project(...p.at), [dx, dy] = SETTING[p.id]?.[1] ?? [0, 0]; return [x + dx, y + dy]; };
const named = (list, cls) => list.map(([text, lon, lat]) => { const [x, y] = project(lon, lat); return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" class="${cls}">${text}</text>`; }).join('');
export function titleMapSVG(selectedPlace, thumbnail = false) {
  const [rx, ry] = project(12.48, 41.89), land = landPath();
  // The chosen town is drawn last, over its neighbours.
  const pins = [...PLACES].sort((a, b) => (a.id === selectedPlace) - (b.id === selectedPlace)).map(p => {
    const [x, y] = pinAt(p), on = p.id === selectedPlace, r = on ? 9 : 5.6;
    if (thumbnail) return `<g class="pin ${on ? 'on' : ''}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})"><circle r="${on ? 6 : 2.5}" class="pin-disc"/><circle r="${on ? 2.5 : 1}" class="pin-dot"/></g>`;
    return `<g class="pin ${on ? 'on' : ''}" data-place="${p.id}" data-scenarios="${p.scenarios.join(' ')}" role="button" tabindex="0" aria-label="${p.name}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})"><circle r="9" class="pin-reach"/><circle r="${r}" class="pin-disc"/>${on ? `<g transform="translate(-6.15,-6.15) scale(.256)">${ico(p.icon, 48).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>` : '<circle r="1.9" class="pin-dot"/>'}<text ${labelAt(SETTING[p.id]?.[0] ?? p.label, r)} class="pin-label">${p.name}</text></g>`;
  }).join('');
  const cities = CITIES.map(([name, lon, lat, side]) => { const [x, y] = project(lon, lat); return `<g class="city" transform="translate(${x.toFixed(1)},${y.toFixed(1)})"><rect x="-1.4" y="-1.4" width="2.8" height="2.8"/><text ${labelAt(side, 3.2)}>${name}</text></g>`; }).join('');
  const prefix = thumbnail ? 'region-' : '';
  return `<svg class="title-map" viewBox="0 0 ${W} ${H}" ${thumbnail ? 'aria-hidden="true" focusable="false"' : 'role="group" aria-label="Map of the Roman Mediterranean: choose a town"'}>
  <defs><pattern id="${prefix}hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="6" class="hatch"/></pattern>
  <radialGradient id="${prefix}sea" cx="45%" cy="55%" r="75%"><stop offset="0" stop-color="#2f6aa8" stop-opacity=".55"/><stop offset="1" stop-color="#1b3a5c" stop-opacity=".75"/></radialGradient></defs>
  <rect width="${W}" height="${H}" rx="14" fill="url(#${prefix}sea)" pointer-events="none"/><clipPath id="${prefix}mapclip"><rect width="${W}" height="${H}" rx="14"/></clipPath><g clip-path="url(#${prefix}mapclip)">
  <g class="waves">${Array.from({ length: 14 }, (_, i) => `<path d="M${(70 + i * 149 % 420)},${(128 + i * 53 % 110)} q5,-3 10,0 t10,0"/>`).join('')}</g>
  <path d="${land}" class="land-edge"/><path d="${land}" class="land"/><path d="${land}" class="land-hatch"/>
  ${RIVERS.map(r => `<path d="${line(r)}" class="river"/>`).join('')}<path d="${line(LAKE)}Z" class="river lake"/>
  ${thumbnail ? '' : named(LANDS, 'land-label') + named(SEAS, 'sea-label') + cities}
  <g class="roma" transform="translate(${rx.toFixed(1)},${ry.toFixed(1)})"><path d="M0,-4 1.2,-1.2 4,-1.2 1.8,.6 2.6,3.6 0,1.8 -2.6,3.6 -1.8,.6 -4,-1.2 -1.2,-1.2Z"/><title>Roma</title></g>
  </g>${pins}</svg>`;
}
