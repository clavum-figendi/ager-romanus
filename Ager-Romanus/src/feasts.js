// The feasts of the town's year as they are seen, heard and worn. The twelve that a council votes money for belong to the rules
// (house.js FERIAE). The others here are kept in the houses, the workshops and the quarters whether anybody pays or not; they cost nothing and
// change nothing. A Greek city has its own: Agyrium's are described by Diodorus, who was born there. Read from the calendar, never written.
import { civil } from './civil-calendar.js';
import { FERIAE, feria, feriaOn, greekCity } from './house.js';

/** What is done on each day, and who says so. */
export const FERIA_RITES = Object.freeze({
  'the Kalends of March': 'The old new year. Fresh laurel is hung at the priests’ doors and the council house, Vesta’s fire is lit anew, and the matrons bring gifts to Juno (Ovid, Fasti 3.135–150, 229–258).',
  'the Liberalia': 'Old women crowned with ivy sit through the town with honey cakes and a little hearth, offering for each buyer; boys of age put on the plain toga of a man (Varro, On the Latin Language 6.14; Ovid, Fasti 3.761–788).',
  'the Cerialia': 'The town wears white for Ceres, who gave the grain, and offers her spelt, salt and incense (Ovid, Fasti 4.393–416, 619–620).',
  'the Parilia': 'Shepherds sweep the folds, purify the flocks with sulphur smoke and leap three times through burning straw (Ovid, Fasti 4.721–806).',
  'the Robigalia': 'A procession in white goes out to the grove of Robigus to pray that the rust spare the standing wheat (Ovid, Fasti 4.905–942).',
  'the Vestalia': 'Matrons walk barefoot to Vesta. The mills stand idle, and the asses that turn them are hung with garlands and loaves (Ovid, Fasti 6.311–318, 395–398).',
  'the Vinalia': 'A feast for the ripening vintage. Jupiter’s priest opens the grape harvest with the sacrifice of a lamb, and at Tusculum no new wine may be carried into town before the Vinalia are proclaimed; the market-gardeners keep holiday (Varro, On the Latin Language 6.16, 6.20).',
  'the Consualia': 'The feast of Consus, when the harvest is in. Horses, mules and asses rest from work and are crowned with flowers (Plutarch, Roman Questions 48).',
  'the Meditrinalia': 'The new wine is tasted with the old, as a medicine: “New wine, old wine I drink; of new sickness, old sickness I am cured” (Varro, On the Latin Language 6.21).',
  'the Saturnalia': 'After the sacrifice a public banquet, and the shout of “Io Saturnalia” day and night; slaves dine with their masters (Livy 22.1.19–20; Seneca, Letters 47.14).',
  'the Compitalia': 'Each neighbourhood feasts at its crossroads shrine, slaves with the rest; a woollen doll is hung there for every free person of the house and a ball for every slave (Dionysius of Halicarnassus 4.14; Festus, on pilae).',
  'the Terminalia': 'Neighbours meet at the boundary stone, garland it from either side, and share the sacrifice and the meal (Ovid, Fasti 2.639–684).',
  'the Quinquatrus': 'Five days for Minerva. Weavers, fullers, painters and smiths put down their tools, and the schoolmaster is paid his fee (Ovid, Fasti 3.809–834; Varro, On the Latin Language 6.14).',
  'the Lemuria': 'At midnight the father of the house walks barefoot, spits nine black beans behind him without looking round, beats bronze, and tells the ghosts of the family nine times to go (Ovid, Fasti 5.429–444).',
  'the Matralia': 'Married women carry cakes baked in an earthen pan to Mater Matuta, and pray for their sisters’ children before their own (Ovid, Fasti 6.475–562; Varro, On the Latin Language 5.106).',
  'the Little Quinquatrus': 'The pipers have the day. They go about the streets in masks and long dresses, as they did when they were brought home drunk from Tibur in a waggon (Livy 9.30; Ovid, Fasti 6.651–692).',
  'the Neptunalia': 'In the worst of the heat people put up huts of leafy branches and drink in the shade (Festus, on umbrae; Horace, Odes 3.28).',
  'the Volcanalia': 'Fires are lit, and small live fish are thrown into them in place of the people’s own lives (Varro, On the Latin Language 6.20; Festus, on piscatorii ludi).',
  'the Fontinalia': 'Garlands are thrown into the springs, and the wells wear crowns (Varro, On the Latin Language 6.22).',
  'the Armilustrium': 'The year’s fighting is over. Men with wreaths on bring out their arms to be cleansed before they are hung up (Varro, On the Latin Language 6.22; Plutarch, Romulus 23).',
  'the sowing holiday': 'When the seed is in, the oxen stand crowned at a full manger and the plough hangs on its post. The priests choose the day every year (Ovid, Fasti 1.657–704; Varro, On the Latin Language 6.26).',
  'the Parentalia': 'Nine days for the dead of the family. The temples are shut, nobody marries, and at every tomb there are violets, salt and bread soaked in wine on a tile (Ovid, Fasti 2.533–570).',
  'the games of Heracles': 'Athletes run and wrestle, boys cut for Iolaus the hair they have let grow, and slaves and free men eat at one table (Diodorus 4.24, who came from Agyrium).',
  'the homecoming of Kore': 'The ears are ripe, and Kore comes up from below. The first sheaves are carried to her and to her mother (Diodorus 5.4).',
  'the sowing feast of Demeter': 'Ten days of old customs at the sowing. People say shocking things to one another, because that was what made the goddess laugh (Diodorus 5.4).'
});

