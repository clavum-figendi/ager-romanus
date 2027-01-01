// The roads of the Republic that have a name: what each was called, since when it stands on the maps, who made it so far as anybody
// says, and its line. Presentation only: the maps of the region, the country and the farms draw from here, and tell a road's name
// under the pointer.
//
// Lines come from two places. Those round Rome are the surveys of Itiner-e (content/geography/regional-road-candidates.js), whose
// records carry the two ends of a stretch and no ancient name; the names are put to them here. The others run from one station
// to the next, at the coordinates Pleiades gives, and round the sea and the lakes that lie between. Surveys follow the later, paved road: an old road may have wandered.
// Left out on purpose: whatever is known to be younger than the Republic (the Severiana of 198 CE, the harbour roads of Portus, the
// Claudia Nova, the Sublacensis), and stretches whose ancient name nobody knows.
import { REGIONAL_ROAD_CANDIDATES } from '../content/geography/regional-road-candidates.js';

/** An old track, there before the first campaign opens. */
const OLD = 400;
/** `[name, year BCE from which it is drawn, what is known of it]`. */
export const ROADS = Object.freeze({
  appia: ['Via Appia', 312, 'Laid out from Rome to Capua in 312 by the censor Appius Claudius, and carried on later to Brundisium. Livy 9.29.'],
  latina: ['Via Latina', OLD, 'The inland road to Campania. It is older than the colonies along it, and nobody records who made it. Livy 2.39; Strabo 5.3.9.'],
  labicana: ['Via Labicana', OLD, 'It leaves Rome by the Esquiline Gate, passes below Labici and joins the Via Latina. Strabo 5.3.9.'],
  praenestina: ['Via Praenestina', OLD, 'The road to Praeneste. As far as Gabii it was first called the Via Gabina. Livy 2.11, 3.6.'],
  tiburtina: ['Via Tiburtina', OLD, 'The road to Tibur, where the Via Valeria begins. Horace, Satires 1.6; Strabo 5.3.11.'],
  valeria: ['Via Valeria', 307, 'From Tibur to the Marsi and, by Strabo’s time, to Corfinium. It is usually given to M. Valerius Maximus, censor in 307. Livy 9.43; Strabo 5.3.11.'],
  nomentana: ['Via Nomentana', OLD, 'The road to Nomentum. Its old name was Via Ficulensis. Livy 3.52.'],
  salaria: ['Via Salaria', OLD, 'The salt road, by which the Sabines fetched their salt from the coast. Livy 7.9; Pliny, Natural History 31.89.'],
  caecilia: ['Via Caecilia', 117, 'It leaves the Via Salaria for Amiternum. A stone names the road and the men who mended it, but which Caecilius made it is disputed, and so is its course. CIL VI 3824.'],
  flaminia: ['Via Flaminia', 220, 'Made by C. Flaminius, censor in 220, from Rome to Ariminum. Livy, Periochae 20.'],
  cassia: ['Via Cassia', 125, 'The middle road to the north, by way of Arretium. A Cassius made it in the second century; the year is not recorded. Cicero, Philippics 12.22.'],
  clodia: ['Via Clodia', 183, 'It goes into southern Etruria, as far as Saturnia. Who made it, and when, is not recorded. Ovid, From Pontus 1.8.'],
  amerina: ['Via Amerina', 241, 'It leaves the Via Cassia for Falerii and Ameria, and is thought to be as old as the new Falerii of 241. The name is known from inscriptions of its curators.'],
  aurelia: ['Via Aurelia', 241, 'The coast road to the north-west. It is usually given to C. Aurelius Cotta, censor in 241; some put the stretch beyond Cosa a century later. Cicero, Philippics 12.22.'],
  scauri: ['Via Aemilia Scauri', 109, 'Made by M. Aemilius Scaurus, censor in 109, through Pisa and Luna to Sabata and on to Dertona. Strabo 5.1.11.'],
  aemilia: ['Via Aemilia', 187, 'Made by the consul M. Aemilius Lepidus in 187, from Ariminum to Placentia. Livy 39.2.'],
  postumia: ['Via Postumia', 148, 'Made by the consul Sp. Postumius Albinus in 148, from Genua by Placentia and Cremona to Aquileia. CIL I² 624.'],
  annia: ['Via Annia', 131, 'From Patavium to Aquileia. An Annius made it, as consul in 153 or as praetor about 131. The name is on the stones of a later repair at Aquileia.'],
  popilia: ['Via Popilia', 132, 'From Capua to Rhegium. The stone at Polla that counts its miles has lost the maker’s name: P. Popillius, consul in 132, or an Annius. CIL I² 638. The same stone gives 74 miles from there to Muranum and 49 more to Consentia.'],
  domitia: ['Via Domitia', 118, 'Made by Cn. Domitius Ahenobarbus about 118, from the Rhône to the Pyrenees, along an older road. Cicero, For Fonteius 18; Polybius 3.39.'],
  heraclea: ['Road of Heracles', OLD, 'A road so called runs from Italy to the Iberians, and the people along it see that no traveller comes to harm. Pseudo-Aristotle, On Marvellous Things Heard 85.'],
  minucia: ['Via Minucia', 221, 'Strabo’s mule road to Beneventum by way of Egnatia is usually taken for it. Men dispute whether it or the Via Appia is the better way. Horace, Letters 1.18; Strabo 6.3.7.'],
  puteolana: ['Via Campana', OLD, 'The consular road between Capua and Puteoli, along the Campi Laborini. Pliny, Natural History 18.111.'],
  campana: ['Via Campana', OLD, 'The way to the salt pans on the right bank of the Tiber. The Arval Brothers have their grove at its fifth milestone, as their Acts say.'],
  ostiensis: ['Via Ostiensis', OLD, 'The road to Ostia, on the left bank of the Tiber. Pliny, Letters 2.17.'],
  laurentina: ['Via Laurentina', OLD, 'The road to the Laurentine shore. Pliny, Letters 2.17.'],
  ardeatina: ['Via Ardeatina', OLD, 'The road to Ardea. A water that Cato named fed the gardens below it. Festus 354 L.'],
  siciliana: ['Via Valeria', 210, 'Along the north coast of Sicily, from Messana to Lilybaeum. Which Valerius made it is not recorded. Strabo 6.2.1.'],
  pompeia: ['Via Pompeia', 82, 'The people of Messana set up their crosses beside it. It is usually taken for the coast road to Syracuse. Cicero, Against Verres 2.5.169.'],
  egnatia: ['Via Egnatia', 130, 'From Apollonia and Dyrrachium across Macedonia to the Hebrus, measured and marked with milestones. Strabo 7.7.4.'],
  sciron: ['Scironian road', OLD, 'The cliff road between Megara and Corinth, where Sciron was said to have thrown travellers into the sea. Strabo 9.1.4; Pausanias 1.44.'],
  diolkos: ['Diolkos', OLD, 'The slipway over which ships were hauled from sea to sea. Strabo 8.2.1.'],
  agrippa: ['Agrippa’s road', 39, 'Agrippa cut four roads from Lugdunum: to the Santones, to the Rhine, to the Ocean and to the Gaul of the south. The year is disputed, 39 or some twenty years later. Strabo 4.6.11.']
});

