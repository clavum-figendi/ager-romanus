import {TOWNS} from './towns.js';
// Regional map profiles for towns outside the Latium relief raster: the view
// window, principal rivers (schematic courses through known points), seas and
// landmark peaks. Presentation only.
export const FRONTIER_REGIONS = Object.freeze({
  cosa: {
    bounds: [10.45, 41.85, 12.15, 42.95],
    rivers: [[[11.67, 42.66], [11.6, 42.5], [11.56, 42.4], [11.57, 42.34]], [[11.55, 42.62], [11.38, 42.55], [11.21, 42.5]]],
    riverNames: [['Arminia', 11.62, 42.5], ['Albinia', 11.42, 42.57]],
    seas: [['Mare Tyrrhenum', 10.9, 42.15]],
    peaks: [['Mons Argentarius', 11.16, 42.39, 1], ['Mons Amiata', 11.62, 42.89, 2]],
  },
  fregellae: {
    bounds: [12.75, 41.0, 14.35, 42.05],
    rivers: [[[13.61, 41.72], [13.57, 41.67], [13.53, 41.58], [13.52, 41.545], [13.6, 41.49], [13.66, 41.46], [13.72, 41.33], [13.77, 41.24]], [[12.92, 41.78], [13.08, 41.7], [13.22, 41.62], [13.33, 41.57], [13.43, 41.56], [13.515, 41.545]]],
    riverNames: [['Liris', 13.7, 41.4], ['Trerus', 13.2, 41.6]],
    seas: [['Mare Tyrrhenum', 13.05, 41.12]],
    peaks: [['Mons Casinus', 13.81, 41.49, 1], ['Mons Meta', 13.95, 41.68, 2]],
  },
  agyrium: {
    bounds: [13.65, 37.0, 15.45, 38.2],
    rivers: [[[14.3, 37.6], [14.55, 37.57], [14.75, 37.51], [14.92, 37.45], [15.06, 37.4]], [[14.2, 37.75], [14.5, 37.7], [14.75, 37.67], [14.86, 37.6]], [[14.85, 37.88], [14.86, 37.6], [14.95, 37.47], [15.08, 37.4]]],
    riverNames: [['Chrysas', 14.62, 37.53], ['Cyamosorus', 14.4, 37.74], ['Symaethus', 14.9, 37.7]],
    seas: [['Mare Siculum', 15.25, 37.2]],
    peaks: [['Aetna', 14.995, 37.751, 3], ['Henna', 14.28, 37.567, 1]],
  },
  ...Object.fromEntries(Object.values(TOWNS).filter(t => t.region).map(t => [t.place, { lakes: [], ...t.region }])),
});

// The consular roads through each territory, drawn from the year they were built: [name, year BCE, course through
// known stations (lon, lat)]. Dates: Valeria to Alba under the censor M. Valerius Maximus, 307 (Livy 9.43.25), and on
// round the north of the lake to Corfinium (Strabo 5.3.11); Aurelia, usually given to the censor C. Aurelius Cotta, 241,
// behind the lagoons and by Forum Aurelii; Aemilia, Ariminum to Placentia, 187 (Livy 39.2.10); Postumia,
// Genua by Placentia and Cremona to Aquileia, 148 (CIL I² 624); Popilia, Capua to Rhegium, 132 (CIL I² 638, the
// lapis Pollae); Domitia, 118, from the colony's founding year; Annia, Patavium to Aquileia, 131 or 153 (disputed).
// The Latina ran by Fregellae before the colony (328).
/** From Polla by Nerulum, Muranum and Consentia to Vibo, the strait and Rhegium, after the miles on the stone of Polla. */
const POPILIA = [['Via Popilia', 132, [[15.5, 40.51], [15.66, 40.34], [15.78, 40.2], [15.86, 40.08], [16.04, 39.95], [16.065, 39.875], [16.137, 39.843], [16.22, 39.76], [16.27, 39.62], [16.25, 39.29], [16.21, 39.18], [16.27, 39.05], [16.27, 38.84], [16.13, 38.67], [16.04, 38.47], [15.75, 38.24], [15.68, 38.11]]]];
export const CONSULAR_ROADS = Object.freeze({
  cosa: [['Via Aurelia', 241, [[12.15, 41.96], [12.03, 42.01], [11.93, 42.05], [11.82, 42.11], [11.76, 42.2], [11.71, 42.28], [11.607, 42.355], [11.5, 42.4], [11.39, 42.42], [11.29, 42.42], [11.22, 42.48], [11.18, 42.56], [11.05, 42.72], [10.9, 42.85]]]],
  fregellae: [['Via Latina', 330, [[12.75, 41.82], [13.0, 41.78], [13.16, 41.74], [13.25, 41.69], [13.34, 41.64], [13.52, 41.55], [13.7, 41.49], [13.83, 41.49], [14.05, 41.38], [14.3, 41.22]]]],
  'alba-fucens': [['Via Valeria', 307, [[12.75, 42.0], [12.95, 42.07], [13.08, 42.1], [13.25, 42.11], [13.41, 42.08], [13.54, 42.075], [13.63, 42.06], [13.7, 42.07], [13.84, 42.12]]]],
  paestum: [['Via Popilia', 132, [[14.45, 40.82], [14.67, 40.75], [14.8, 40.7], [15.06, 40.62], [15.25, 40.57], [15.5, 40.51], [15.75, 40.42]]]],
  placentia: [['Via Aemilia', 187, [[9.7, 45.05], [9.9, 44.95], [10.06, 44.87], [10.33, 44.8], [10.5, 44.74]]], ['Via Postumia', 148, [[9.0, 44.98], [9.13, 45.01], [9.4, 45.03], [9.7, 45.05], [10.02, 45.13], [10.4, 45.15], [10.5, 45.17]]]],
  aquileia: [['Via Postumia', 148, [[12.7, 45.78], [12.98, 45.93], [13.2, 45.85], [13.37, 45.77]]], ['Via Annia', 131, [[12.7, 45.6], [12.84, 45.75], [13.02, 45.8], [13.21, 45.83], [13.34, 45.8], [13.37, 45.77]]]],
  narbo: [['Via Domitia', 118, [[4.0, 43.75], [3.65, 43.58], [3.43, 43.45], [3.22, 43.34], [3.0, 43.18], [2.93, 43.04], [2.95, 42.9], [2.93, 42.7], [2.85, 42.6]]]],
  copia: POPILIA, muranum: POPILIA,
});
