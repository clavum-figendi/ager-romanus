// Title-screen map of Roman Italy with campaign pins (presentation only).
// Coastlines are a deliberately simplified hand-traced outline (about 0.1° accuracy),
// drawn in an equirectangular projection corrected for latitude 42°N.
import { ico } from './icons.js';
import { TOWNS } from './towns.js';

const LON0 = 7.9, LAT0 = 46.15, K = 37.5, COS = 0.743, W = 300, H = 366;
export const project = (lon, lat) => [((lon - LON0) * COS * K), ((LAT0 - lat) * K)];
const path = pts => 'M' + pts.map(([lon, lat]) => project(lon, lat).map(v => v.toFixed(1)).join(',')).join('L') + 'Z';

const ITALY = [[7.5, 43.8], [8.2, 44.0], [8.9, 44.4], [9.8, 44.1], [10.2, 43.9], [10.3, 43.5], [10.5, 42.95], [11.1, 42.55], [11.2, 42.4], [11.8, 42.1], [12.3, 41.73], [12.6, 41.45], [13.05, 41.22], [13.57, 41.21], [14.05, 40.95], [14.25, 40.83], [14.35, 40.6], [14.8, 40.65], [15.0, 40.35], [15.3, 40.03], [15.6, 40.07], [15.8, 39.6], [16.1, 39.1], [16.15, 38.73], [15.85, 38.62], [15.7, 38.25], [15.65, 38.0], [16.05, 37.93], [16.5, 38.4], [17.15, 39.0], [17.1, 39.4], [16.5, 39.75], [17.2, 40.47], [17.98, 40.05], [18.36, 39.8], [18.5, 40.15], [17.95, 40.64], [16.87, 41.12], [15.9, 41.63], [16.18, 41.9], [15.5, 41.92], [15.0, 42.0], [14.2, 42.47], [13.5, 43.62], [12.57, 44.06], [12.3, 44.4], [12.5, 44.95], [12.35, 45.43], [13.1, 45.75], [13.77, 45.65], [13.7, 46.5], [12.5, 46.7], [10.5, 46.9], [9.0, 46.4], [7.0, 45.9], [6.6, 45.1], [7.0, 44.2]];
const SICILY = [[15.55, 38.2], [15.65, 38.27], [15.25, 38.25], [14.0, 38.04], [13.36, 38.13], [12.73, 38.18], [12.5, 38.0], [12.43, 37.8], [12.6, 37.65], [13.08, 37.5], [13.58, 37.28], [14.25, 37.06], [15.1, 36.68], [15.29, 37.07], [15.22, 37.25], [15.09, 37.5], [15.29, 37.85]];
const SARDINIA = [[9.2, 41.25], [9.8, 40.9], [9.65, 40.0], [9.6, 39.2], [9.1, 39.2], [8.4, 38.9], [8.4, 39.9], [8.2, 40.6], [8.4, 41.0]];
const CORSICA = [[9.4, 43.0], [9.55, 42.6], [9.4, 41.4], [9.1, 41.4], [8.6, 41.9], [8.7, 42.6], [9.3, 43.0]];
const RIVERS = [[[12.3, 41.73], [12.45, 41.9], [12.6, 42.3], [12.5, 42.8], [12.3, 43.2]], [[13.8, 41.25], [13.6, 41.5], [13.53, 41.55], [13.5, 41.7], [13.6, 41.9]], [[12.5, 44.95], [11.5, 45.0], [10.5, 45.05], [9.5, 45.15], [8.0, 45.1], [7.6, 45.0]]];
// Hispania and the coast of Gaul lie off the frame: they are drawn in an inset in the open sea south of Sardinia.
const INSET = { x: 6, y: 284, w: 76, h: 74, lon: [-6.5, 3.6], lat: [35.6, 43.5] };
const insetProject = (lon, lat) => [INSET.x + (lon - INSET.lon[0]) / (INSET.lon[1] - INSET.lon[0]) * INSET.w, INSET.y + (INSET.lat[1] - lat) / (INSET.lat[1] - INSET.lat[0]) * INSET.h];
const HISPANIA = [[-6.5, 43.5], [3.6, 43.5], [3.47, 43.28], [3.1, 43.1], [3.05, 42.9], [3.13, 42.52], [3.3, 42.3], [3.2, 41.9], [2.8, 41.65], [2.2, 41.35], [1.6, 41.2], [1.25, 41.11], [0.9, 41.0], [0.85, 40.7], [0.5, 40.5], [0, 39.95], [-0.3, 39.45], [0.2, 38.75], [-0.5, 38.3], [-0.95, 37.6], [-2.2, 36.72], [-4.4, 36.7], [-5.35, 36.12], [-5.6, 36.0], [-6.3, 36.5], [-6.5, 36.8]];
const AFRICA = [[-5.95, 35.6], [-5.93, 35.78], [-5.6, 35.83], [-5.35, 35.92], [-5.25, 35.7], [-5.2, 35.6]];
const IBERUS = [[-1.0, 41.9], [0.0, 41.55], [0.3, 41.3], [0.55, 41.0], [0.8, 40.72]];
const ipath = (pts, close = true) => 'M' + pts.map(p => insetProject(...p).map(v => v.toFixed(1)).join(',')).join('L') + (close ? 'Z' : '');
const line = pts => 'M' + pts.map(([lon, lat]) => project(lon, lat).map(v => v.toFixed(1)).join(',')).join('L');

