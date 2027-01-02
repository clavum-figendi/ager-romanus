// The towns around, as they were: their size, whether the way to them is by land or water, and the way to Rome leg by leg.
import { abroad, charterOf } from './founding.js';
import { TOWNS } from './towns.js';
import { sailingDays } from './sea-lanes.js';
import { OSTIA, SEASON_DAYS, monthOf } from './seaways.js';

/** A town’s own port is no foreign city, and Rome is nobody’s neighbour: who stands in the list instead. */
const INSTEAD = Object.freeze({
  cosa: { 'Portus Cosanus': 'Telamon' },              // the Etruscan harbour town north of the headland (Polybius 2.27)
  ostia: { Roma: 'Ficana' },                          // the old village above the river road, much decayed (Livy 1.33)
  'alba-fucens': { Roma: 'Amiternum' },               // the Sabine town beyond the pass
});
/** Neighbours that only a ship can reach. */
const OVERSEA = Object.freeze({ buthrotum: ['Corcyra'], aleria: ['Populonium', 'Olbia'], palma: ['Ebusus', 'Tarraco'], carteia: ['Tingis'], brundisium: ['Apollonia'] });
/** Residents, in the scale of the campaign: one great city, a town, a small place, a village. Orders of size are inferred, the numbers invented. */
const SIZE = Object.freeze({ city: 3600, town: 1600, small: 700, village: 180 });
// Antium was a substantial port, and Livy 9.23–24 describes the
// strategic importance of the hill at Sora. The size bands are invented.
const EARLY_CENTRES = { 'tarracina-329': 'Antium', 'fregellae-328': 'Sora' };
const RANK = Object.freeze({ Tarentum: 'city', Capua: 'city', Neapolis: 'city', Massalia: 'city', Gades: 'city', Athens: 'city', Syracuse: 'city', Utica: 'city', Patavium: 'city', Tarraco: 'town', Argos: 'town', Patrae: 'town', Malaca: 'town', Corduba: 'town', Tingis: 'town', Apollonia: 'town', Ariminum: 'town', Cremona: 'town', Nuceria: 'town', Cumae: 'town', Catina: 'town', Henna: 'town', Tolosa: 'town', Vienna: 'town', Bibracte: 'town', Vesontio: 'town', Octodurus: 'village', Nerulum: 'village', Copia: 'town', Amisus: 'town', 'Heraclea Pontica': 'town', Amaseia: 'town', Emporiae: 'town', Pisae: 'town', Mutina: 'town', Heraclea: 'town', Consentia: 'town', Carales: 'town', Olbia: 'town', Mariana: 'town', Venicium: 'village', Corcyra: 'city', Ambracia: 'town', Vulci: 'town', Tarquinii: 'town', Opitergium: 'town', 'Hippo Diarrhytus': 'town', Rusellae: 'small', Clastidium: 'village', Ficana: 'village', Telamon: 'village', Laurentum: 'village', Fregenae: 'small', Lavinium: 'small', Bocchoris: 'small', 'Vicus Superior': 'village', 'Pagus Silvanus': 'village' });
export function renameNeighbours(w) { const swap = INSTEAD[w.geography?.placeId]; if (swap) for (const n of w.neighbors) if (swap[n.name]) n.name = swap[n.name]; }
/** A crossing at a coaster’s forty kilometres a day, with a day to load; a pack track at twenty-five. */
const crossing = km => Math.ceil(km / 40) + 1, packTrack = km => Math.ceil(km / 25) + 1;
/** No cart drives over the sea, and the second way to a place is a different way, not the same one twice. */
export function layRoutes(w) {
  const over = OVERSEA[w.geography?.placeId] ?? [];
  for (const [i, n] of w.neighbors.entries()) {
    const size = SIZE[EARLY_CENTRES[w.options.scenario] === n.name ? 'town' : RANK[n.name] ?? 'small'], share = size / Math.max(1, n.population); n.population = size; n.grain = Math.floor(n.grain * share); n.wealth = Math.floor(n.wealth * share);
    const [a, b] = [w.routes[i], w.routes[i + 4]];
    if (over.includes(n.name)) { Object.assign(a, { type: 'sea', travelDays: crossing(n.distance), capacity: 900 }); Object.assign(b, { type: 'sea', travelDays: crossing(n.distance) + 1, capacity: 350 }); }
    else if (a.type === 'road' && b.type === 'road') Object.assign(b, { travelDays: Math.max(1, Math.min(packTrack(n.distance), a.travelDays)), capacity: 220 });
  }
}
/** A distant port that is already a neighbour has one record, as the neighbour. */
export const isNeighbour = (w, name) => !!w.constitution && w.neighbors.some(n => n.name === name);
/** The way to Rome. Every place has its own; a place without one cannot be opened. Days by land are Roman miles at a traveller’s pace. */
const WAY = Object.freeze({
  ostia: { land: 1 },
  generated: { land: 4 }, 'generated-spain': { sea: TOWNS['tarraco-218'].harbour, after: 1, overland: TOWNS['tarraco-218'].romeDays }, 'generated-sicily': { land: 3, sea: { at: [15.09, 37.5], via: ['messina', 'pachynus'] }, after: 1 },
  agyrium: { land: 3, sea: { at: [15.09, 37.5], via: ['messina', 'pachynus'] }, after: 1 },
  palma: { sea: TOWNS['palma-123'].harbour, after: 1 }, carthage: { sea: TOWNS['carthage-122'].harbour, after: 1 }, sinope: { sea: TOWNS['sinope-45'].harbour, after: 1 }, corinth: { sea: TOWNS['corinth-44'].harbour, after: 1 }, turris: { sea: TOWNS['turris-41'].harbour, after: 1 }, buthrotum: { sea: TOWNS['buthrotum-43'].harbour, after: 1 }, aleria: { sea: TOWNS['aleria-81'].harbour, after: 1 },
  tarraco: { sea: TOWNS['tarraco-218'].harbour, after: 1, overland: TOWNS['tarraco-218'].romeDays }, carteia: { sea: TOWNS['carteia-171'].harbour, after: 1, overland: TOWNS['carteia-171'].romeDays }, narbo: { sea: TOWNS['narbo-118'].harbour, after: 1, overland: TOWNS['narbo-118'].romeDays },
  // The same site may have an earlier, slower approach before improvements to the road.
  ...Object.fromEntries(Object.entries(TOWNS).filter(([, t]) => t.italy || ['lugdunum', 'equestris'].includes(t.place)).map(([id, t]) => [id, { land: t.romeDays }])),
});
/** A town out of a content pack has no road described: three days by land, as the older rules had for every town. */
const ELSEWHERE = Object.freeze({ land: 3 });
const placeKey = w => w.geography?.placeId ?? (w.options.scenario === 'generated-colony' ? abroad(w) ? `generated-${charterOf(w.options).land}` : 'generated' : null);
/** The legs of a journey to Rome begun today. In winter whoever can go by land does. */
export function wayToRome(w, day = w.day) {
  const way = WAY[w.options.scenario] ?? WAY[placeKey(w)] ?? (w.content.government ? ELSEWHERE : null); if (!way) throw new Error(`No way to Rome is described from ${placeKey(w) ?? w.options.scenario}`);
  const month = monthOf(day), winter = month >= 8;
  if (way.overland && winter) return [{ mode: 'road', name: 'the coast road', days: way.overland }];
  return [...(way.land ? [{ mode: 'road', name: way.sea ? 'the road to the coast' : 'the road', days: way.land }] : []), ...(way.sea ? [{ mode: 'sea', name: 'the passage to Ostia', days: Math.ceil(sailingDays(way.sea, OSTIA) * SEASON_DAYS[month] / 100) }] : []), ...(way.after ? [{ mode: 'road', name: 'the road from Ostia', days: way.after }] : [])];
}
export const daysToRome = (w, day = w.day) => wayToRome(w, day).reduce((n, l) => n + l.days, 0);
/** One way, in days: a man with a servant and a mule makes thirty kilometres. Freight goes by the route’s own days. */
export const travellerDays = (w, neighbor) => { const r = w.routes[neighbor]; return r.type === 'sea' ? r.travelDays : Math.max(1, Math.ceil(w.neighbors[neighbor].distance / 30)); };