/** `[month from March, day, name]` of what nobody votes for. The sowing holiday had no fixed day; the days of the Greek feasts are not recorded beyond the season. */
const QUIET = [[0, 19, 'the Quinquatrus'], [2, 9, 'the Lemuria'], [3, 11, 'the Matralia'], [3, 13, 'the Little Quinquatrus'], [4, 23, 'the Neptunalia'], [5, 23, 'the Volcanalia'], [7, 13, 'the Fontinalia'], [7, 19, 'the Armilustrium'], [10, 24, 'the sowing holiday'], [11, 13, 'the Parentalia']];
const GREEK = [[3, 5, 'the homecoming of Kore'], [5, 10, 'the games of Heracles'], [7, 20, 'the sowing feast of Demeter']];
/**
 * How each looks: its scene (scene-feasts.js) and where that stands, the days it is to be seen, what is heard (`festival`, `vintage`, `mourning`), and what
 * people wear: something on the head for so many in a hundred, and a colour for so many.
 */
const LOOKS = Object.freeze({
  'the Kalends of March': ['laurel', 'temple', 2, 'festival', { wreath: 25 }], 'the Quinquatrus': ['craftsmen', 'workshop', 5, 'festival', { wreath: 15 }], 'the Liberalia': ['cakes', 'forum', 1, 'festival', { ivy: 35 }],
  'the Cerialia': ['whites', 'temple', 1, 'festival', { white: 75 }], 'the Parilia': ['leaping', 'meadow', 1, 'festival', { wreath: 40 }], 'the Robigalia': ['blight', 'acre', 1, 'mourning', { white: 30 }], 'the Lemuria': [null, null, 1, 'mourning', {}],
  'the Vestalia': ['asses', 'market', 2, 'festival', { wreath: 20 }], 'the Matralia': ['matrons', 'temple', 1, 'festival', {}], 'the Little Quinquatrus': ['pipers', 'forum', 1, 'festival', { gay: 30 }], 'the Neptunalia': ['bowers', 'waterside', 2, 'festival', { wreath: 25 }],
  'the Vinalia': ['firstwine', 'temple', 1, 'vintage', { wreath: 25 }], 'the Consualia': ['hides', 'country', 1, 'festival', { wreath: 40 }], 'the Volcanalia': ['fishfire', 'waterside', 1, 'vintage', {}], 'the Meditrinalia': ['tasting', 'market', 1, 'vintage', { wreath: 15 }],
  'the Fontinalia': ['wells', 'forum', 1, 'vintage', { wreath: 35 }], 'the Armilustrium': ['cleansing', 'gate', 1, 'mourning', { wreath: 30 }], 'the Saturnalia': ['saturnalia', 'forum', 5, 'festival', { cap: 70 }], 'the Compitalia': ['crossroads', 'crossing', 2, 'festival', { wreath: 25 }],
  'the sowing holiday': ['manger', 'meadow', 2, 'vintage', { wreath: 15 }], 'the Parentalia': ['tombs', 'country', 9, 'mourning', { dark: 35 }], 'the Terminalia': ['boundary', 'acre', 1, 'festival', { wreath: 25 }],
  'the games of Heracles': ['heracles', 'forum', 3, 'festival', { wreath: 40 }], 'the homecoming of Kore': ['sheaves', 'temple', 2, 'festival', { white: 40 }], 'the sowing feast of Demeter': ['jesting', 'forum', 10, 'vintage', { wreath: 30 }]
});
export const FEAST_NAMES = Object.freeze(Object.keys(LOOKS));
/** The feast that begins on a day, whoever keeps it: `{ name, title, text, scene, where, days, sound, wear }`, or null. */
export function feastOn(w, day) {
  const greek = greekCity(w), c = civil(day, w.startYearBCE, !w.options.constitutionRevision), name = greek ? GREEK.find(f => f[0] === c.month && f[1] === c.day)?.[2] : feria(w, day)?.[2] ?? QUIET.find(f => f[0] === c.month && f[1] === c.day)?.[2]; if (!name) return null;
  const [scene, where, days, sound, wear] = LOOKS[name]; return { name, title: name.replace(/^t/, 'T'), text: FERIA_RITES[name], scene, where, days, sound, wear, day, art: 'feast-' + name.replace(/^the /, '').replace(/ /g, '-').toLowerCase() };
}
// A rite may fall due without being kept. Keep the calendar distinct from the street.
export function keptFeast(w, day) {
  const feast = feastOn(w, day);
  // A free town has no council budget. Its rites are part of the scenery.
  if (!feast || !VOTED.has(feast.name) || !w.settlement?.realm) return feast;
  if (!feriaOn(w, day) || w.events?.some(x => x.day === day && x.title === feast.title + ' unkept')) return null;
  return feast;
}
const LONGEST = Math.max(...FEAST_NAMES.map(n => LOOKS[n][2])), known = new WeakMap();
/** The feast that is going on, the newest first, looked for once a day. */
export function feastNow(w) {
  if (!w.options) return null;
  const had = known.get(w.map), plan = w.settlement?.realm?.sacra, latest = w.events?.[0];
  if (had?.day === w.day && had.start === w.startYearBCE && had.plan === plan && had.latest === latest) return had.feast;
  let feast = null; for (let back = 0; back < LONGEST && back <= w.day && !feast; back++) { const f = keptFeast(w, w.day - back); if (f && back < f.days) feast = f; }
  if (w.map) known.set(w.map, { day: w.day, start: w.startYearBCE, plan, latest, feast }); return feast;
}
/** Those of the rules, for whoever asks which are paid for. */
export const VOTED = new Set(FERIAE.map(f => f[2]));