/** The stretches of the survey that make up each road, by the ends the survey names; single records by number. */
const SURVEYED = new Map(Object.entries({
  appia: 'Tarracinae-Rome|Fundi-Tarracinae', latina: 'Rome-Tusculum|Tusculum-Ad Pîctas|Ad Pictas- Ad Bivium|14241|14242|Fregellanum-Ferentinum', labicana: 'Rome-Ad Bivium|14697', praenestina: 'Rome-Praeneste', tiburtina: 'Rome-Tibur',
  valeria: 'Carsioli-Tibur|Carsioli-Corfinium', nomentana: 'Rome-Nomentum|Nomentum-Eretum', salaria: 'Rome-Reate|Reate-Interocrium|Asculum-Interocrium', caecilia: '14280|Foruli-Amiternum', flaminia: 'Fanum Fortunae-Rome', cassia: 'Rome-Aretium',
  clodia: 'Aurinia-Veii', amerina: 'Horta-Baccanae', aurelia: 'Populonium-Rome', campana: '14475|14479|14476', ostiensis: 'Rome-Ostia', laurentina: 'Rome-Vicus Augustanus Laurentium', ardeatina: 'Rome-Ardea'
}).flatMap(([id, ends]) => ends.split('|').map(end => [end, id])));

/** `[road, year BCE, stations]` where no survey is at hand; a second year where a road was carried on later than it was begun. */
const STATIONS = [
  ['appia', 312, '13.427 41.359, 13.5 41.31, 13.61 41.26, 13.746 41.252, 13.77 41.24, 13.85 41.15, 14.21 41.11, 14.26 41.085'],
  ['appia', 244, '14.26 41.085, 14.39 41.03, 14.64 41.06, 14.78 41.13, 15.01 41.05, 15.82 40.96, 16.42 40.82, 17.328 40.5, 17.3 40.468, 17.24 40.47, 17.392 40.478, 17.44 40.5, 17.64 40.5, 17.78 40.54, 17.943 40.639'],
  ['minucia', 221, '17.943 40.639, 17.82 40.7, 17.7 40.76, 17.526 40.814, 17.438 40.838, 17.39 40.89, 17.2 40.97, 16.87 41.06'],
  ['latina', OLD, '13.351 41.646, 13.45 41.59, 13.5389 41.5367, 13.7 41.49, 13.83 41.49, 14.02 41.36, 14.07 41.25, 14.13 41.2, 14.21 41.11'],
  ['valeria', 307, '13.387 42.082, 13.4112 42.0799, 13.54 42.075, 13.63 42.06, 13.7 42.07, 13.84 42.12'],
  ['cassia', 125, '11.993 42.643, 11.96 42.8, 11.95 43.02'],
  ['aurelia', 241, '11.14 42.64, 11.05 42.72, 10.87 42.87, 10.646 42.974, 10.6 42.97, 10.536 43.068, 10.568 43.156, 10.488 43.34, 10.458 43.358'],
  ['aurelia', 144, '10.458 43.358, 10.43 43.5, 10.4 43.72'],
  ['scauri', 109, '10.4 43.72, 10.25 43.87, 10.14 44.03, 10.017 44.064, 9.85 44.15, 9.4 44.27, 9.304 44.342, 8.93 44.41, 8.73 44.442, 8.434 44.29, 8.43 44.27'],
  // The survey ends at Narnia. Follow Strabo 5.2.10 through Carsulae, Mevania and Nuceria,
  // then the Metaurus valley to Fanum. These are schematic bends, not a survey of the pass.
  ['flaminia', 220, '12.51605 42.51749, 12.536 42.58, 12.557 42.638, 12.516 42.72, 12.55 42.812, 12.608 42.87, 12.61 42.936, 12.69 42.97, 12.735 42.994, 12.77 43.03, 12.787 43.113, 12.784 43.225, 12.743 43.306, 12.716 43.351, 12.695 43.43, 12.646 43.461, 12.642 43.51, 12.65 43.548, 12.636 43.61, 12.71 43.633, 12.74 43.65, 12.78 43.69, 12.844 43.70, 12.95 43.76, 13.013 43.841, 12.956 43.876, 12.909 43.904, 12.856 43.934, 12.782 43.956, 12.722 43.962, 12.65 44.0, 12.568 44.06'],
  // Lepidus joined the Flaminia at Ariminum (Livy 39.2.10). For the intervening towns
  // compare Strabo 5.1.11, whose account of the two road builders is confused.
  ['aemilia', 187, '12.568 44.06, 12.4 44.088, 12.244 44.139, 12.041 44.223, 11.883 44.286, 11.714 44.355, 11.513 44.433, 11.34 44.49, 10.925 44.645, 10.63 44.7, 10.33 44.8, 10.06 44.87, 9.93 44.93, 9.6977 45.0526'],
  ['postumia', 148, '8.93 44.41, 8.87 44.7, 8.87 44.9, 9.01 44.99, 9.13 45.01, 9.6977 45.0526, 10.02 45.135, 10.44 45.13, 11 45.44, 11.55 45.55, 12.49 45.78, 12.7 45.82, 12.98 45.95, 13.2 45.85, 13.3709 45.7696'],
  ['annia', 131, '11.88 45.41, 12.4 45.55, 12.6 45.65, 12.84 45.755, 13.02 45.8, 13.21 45.83, 13.34 45.8, 13.3709 45.7696'],
  ['popilia', 132, '14.26 41.085, 14.53 40.93, 14.64 40.74, 14.77 40.68, 15.05 40.62, 15.25 40.58, 15.42 40.56, 15.5 40.51, 15.66 40.34, 15.78 40.2, 15.86 40.08, 16.04 39.95, 16.065 39.875, 16.137 39.843, 16.22 39.76, 16.27 39.62, 16.25 39.29, 16.21 39.18, 16.27 39.05, 16.27 38.84, 16.13 38.67, 16.04 38.47, 15.75 38.24, 15.68 38.11'],
  ['domitia', 118, '4.63 43.81, 4.36 43.84, 4.15 43.72, 3.91 43.63, 3.7 43.51, 3.42 43.4, 3.21 43.34, 3.0042 43.1836, 2.93 43.04, 2.95 42.9, 2.93 42.7, 2.79 42.5, 2.86 42.46'],
  ['heraclea', OLD, '2.86 42.46, 2.82 41.98, 2.3 41.6, 1.93 41.475, 1.66 41.32, 1.53 41.22, 1.4 41.17, 1.2583 41.1169, 1 41.05, .87 40.98, .68 40.88, .52 40.81'],
  ['puteolana', OLD, '14.26 41.085, 14.18 41, 14.13 40.88, 14.1217 40.8258'],
  ['siciliana', 210, '15.55 38.19, 15.24 38.19, 15.096 38.11, 15.04 38.14, 14.74 38.13, 14.6 38.06, 14.424 38.028, 14.41 38.03, 14.26 37.998, 14.028 38.03, 14.02 38.035, 13.82 37.97, 13.708 37.978, 13.7 37.985, 13.548 38.033, 13.53 38.08, 13.37 38.104, 13.36 38.115'],
  ['pompeia', 82, '15.55 38.19, 15.29 37.85, 15.186 37.73, 15.17 37.6, 15.087 37.5, 15.087 37.324, 15.134 37.314, 15.18 37.2, 15.28 37.07'],
  ['egnatia', 130, '19.47 40.72, 19.65 40.86, 19.75 41.02, 20.08 41.11'],
  ['sciron', OLD, '22.879 37.906, 23 37.92, 23.064 37.944, 23.142 37.934, 23.238 37.982, 23.25 37.974, 23.345 37.995, 23.529 38.043, 23.54 38.04, 23.58 38.048, 23.72 37.98'],
  ['diolkos', OLD, '22.96 37.952, 22.985 37.945, 23.007 37.93'],
  ['agrippa', 39, '4.8195 45.7589, 4.87 45.52, 4.81 45.2, 4.8 44.93'], ['agrippa', 39, '4.8195 45.7589, 4.72 45.94, 4.74 46.15, 4.83 46.31, 4.85 46.78'], ['agrippa', 39, '4.8195 45.7589, 4.23 45.74, 4 45.8, 3.1 45.8']
].map(([id, since, line]) => ({ id, since, surveyed: false, line: line.split(', ').map(p => p.split(' ').map(Number)) }));
function surveyLines(r) {
  const id = SURVEYED.get(r.name) ?? SURVEYED.get(String(r.id));
  if (!id) return [];
  const survey = { id, since: ROADS[id][1], surveyed: true };
  return r.lines.flatMap(line => {
    // The atlas smooths away a cape near Castrum Novum. Keep the survey on either side,
    // and mark only the short inland join as schematic. Never edit the source geometry.
    if (id === 'aurelia') {
      const east = line.findIndex(([x, y]) => x === 11.86824 && y === 42.0368);
      const west = line.findIndex(([x, y]) => x === 11.83332 && y === 42.03541);
      if (east >= 0 && west > east) return [
        { ...survey, line: line.slice(0, east + 1) },
        { ...survey, surveyed: false, line: [line[east], [11.845, 42.036], line[west]] },
        { ...survey, line: line.slice(west) }
      ];
    }
    return [{ ...survey, line }];
  });
}
const LINES = [...REGIONAL_ROAD_CANDIDATES.flatMap(surveyLines), ...STATIONS];

