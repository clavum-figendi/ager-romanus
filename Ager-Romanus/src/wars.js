// Where the enemies of Rome stood, year by year BCE, as the historians place them: a battle, a siege or winter quarters stands for
// the season. Positions are those of the places named; between two of them the army is shown where it was last reported.
/** Places are [first year, last year, longitude, latitude, day of the first year]; days run from 1 March, by the sun. */
const at = (label, kind, places) => Object.freeze({ label, kind, track: Object.freeze(places.flatMap(([from, to, lon, lat, day = 0]) => Array.from({ length: from - to + 1 }, (_, i) => Object.freeze([from - i, i ? 0 : day, lon, lat])))) });
/** The day on which it was beaten, disbanded or shipped away. */
const gone = (year, day) => [year, year, null, null, day];
export const ARMIES = Object.freeze([
  // A few dated reports, with blank years between them. Palaepolis,
  // Caudium, Fregellae and Lautulae are approximate locations (Livy
  // 8.22–26, 9.2–6, 9.12, 9.23–25, 9.28). No itinerary is inferred.
  at('Samnite army', 'army', [[326, 326, 14.24, 40.84, 74], [321, 321, 14.56, 41.04, 104], [320, 320, 13.53, 41.55, 86], [315, 315, 13.29, 41.34, 113], [313, 313, 13.53, 41.55], gone(313, 127), [298, 297, 14.5, 41.6, 60], [296, 296, 11.9, 42.9], [295, 295, 12.9, 43.4], [294, 294, 15.33, 41.5], [293, 293, 14.3, 41.75], [292, 290, 14.5, 41.6]]),
  at('Senones and Boii', 'army', [[284, 284, 11.88, 43.46], [283, 283, 12.3, 42.5]]),
  at('King Pyrrhus', 'army', [[280, 280, 16.7, 40.2, 90], [279, 279, 15.55, 41.2], [278, 278, 15.28, 37.08], [277, 277, 12.45, 37.8], [276, 276, 15.65, 38.1], [275, 275, 14.78, 41.13], gone(275, 180)]),
  at('Carthaginian army', 'army', [[264, 264, 15.55, 38.19], [263, 261, 13.58, 37.3], [260, 256, 13.6, 37.9], [255, 255, 10.17, 36.8], [254, 251, 13.36, 38.1], [250, 248, 12.45, 37.8], [247, 245, 13.3, 38.17], [244, 241, 12.59, 38.03], gone(241, 60)]),
  // Seventy ships lay off Pisae and Cosa in the summer of 217 (Polybius 3.96; Livy 22.11).
  at('Carthaginian fleet', 'fleet', [[260, 258, 15.24, 38.22], [257, 257, 15.04, 38.15], [256, 256, 13.95, 37.1], [250, 249, 12.5, 38.02], [247, 244, 12.4, 37.8], [241, 241, 12.2, 38], gone(241, 12), [217, 217, 11.1, 42.3, 85], gone(217, 135)]),
  at('Illyrian raiders', 'fleet', [[230, 229, 19.9, 39.6], [219, 219, 16.6, 43.2]]),
  at('Gallic army', 'army', [[225, 225, 11.2, 42.55], [200, 199, 10.02, 45.13, 90], [194, 194, 9.7, 45.05], [193, 193, 10.93, 44.65]]),
  // Saguntum and New Carthage; over the Ebro in June 218, the Rhône in late summer, the Alps by November, the Trebia in December (Polybius 3.35–74).
  // In 217 Trasimene, the Adriatic, the Falernian fields and Gerunium (3.77–102); in 216 Cannae and then Capua (3.107; Livy 23.2–10).
  at('Hannibal’s army', 'army', [[219, 219, -.28, 39.68, 60], [218, 218, -.98, 37.6], [218, 218, 1, 41.7, 100], [218, 218, 4.7, 44, 165], [218, 218, 7.68, 45.07, 245], [218, 218, 9.6, 45, 262],
    [217, 217, 9.6, 45], [217, 217, 12.1, 43.2, 100], [217, 217, 14, 42.7, 125], [217, 217, 14.2, 41.2, 165], [217, 217, 14.95, 41.7, 215], [216, 216, 14.95, 41.7], [216, 216, 16.13, 41.3, 95], [216, 215, 14.25, 41.08, 200], [214, 214, 14.25, 41.08], [213, 212, 17.24, 40.47],
    // From Tarentum to Capua, to the gates of Rome, and down to Rhegium (Livy 26.5–12).
    [211, 211, 17.24, 40.47], [211, 211, 14.25, 41.08, 95], [211, 211, 12.55, 41.9, 115], [211, 211, 15.65, 38.11, 135], [210, 208, 15.8, 40.6], [207, 203, 17.12, 39.08], [203, 203, 10.6, 35.8, 220], [202, 202, 10.6, 35.8], [202, 202, 9, 35.9, 195]]),
  // Before Placentia in the spring, and dead on the Metaurus on 22 June (Livy 27.39, 27.46–49; Ovid, Fasti 6.770).
  at('Hasdrubal’s army', 'army', [[207, 207, 9.7, 45.05, 45], [207, 207, 12.95, 43.73, 95], gone(207, 112)]),
  // Hannibal left Hasdrubal the command in Spain when he marched. Hanno stayed north of the Ebro and was beaten at Cissa in the autumn; Hasdrubal
  // went back behind the river (Polybius 3.33–35, 3.76).
  at('Carthaginians in Spain', 'army', [[218, 218, -.98, 37.6, 100], [218, 218, 1.1, 41.35, 150], [218, 218, .7, 40.75, 250], [217, 216, .9, 40.7], [215, 213, .52, 40.81], [212, 209, -3.3, 38], [208, 207, -3.6, 38], [206, 206, -5.98, 37.52], gone(206, 180)]),
  at('King Philip', 'army', [[214, 205, 19.45, 40.7], [200, 199, 20.9, 40.9, 60], [198, 198, 20, 40.3], [197, 197, 22.4, 39.4], gone(197, 120)]),
  at('King Antiochus', 'army', [[192, 192, 22.95, 39.36, 230], [191, 191, 22.54, 38.8], [191, 191, 27.34, 37.94, 60], [190, 190, 27.45, 38.6]]),
  // Mutina taken in the winter of 177, the mountains Ballista and Letum, and the fields of Luna (Livy 41.14–19).
  at('Ligurian war bands', 'army', [[187, 180, 9.7, 44.25], [177, 176, 10.93, 44.65, 270], [176, 176, 10.55, 44.42, 100], [175, 175, 10.05, 44.15, 50], gone(175, 130)]),
  at('Histrian war bands', 'army', [[178, 177, 13.75, 45.6, 60], gone(177, 150)]),
  at('King Perseus', 'army', [[171, 169, 22.4, 39.8, 60], [168, 168, 22.6, 40.37], gone(168, 112)]),
  at('Army of Carthage', 'army', [[149, 146, 10.32, 36.8, 90], gone(146, 150)]),
  at('Viriathus', 'army', [[147, 139, -5.5, 37.9]]),
  at('Numantines', 'army', [[143, 133, -2.44, 41.81], gone(133, 200)]),
  at('Rebel slaves of Sicily', 'army', [[135, 132, 14.28, 37.57], gone(132, 200), [104, 101, 13.9, 37.6]]),
  at('King Jugurtha', 'army', [[111, 105, 6.6, 36.4, 90], gone(105, 60)]),
  // After Arausio they laid waste the land between the Rhône and the Pyrenees, and went over into Spain and back (Livy, Periochae 67).
  at('Cimbri and Teutones', 'army', [[109, 107, 4.8, 45], [105, 105, 4.8, 45], [105, 105, 4.8, 44.14, 205], [105, 104, 2.75, 43.3, 235], [104, 104, -1.6, 41.7, 90], [103, 103, 1.1, 49.2], [102, 102, 4.7, 44.2], [102, 102, 5.45, 43.53, 190], [101, 101, 8.42, 45.32], gone(101, 150)]),
  at('The Italian allies', 'army', [[91, 91, 13.58, 42.85, 240], [90, 90, 13.84, 42.12], [89, 89, 13.58, 42.85], [88, 88, 14.7, 41.5]]),
  at('King Mithridates', 'army', [[88, 88, 29, 40], [87, 87, 23.72, 37.98], [86, 86, 22.85, 38.5], [74, 73, 27.9, 40.4], [72, 71, 35.4, 41.2]]),
  at('Army of Sulla', 'army', [[83, 83, 17.94, 40.64, 30], [83, 82, 14.25, 41.1, 85], [82, 82, 12.89, 41.84, 50], gone(82, 241)]),
  // Beaten before Rome, he crossed to Sardinia and died there; Perperna took his men to Spain (Appian, Civil Wars 1.107).
  at('Army of Lepidus', 'army', [[77, 77, 12.3, 42.05], [77, 76, 8.5, 39.9, 150], gone(76, 60)]),
  // Vesuvius, Forum Annii, the winter about Thurii; north as far as Mutina and back to Thurii; the strait, and the end at the springs of the Silarus
  // (Florus 2.8; Sallust, Histories 3; Plutarch, Crassus 9–11; Appian, Civil Wars 1.116–120).
  at('Spartacus', 'army', [[73, 73, 14.43, 40.82, 120], [73, 73, 15.5, 40.45, 210], [73, 72, 16.5, 39.92, 290], [72, 72, 13.3, 42.8, 70], [72, 72, 10.92, 44.65, 110], [72, 72, 13.4, 42.9, 165], [72, 72, 16.35, 39.8, 205], [72, 72, 15.8, 38.3, 290], [71, 71, 15.4, 40.6], gone(71, 40)]),
  at('Pirate squadrons', 'fleet', [[100, 100, 13.5, 38.6], [80, 80, 13.5, 38.6], [75, 68, 13.5, 38.6]]),
  at('Caesar’s army', 'army', [[50, 50, 12.57, 44.06, 265], [49, 49, 17.94, 40.64], [48, 48, 22.4, 39.3], gone(48, 98)]),
  at('Army of the Pompeians', 'army', [[49, 49, .62, 41.6], gone(49, 205), [46, 46, 11.05, 35.6], [45, 45, -4.9, 37.3], gone(45, 60)]),
  // Mutina, the Ligurian coast, Forum Iulii, Lepidus’ camp behind the Isara, and Bononia (Cicero, Letters to Friends 10; Appian, Civil Wars 3.49–97). Perusia is his brother’s.
  at('Army of Antony', 'army', [[44, 43, 10.93, 44.65, 285], [43, 43, 8.45, 44.27, 55], [43, 43, 6.7, 43.45, 75], [43, 43, 5.5, 44.9, 97], [43, 43, 11.34, 44.5, 215], gone(43, 268), [41, 41, 12.39, 43.11, 200], gone(41, 350), [31, 31, 20.72, 38.93, 30], gone(31, 182)]),
  // Athens, Apollonia, Macedonia, Sardis and Philippi (Plutarch, Brutus 24–53).
  at('Army of Brutus', 'army', [[44, 44, 23.72, 37.98, 215], [44, 44, 22.95, 40.64, 300], [43, 43, 19.47, 40.72], [43, 43, 23.9, 40.95, 60], [42, 42, 28.04, 38.49], [42, 42, 24.28, 41.01, 195], gone(42, 234)]),
  at('Fleet of Sextus Pompeius', 'fleet', [[42, 36, 15.4, 38.3], gone(36, 183)])
]);
/** Those in the field on a day of a year: `{label, kind, lon, lat}`. */
export const armiesOf = (year, day = 0) => ARMIES.flatMap(({ label, kind, track }) => { const [, , lon = null, lat] = track.findLast(([y, d]) => y === year && d <= day) ?? []; return lon === null ? [] : [{ label, kind, lon, lat }]; });
/** Roman miles between two points given as [longitude, latitude]. */
export function miles([lon, lat], [x, y]) { const k = Math.PI / 180, c = Math.cos((lat + y) / 2 * k); return Math.round(Math.hypot((lon - x) * c, lat - y) * 111.2 / 1.48); }
/** An army by its name inside a sentence: the Gallic army, King Philip, Hannibal’s army. */
export const named = label => /’s |^King |^(Spartacus|Viriathus)/.test(label) ? label : `the ${label.replace(/^The /, '')}`;