/** Campaign places. `scenarios` are content scenario ids in display order. */
export const PLACES = [
  { id: 'cosa', name: 'Cosa', region: 'Etruria · Tyrrhenian coast', at: [11.29, 42.41], icon: 'fish', scenarios: ['cosa-218'], tags: [['shield', 'Walled hilltop'], ['fish', 'Fishing & salt'], ['landing', 'Coastal trade']] },
  { id: 'ostia', name: 'Ostia', region: 'Latium · mouth of the Tiber', at: [12.29, 41.75], icon: 'forum', scenarios: ['colony', 'harbor', 'wartime-218'], tags: [['landing', 'River harbour'], ['grain', 'Grain for Rome'], ['amphora', 'Salt & trade']] },
  { id: 'fregellae', name: 'Fregellae', region: 'Latium · the Liris crossing', at: [13.53, 41.55], icon: 'road', scenarios: ['fregellae-209'], tags: [['road', 'Inland roads'], ['military', 'Allied levies'], ['farm', 'Grain & beans']], label: 'right' },
  { id: 'agyrium', name: 'Agyrium', region: 'Sicily · the grain interior', at: [14.52, 37.65], icon: 'grain', scenarios: ['sicily-agyrium'], tags: [['grain', 'Grain tithe'], ['council', 'Greek civic life'], ['petition', 'Roman governors']], label: 'right' },
  ...Object.entries(TOWNS).filter(([, t]) => t.title).map(([id, t]) => ({ id: t.place, name: t.town, scenarios: [id], ...t.title })),
];

export const PITCH = {
  colony: 'A young colony at the mouth of the Tiber. Feed it, build it, keep it.',
  harbor: 'Rome’s river harbour: ships, salt marshes and grain for the city.',
  'wartime-218': 'Hannibal crosses the Alps. Keep Ostia fed and loyal through the storm.',
  'sicily-agyrium': 'A Sicilian grain town under a greedy governor. Pay the tithe, protect your farmers.',
  'cosa-218': 'A walled hilltop colony above the Tyrrhenian sea. Fish, salt and coastal trade.',
  'fregellae-209': 'The Liris crossing, loyal while twelve colonies refuse Rome. Roads, levies and harvests.',
  ...Object.fromEntries(Object.entries(TOWNS).filter(([, t]) => t.title).map(([id, t]) => [id, t.title.blurb])),
  'generated-colony': 'A new colony on ground no one has mapped: the land is drawn from the world seed. Change the seed under Options for another.',
};

export const placeOf = scenario => PLACES.find(p => p.scenarios.includes(scenario)) || null;