const years = new Map();
/** The named roads there are in a year BCE: `{ id, name, surveyed, lines }`, each line a list of `[lon, lat]`. A road that is partly surveyed comes twice. */
export function romanRoads(yearBCE) {
  if (!Number.isFinite(yearBCE) || yearBCE <= 0) return [];
  if (!years.has(yearBCE)) {
    const roads = new Map();
    for (const { id, since, surveyed, line } of LINES) if (yearBCE <= since) { const key = id + surveyed; if (!roads.has(key)) roads.set(key, { id, name: ROADS[id][0], surveyed, lines: [] }); roads.get(key).lines.push(line); }
    years.set(yearBCE, [...roads.values()]);
  }
  return years.get(yearBCE);
}
/** What the pointer is told of a road, a line each: its name, what is known of it, and where the drawn line comes from. */
export const roadLines = ({ id, surveyed }) => [ROADS[id][0], ROADS[id][2], surveyed ? 'Drawn after the surveyed remains.' : 'Drawn between its known stations.'];

/** The road nearest to a point, within `reach`: `roads` are `{ road, runs }` with runs of `[x, y]` in the point's own measure; `flat` foreshortens the vertical. */
export function roadNear(roads, x, y, reach, flat = 1) {
  let best = null, near = reach * reach;
  for (const { road, runs } of roads) for (const run of runs) for (let i = 1; i < run.length; i++) {
    const [ax, ay] = run[i - 1], [bx, by] = run[i], dx = bx - ax, dy = (by - ay) * flat, px = x - ax, py = (y - ay) * flat, length = dx * dx + dy * dy, t = length ? Math.max(0, Math.min(1, (px * dx + py * dy) / length)) : 0, d = (px - dx * t) ** 2 + (py - dy * t) ** 2;
    if (d <= near) { near = d; best = road; }
  }
  return best;
}

