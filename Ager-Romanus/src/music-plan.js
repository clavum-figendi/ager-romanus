// Which music belongs where. Every town has pieces of its own, and every kind of place a temper: a house is quiet, a street is busy, the
// open country is wide. Pure: recorded-score.js plays what stands here, and city-sounds.js holds the recordings.
const ITALIC = 'italic', GREEK = 'greek', GALLIC = 'gallic', WEST = 'west';

/** The towns: the people whose music is mixed with the common stock, and the pieces heard on the title page and over the town itself. */
const TOWNS = Object.freeze({
  cosa: [ITALIC, 'etruscan-hills', 'salt-road', 'mediterranean', 'juno'],
  ostia: [ITALIC, 'alba-longa', 'lamps-on-the-tiber', 'governor', 'mediterranean'],
  tarracina: [ITALIC, 'waters-edge', 'salt-road', 'alba-longa', 'mediterranean'],
  fregellae: [ITALIC, 'mountain-idyll', 'ingenuity', 'elysian', 'governor'],
  'alba-fucens': [ITALIC, 'mountain-idyll', 'honor', 'juno', 'elysian'],
  muranum: [ITALIC, 'salt-road', 'mountain-idyll', 'harvest', 'ingenuity'],
  luna: [ITALIC, 'macra', 'etruscan-hills', 'waters-edge', 'juno'],
  aleria: [ITALIC, 'two-horns', 'etruscan-hills', 'mediterranean', 'honor'],
  placentia: [GALLIC, 'cisalpine', 'waters-edge', 'northern-frontier', 'governor'],
  aquileia: [GALLIC, 'northern-frontier', 'cisalpine', 'mediterranean', 'sunrise'],
  narbo: [GALLIC, 'celtica', 'waters-edge', 'mediterranean', 'ingenuity'],
  lugdunum: [GALLIC, 'sunrise', 'celtica', 'waters-edge', 'governor'],
  equestris: [GALLIC, 'waters-edge', 'northern-frontier', 'sunrise', 'celtica'],
  paestum: [GREEK, 'helen', 'olive-courts', 'city-state', 'juno'],
  copia: [GREEK, 'five-beat-paean', 'helen', 'harvest', 'olive-courts'],
  brundisium: [GREEK, 'mediterranean', 'helen', 'honor', 'city-state'],
  agyrium: [GREEK, 'harvest', 'olive-courts', 'hellespont', 'city-state'],
  puteoli: [GREEK, 'olive-courts', 'lamps-on-the-tiber', 'mediterranean', 'elysian'],
  corinth: [GREEK, 'city-state', 'hellespont', 'elysian', 'helen'],
  sinope: [GREEK, 'expedition', 'hellespont', 'elysian', 'city-state'],
  buthrotum: [GREEK, 'pelodes', 'five-beat-paean', 'hellespont', 'elysian'],
  carthage: [WEST, 'every-corner', 'atlas', 'harsh-lands', 'mediterranean'],
  carteia: [WEST, 'pillars', 'harsh-lands', 'warhorse', 'mediterranean'],
  palma: [WEST, 'warhorse', 'pillars', 'mediterranean', 'every-corner'],
  turris: [WEST, 'three-pipes', 'pillars', 'mediterranean', 'atlas'],
  tarraco: [WEST, 'harsh-lands', 'warhorse', 'honor', 'atlas'],
  italia: [ITALIC, 'salt-road', 'governor', 'juno', 'ingenuity']
});

