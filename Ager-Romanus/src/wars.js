// Where the enemies of Rome stood, year by year BCE, as the historians place them: a battle, a siege or winter quarters stands for
// the season. Positions are those of the places named; between two of them the army is shown where it was last reported.
const at = (label, kind, places) => Object.freeze({ label, kind, track: Object.freeze(places.flatMap(([from, to, lon, lat]) => Array.from({ length: from - to + 1 }, (_, i) => Object.freeze([from - i, lon, lat])))) });
export const ARMIES = Object.freeze([
  at('Samnite army', 'army', [[298, 297, 14.5, 41.6], [296, 296, 11.9, 42.9], [295, 295, 12.9, 43.4], [294, 294, 15.33, 41.5], [293, 293, 14.3, 41.75], [292, 290, 14.5, 41.6]]),
  at('Senones and Boii', 'army', [[284, 284, 11.88, 43.46], [283, 283, 12.3, 42.5]]),
  at('King Pyrrhus', 'army', [[280, 280, 16.7, 40.2], [279, 279, 15.55, 41.2], [278, 278, 15.28, 37.08], [277, 277, 12.45, 37.8], [276, 276, 15.65, 38.1], [275, 275, 14.78, 41.13]]),
  at('Carthaginian army', 'army', [[264, 264, 15.55, 38.19], [263, 261, 13.58, 37.3], [260, 256, 13.6, 37.9], [255, 255, 10.17, 36.8], [254, 251, 13.36, 38.1], [250, 248, 12.45, 37.8], [247, 245, 13.3, 38.17], [244, 241, 12.59, 38.03]]),
  at('Carthaginian fleet', 'fleet', [[260, 258, 15.24, 38.22], [257, 257, 15.04, 38.15], [256, 256, 13.95, 37.1], [250, 249, 12.5, 38.02], [247, 244, 12.4, 37.8], [241, 241, 12.2, 38], [217, 217, 11.1, 42.3]]),
  at('Illyrian raiders', 'fleet', [[230, 229, 19.9, 39.6], [219, 219, 16.6, 43.2]]),
  at('Gallic army', 'army', [[225, 225, 11.2, 42.55], [200, 199, 10.02, 45.13], [194, 194, 9.7, 45.05], [193, 193, 10.93, 44.65]]),
  at('Hannibal’s army', 'army', [[218, 218, 9.6, 45], [217, 217, 12.1, 43.2], [216, 216, 16.13, 41.3], [215, 214, 14.25, 41.08], [213, 212, 17.24, 40.47], [211, 211, 12.55, 41.9], [210, 208, 15.8, 40.6], [207, 203, 17.12, 39.08], [202, 202, 9, 35.9]]),
  at('Hasdrubal’s army', 'army', [[207, 207, 12.95, 43.73]]),
  at('Carthaginians in Spain', 'army', [[218, 218, 1.1, 41.2], [217, 216, .9, 40.7], [215, 213, .52, 40.81], [212, 209, -3.3, 38], [208, 207, -3.6, 38], [206, 206, -5.98, 37.52]]),
  at('King Philip', 'army', [[214, 205, 19.45, 40.7], [200, 199, 20.9, 40.9], [198, 198, 20, 40.3], [197, 197, 22.4, 39.4]]),
  at('King Antiochus', 'army', [[191, 191, 22.54, 38.8], [190, 190, 27.45, 38.6]]),
  at('Ligurian war bands', 'army', [[187, 180, 9.7, 44.25]]),
  at('Histrian war bands', 'army', [[178, 177, 13.75, 45.6]]),
  at('King Perseus', 'army', [[171, 169, 22.4, 39.8], [168, 168, 22.6, 40.37]]),
  at('Army of Carthage', 'army', [[149, 146, 10.32, 36.8]]),
  at('Viriathus', 'army', [[147, 139, -5.5, 37.9]]),
  at('Numantines', 'army', [[143, 133, -2.44, 41.81]]),
  at('Rebel slaves of Sicily', 'army', [[135, 132, 14.28, 37.57], [104, 101, 13.9, 37.6]]),
  at('King Jugurtha', 'army', [[111, 106, 6.6, 36.4]]),
  at('Cimbri and Teutones', 'army', [[109, 107, 4.8, 45], [105, 105, 4.8, 44.14], [102, 102, 5.45, 43.53], [101, 101, 8.42, 45.32]]),
  at('The Italian allies', 'army', [[91, 91, 13.58, 42.85], [90, 90, 13.84, 42.12], [89, 89, 13.58, 42.85], [88, 88, 14.7, 41.5]]),
  at('King Mithridates', 'army', [[88, 88, 29, 40], [87, 86, 23.72, 37.98], [74, 73, 27.9, 40.4], [72, 71, 35.4, 41.2]]),
  at('Army of Sulla', 'army', [[83, 83, 14.25, 41.1], [82, 82, 12.89, 41.84]]),
  at('Spartacus', 'army', [[73, 73, 14.43, 40.82], [72, 72, 10.92, 44.65], [71, 71, 15.65, 38.11]]),
  at('Pirate squadrons', 'fleet', [[100, 100, 13.5, 38.6], [80, 80, 13.5, 38.6], [75, 68, 13.5, 38.6]]),
  at('Caesar’s army', 'army', [[49, 49, 17.94, 40.64], [48, 48, 22.4, 39.3]]),
  at('Army of the Pompeians', 'army', [[49, 49, .62, 41.6], [46, 46, 11.05, 35.6], [45, 45, -4.9, 37.3]]),
  at('Army of Antony', 'army', [[43, 43, 10.93, 44.65], [41, 41, 12.39, 43.11]]),
  at('Fleet of Sextus Pompeius', 'fleet', [[42, 36, 15.4, 38.3]])
]);
/** Those in the field in a year: `{label, kind, lon, lat}`. */
export const armiesOf = year => ARMIES.flatMap(({ label, kind, track }) => { const p = track.find(([y]) => y === year); return p ? [{ label, kind, lon: p[1], lat: p[2] }] : []; });
/** Roman miles between two points given as [longitude, latitude]. */
export function miles([lon, lat], [x, y]) { const k = Math.PI / 180, c = Math.cos((lat + y) / 2 * k); return Math.round(Math.hypot((lon - x) * c, lat - y) * 111.2 / 1.48); }
/** An army by its name inside a sentence: the Gallic army, King Philip, Hannibal’s army. */
export const named = label => /’s |^King |^(Spartacus|Viriathus)/.test(label) ? label : `the ${label.replace(/^The /, '')}`;
