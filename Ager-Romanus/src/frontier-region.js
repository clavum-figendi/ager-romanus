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