/** The kinds of place: what is heard there in every country, and what each country adds. */
// Documentary performances stay in the manual player. The stele is Imperial, and
// the Delphic hymn postdates many starts. A playlist has no year to test.
export const CONCERT_ONLY = Object.freeze(['seikilos', 'seikilos-sung', 'seikilos-midi', 'delphic-hymn']);
const PLACES = Object.freeze({
  town: { common: ['governor', 'juno', 'ingenuity'], greek: ['helen'], gallic: ['cisalpine'], west: ['atlas'] },
  street: { common: ['via', 'harvest'], italic: ['ingenuity', 'olive-courts'], greek: ['hellespont', 'olive-courts'], gallic: ['celtica', 'cisalpine'], west: ['every-corner', 'pillars'] },
  house: { common: ['atrium', 'lamps-on-the-tiber'], italic: ['olive-courts', 'juno'], greek: ['lyre-at-dusk', 'city-state'], gallic: ['harvest-moon', 'waters-edge'], west: ['warhorse', 'olive-courts'] },
  forum: { common: ['rostra', 'honor'], italic: ['governor', 'ingenuity'], greek: ['city-state', 'helen'], gallic: ['governor', 'northern-frontier'], west: ['governor', 'atlas'] },
  temple: { common: ['ara'], italic: ['alba-longa', 'etruscan-hills'], greek: ['five-beat-paean', 'lyre-at-dusk'], gallic: ['mountain-idyll', 'alba-longa'], west: ['alba-longa', 'pillars'] },
  tavern: { common: ['caupona', 'salt-road'], italic: ['harvest'], greek: ['lyre-at-dusk', 'olive-courts'], gallic: ['celtica', 'harvest-moon'], west: ['atlas'] },
  granary: { common: ['ager', 'salt-road'], italic: ['etruscan-hills'], greek: ['olive-courts'], gallic: ['harvest-moon'], west: ['harsh-lands'] },
  country: { common: ['ager', 'elysian'], italic: ['mountain-idyll', 'harvest'], greek: ['harvest', 'helen'], gallic: ['sunrise', 'waters-edge', 'carnyx'], west: ['pillars', 'warhorse'] },
  sea: { common: ['mare', 'mediterranean'], italic: [], greek: ['hellespont'], gallic: [], west: ['every-corner'] },
  world: { common: ['mare', 'mediterranean', 'honor'], italic: ['ingenuity'], greek: ['expedition', 'hellespont'], gallic: ['northern-frontier'], west: ['atlas', 'every-corner'] }
});
export const SCENES = Object.freeze(['title', ...Object.keys(PLACES)]);
export const THEMED = Object.freeze(Object.keys(TOWNS));

/** What may be heard at a kind of place in a town, the town's own pieces first. An unknown town hears what is common to Italy. */
export function playlist(scene, town) {
  const [people, ...own] = TOWNS[town] ?? TOWNS.italia, here = PLACES[scene];
  return [...new Set(!here ? own : [...(scene === 'town' ? own : []), ...here.common, ...(here[people] ?? [])])];
}

/** How loud each recording is as a whole, in LUFS, so that one piece can follow another without a leap. */
const LOUD = Object.freeze({
  'lyre-at-dusk': -19, governor: -12.5, ingenuity: -13.2, harvest: -17, juno: -16.8, helen: -13.8, celtica: -12.7, hellespont: -17.1, atlas: -13.9, honor: -16.2, mediterranean: -16.6, elysian: -14.9,
  'waters-edge': -14.3, sunrise: -13.4, cisalpine: -11.5, pillars: -16.1, 'harsh-lands': -14.8, 'city-state': -13.9, warhorse: -12.9, 'every-corner': -17.4, 'harvest-moon': -15, expedition: -17.4,
  'northern-frontier': -18.5, 'salt-road': -19.7, 'olive-courts': -18.2, 'lamps-on-the-tiber': -20.2, 'etruscan-hills': -18.5, 'mountain-idyll': -17.8, 'alba-longa': -14.2, seikilos: -17.1,
  'seikilos-sung': -10.9, 'seikilos-midi': -21.8, 'delphic-hymn': -17.2, carnyx: -15.5, atrium: -19.6, via: -18.1, rostra: -18.2, ara: -19.1, caupona: -17.4, ager: -19.1, mare: -18.8,
  'five-beat-paean': -19, 'three-pipes': -19, 'two-horns': -19, macra: -18.9, pelodes: -19
}), EVEN = -16, LEVEL = .5;
/** The gain at which a piece sounds as loud as the others. */
export const levelOf = key => Math.min(.95, LEVEL * 10 ** ((EVEN - (LOUD[key] ?? EVEN)) / 20));

const PUBLIC = /^(forum|comitium|basilica|curia|macellum)$/, SACRED = /^(temple|capitolium|sanctuary|shrine)$/, REACH = 2;
/** What the street is just here: the nearest forum or temple within two parcels gives its name to the place. */
export function streetMusic(map, x, z) {
  const i = Math.floor(x), j = Math.floor(z);
  let found = 'street', least = REACH + .5;
  for (let q = Math.max(0, j - REACH); q <= Math.min(map.height - 1, j + REACH); q++) for (let p = Math.max(0, i - REACH); p <= Math.min(map.width - 1, i + REACH); p++) {
    const b = map.tiles[q * map.width + p]?.building, scene = !b || b.progress < 100 ? null : PUBLIC.test(b.type) ? 'forum' : SACRED.test(b.type) ? 'temple' : null, far = Math.hypot(p + .5 - x, q + .5 - z);
    if (scene && far < least) { least = far; found = scene; }
  }
  return found;
}