/** A close crop of the map around one town, for small cards. */
export function titleMapCrop(placeId, w = 110, h = 62) {
  const p = PLACES.find(x => x.id === placeId), [x, y] = p ? pinAt(p) : [150, 168];
  return titleMapSVG(placeId).replace(`viewBox="0 0 ${W} ${H}"`, `viewBox="${(x - w / 2).toFixed(1)} ${(y - h / 2).toFixed(1)} ${w} ${h}" preserveAspectRatio="xMidYMid slice"`);
}
// Label offsets from the pin: beside it, or centred above or below where neighbours crowd.
const LABEL = { left: [-13, 4, 'end'], right: [13, 4, 'start'], below: [0, 21, 'middle'], above: [0, -13, 'middle'], 'below-left': [6, 21, 'end'] };
// Towns beyond the frame and its inset sit in small labelled boxes in the open sea.
const BOX = { w: 64, h: 30 };
const pinAt = p => { const [x, y] = p.box ? [p.box[0] + 13, p.box[1] + 17] : (p.inset ? insetProject : project)(...p.at); return [x + (p.nudge?.[0] ?? 0), y + (p.nudge?.[1] ?? 0)]; };
export function titleMapSVG(selectedPlace) {
  const [rx, ry] = project(12.48, 41.89);
  const pins = PLACES.map(p => {
    const [x, y] = pinAt(p), on = p.id === selectedPlace;
    const [lx, ly, anchor] = LABEL[p.label ?? 'left'];
    return `<g class="pin ${on ? 'on' : ''}" data-place="${p.id}" data-scenarios="${p.scenarios.join(' ')}" role="button" tabindex="0" aria-label="${p.name}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})"><circle r="${on ? 11 : 8}" class="pin-disc"/><g transform="translate(${on ? -7.5 : -5.5},${on ? -7.5 : -5.5}) scale(${on ? 0.3125 : 0.229})">${ico(p.icon, 48).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g><text x="${lx}" y="${ly}" text-anchor="${anchor}" class="pin-label">${p.name}</text></g>`;
  }).join('');
  return `<svg class="title-map" viewBox="0 0 ${W} ${H}" role="group" aria-label="Map of Roman Italy: choose a town">
  <defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="6" class="hatch"/></pattern>
  <radialGradient id="sea" cx="40%" cy="40%" r="75%"><stop offset="0" stop-color="#2f6aa8" stop-opacity=".55"/><stop offset="1" stop-color="#1b3a5c" stop-opacity=".75"/></radialGradient></defs>
  <rect width="${W}" height="${H}" rx="18" fill="url(#sea)" pointer-events="none"/><clipPath id="mapclip"><rect width="${W}" height="${H}" rx="18"/></clipPath><g clip-path="url(#mapclip)">
  <g class="waves">${Array.from({ length: 9 }, (_, i) => `<path d="M${100 + (i % 3) * 22},${232 + i * 6} q6,-4 12,0 t12,0"/>`).join('')}${Array.from({ length: 6 }, (_, i) => `<path d="M${200 + (i % 2) * 30},${92 + i * 14} q6,-4 12,0 t12,0"/>`).join('')}</g>
  ${[ITALY, SICILY, SARDINIA, CORSICA].map(p => `<path d="${path(p)}" class="land"/><path d="${path(p)}" class="land-hatch"/>`).join('')}
  ${RIVERS.map(r => `<path d="${line(r)}" class="river"/>`).join('')}
  <g class="roma" transform="translate(${rx.toFixed(1)},${ry.toFixed(1)})"><path d="M0,-5 1.5,-1.5 5,-1.5 2.2,.8 3.2,4.5 0,2.3 -3.2,4.5 -2.2,.8 -5,-1.5 -1.5,-1.5Z"/><text x="0" y="-8" text-anchor="middle">Roma</text></g>
  <g class="inset"><rect x="${INSET.x}" y="${INSET.y}" width="${INSET.w}" height="${INSET.h}" rx="6" class="inset-frame"/><path d="${ipath(HISPANIA)}" class="land"/><path d="${ipath(AFRICA)}" class="land"/><path d="${ipath(IBERUS, false)}" class="river"/><text x="${INSET.x + 8}" y="${INSET.y + 40}" class="inset-label">Hispania</text></g>
  <text x="70" y="262" class="sea-label">Mare Tyrrhenum</text><text x="190" y="122" class="sea-label">Mare Hadriaticum</text><text x="226" y="356" class="sea-label">Mare Ionium</text>
  ${PLACES.filter(p => p.box).map(p => `<g class="inset"><rect x="${p.box[0]}" y="${p.box[1]}" width="${BOX.w}" height="${BOX.h}" rx="6" class="inset-frame"/><text x="${p.box[0] + 5}" y="${p.box[1] + 9}" class="inset-label" style="font-size:6.5px">${p.box[2]}</text></g>`).join('')}
  </g>${pins}</svg>`;
}