const KM = 111.32;
/**
 * Where each named road goes that passes a place given as `{ lon, lat }`: `{ road, lon, lat }`, a point of it some six kilometres out, one for each way it leaves by.
 * A road that comes no nearer than a mile and a half does not pass.
 */
export function roadsFrom(place, yearBCE) {
  const cos = Math.cos(place.lat * Math.PI / 180), found = [], sites = new Map();
  for (const { id, lines } of romanRoads(yearBCE)) for (const line of lines) for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], long = Math.hypot((b[0] - a[0]) * cos, b[1] - a[1]) * KM, steps = Math.max(1, Math.ceil(long));
    if (Math.min(...[a, b].map(p => Math.hypot((p[0] - place.lon) * cos, p[1] - place.lat) * KM)) > long + 9) continue;
    for (let k = 0; k <= steps; k++) { const lon = a[0] + (b[0] - a[0]) * k / steps, lat = a[1] + (b[1] - a[1]) * k / steps, x = (lon - place.lon) * cos * KM, y = (lat - place.lat) * KM, d = Math.hypot(x, y); if (d < 9) { if (!sites.has(id)) sites.set(id, []); sites.get(id).push({ lon, lat, d, a: Math.atan2(y, x) }); } }
  }
  for (const [id, points] of sites) {
    if (Math.min(...points.map(p => p.d)) > 2.2) continue; const ways = [];
    for (const p of points.filter(p => p.d > 3.5).sort((p, q) => Math.abs(p.d - 6) - Math.abs(q.d - 6))) if (ways.every(w => Math.abs(Math.atan2(Math.sin(w.a - p.a), Math.cos(w.a - p.a))) > 1)) ways.push(p);
    for (const { lon, lat } of ways) found.push({ road: { id, name: ROADS[id][0], surveyed: false }, lon, lat });
  }
  return found;
}
