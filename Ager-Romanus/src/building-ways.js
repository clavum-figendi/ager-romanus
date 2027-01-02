// How each place builds: which houses stand there for poor, middling and landed families, what their walls are made of under
// the plaster, how they are roofed and painted, and how the weather treats them. Presentation only; the rules never read this.
// The notes say what each entry rests on. Where a town's own houses are not known, those of its neighbours stand in.
import * as THREE from 'three';
import { SURFACES, houseColours } from './forge.js';
import { localPlan } from './house-plans.js';
import { noise } from './scene-model.js';

// Earth colours on lime, the common paints of the period: white, yellow and red ochre, rose, a grey from soot.
const WHITE = '#fbf6e8', CREAM = '#f4e8cb', YELLOW = '#e6bf7c', SAND = '#e9d2a6', ROSE = '#e2b596', GREY = '#d9d5c9', RED = '#a04a39', OX = '#743229', OCHRE = '#c58f45', SOOT = '#5a5048', NONE = null;
const ROMAN = { walls: [WHITE, WHITE, CREAM, CREAM, SAND, YELLOW, ROSE, GREY], dados: [RED, RED, RED, OX, OCHRE, SOOT, NONE, RED] };
const way = (spec, base = {}) => Object.freeze({ core: 'rubble', rock: 'karst', cover: { tile: 1 }, arch: 'roman', damp: .3, steep: 1, ...ROMAN, stuff: {}, ...base, ...spec });
const ITALIC = way({ poor: { cottage: 5, row: 2, angled: 2 }, plain: { storeyed: 3, angled: 3, row: 2, hipped: 2, tenement: 1, cottage: 1 }, rich: { atrium: 4, hipped: 2 } });
const GREEK = way({ core: 'adobe', walls: [WHITE, WHITE, CREAM, CREAM, SAND, YELLOW, GREY, WHITE], dados: [NONE, OCHRE, RED, NONE, SOOT, NONE, OCHRE, NONE], poor: { cottage: 5, pastas: 2, row: 2 }, plain: { pastas: 6, row: 2, angled: 1, cottage: 1 }, rich: { pastas: 3, atrium: 2 } });
const PUNIC = way({ core: 'adobe', cover: { flat: 1 }, damp: .05, walls: [WHITE, WHITE, WHITE, CREAM, CREAM, SAND, ROSE, GREY], dados: [NONE, NONE, NONE, NONE, GREY, NONE, ROSE, NONE], poor: { cottage: 4, terraced: 3 }, plain: { terraced: 4, cottage: 2, row: 1 }, rich: { terraced: 3, piercourt: 2 } });

// Regional analogies for the two foundations. At Fregellae the three
// courses of tile are attested on a single early house (docs/LIRIS.md).
const LOW = way({ core: 'adobe', walls: [CREAM, SAND, WHITE, YELLOW, SAND, CREAM],
  dados: [NONE, NONE, NONE, SOOT, OCHRE, RED], poor: { cottage: 3, angled: 2 },
  plain: { cottage: 2, angled: 2, strip: 2 }, rich: { hipped: 2, strip: 1 } });
const LIRIS = way({ rock: 'tuff', damp: .6, cover: { tile: 6, shingle: 3, thatch: 2 }, stuff: { adobe: .33 } }, LOW);
export const BUILDING_WAYS = Object.freeze({
  tarracina: way({ foot: 'rubble', damp: .42, cover: { tile: 7, shingle: 2, thatch: 1 }, stuff: { rubble: .2, adobe: .12 } }, LOW),
  // Latium on the Tiber: soft brown tuff from up the river, mud brick on stone footings, and roofs of fired tile early on.
  ostia: way({ core: 'adobe', rock: 'tuff', damp: .5, cover: { tile: 9, thatch: 1 } }, ITALIC),
  // Cosa's excavated houses: a socle of the local limestone, pisé or mud brick above, plaster over both (Bruno and Scott 1993).
  cosa: way({ core: 'adobe', foot: 'polygon', damp: .3, stuff: { rubble: .14 } }, ITALIC),
  // The Liris valley: tuff and limestone, atrium houses with painted terracotta already in the third century (Coarelli 1998).
  fregellae: way({ rock: 'tuff', damp: .6, poor: { cottage: 4, angled: 2, row: 1 }, plain: { hipped: 3, storeyed: 2, angled: 2, row: 2 }, rich: { atrium: 1 } }, ITALIC),
  // A thousand metres up in the Apennines: bare limestone, steep roofs, and shingles, which Pliny says roofed Rome until Pyrrhus (16.36).
  'alba-fucens': way({ damp: .8, steep: 1.35, cover: { tile: 5, shingle: 5 }, foot: 'polygon', stuff: { rubble: .38 }, poor: { cottage: 6, row: 1 }, plain: { cottage: 2, angled: 3, storeyed: 2, hipped: 2 } }, ITALIC),
  // Paestum: a Greek and Lucanian city of yellow travertine, given a Latin colony in 273.
  paestum: way({ core: 'adobe', damp: .35, arch: 'laconian', plain: { pastas: 5, angled: 2, row: 2, hipped: 1 }, rich: { pastas: 2, atrium: 2 } }, GREEK),
  // The Po at Placentia: no stone but the river's, timber, clay, and brick fired for want of anything better.
  placentia: way({ core: 'adobe', rock: 'cobble', damp: .85, steep: 1.15, cover: { tile: 5, thatch: 4, shingle: 1 }, stuff: { daub: .3 }, poor: { cottage: 4, longhouse: 2, framed: 2 }, plain: { framed: 6, row: 2, storeyed: 1 }, rich: { hipped: 2, atrium: 2, framed: 1 } }, ITALIC),
  // Aquileia behind its lagoon: gravel, timber from the Alps, and a wet climate.
  aquileia: way({ core: 'adobe', rock: 'cobble', damp: .9, steep: 1.2, cover: { tile: 6, shingle: 3, thatch: 2 }, stuff: { daub: .22 }, poor: { cottage: 4, framed: 3 }, plain: { framed: 5, row: 2, storeyed: 1, hipped: 1 }, rich: { atrium: 2, hipped: 2 } }, ITALIC),
  // The heel of Italy: pale soft calcarenite cut in blocks, often left bare, with low roofs, some of them flat.
  brundisium: way({ rock: 'tuff', damp: .12, arch: 'laconian', cover: { tile: 7, flat: 3 }, stuff: { stone: .42 }, plain: { angled: 2, row: 3, pastas: 2, hipped: 2 } }, ITALIC),
  // Puteoli on its volcanic bay: yellow tuff and the dust that sets under water, and tall lodgings over the harbour.
  puteoli: way({ rock: 'tuff', damp: .3, poor: { row: 4, cottage: 3, tenement: 2 }, plain: { tenement: 4, row: 4, storeyed: 2, hipped: 1 }, walls: [CREAM, CREAM, SAND, YELLOW, YELLOW, ROSE, WHITE, WHITE] }, ITALIC),
  // The hill towns of eastern Sicily: court houses of rubble and gypsum mortar under Sicilian-Greek tiles.
  agyrium: way({ core: 'rubble', damp: .1, stuff: { rubble: .3 }, arch: 'laconian', poor: { cottage: 6, pastas: 1 }, plain: { pastas: 4, cottage: 3, angled: 1 } }, GREEK),
  // The Iberian coast: walls of mud brick on stone, flat roofs of clay on brushwood, whitewash and red bands (Ullastret, Alorda Park).
  tarraco: way({ core: 'adobe', damp: .1, cover: { flat: 8, tile: 2 }, stuff: { adobe: .3, daub: .2 }, walls: [WHITE, WHITE, CREAM, SAND, SAND, YELLOW, WHITE, ROSE], dados: [WHITE, RED, NONE, NONE, OX, NONE, WHITE, NONE], poor: { cottage: 5, drystone: 1 }, plain: { terraced: 4, cottage: 3, row: 2, angled: 1 }, rich: { terraced: 2, hipped: 1, atrium: 1 } }, ITALIC),
  // Carteia on the Strait: a Punic town of shelly sandstone given to the sons of Roman soldiers (Livy 43.3).
  carteia: way({ rock: 'tuff', core: 'rubble', stuff: { stone: .16 }, cover: { flat: 7, tile: 3 }, rich: { terraced: 2, atrium: 1 } }, PUNIC),
  // Mallorca: great dry-stone walls of the talayot people, and beside them the colony's golden marès sandstone (Strabo 3.5.1).
  palma: way({ damp: .2, core: 'rubble', cover: { flat: 5, tile: 5 }, stuff: { stone: .3, rubble: .2 }, poor: { drystone: 6, cottage: 2 }, plain: { drystone: 2, cottage: 2, terraced: 2, angled: 2, row: 1 }, rich: { hipped: 2, atrium: 2 } }, ITALIC),
  // Languedoc: mud brick on stone socles, round-ended houses among the square ones, clay and thatch before tile (Lattes, Gailhan).
  narbo: way({ core: 'adobe', damp: .2, cover: { thatch: 5, flat: 2, tile: 4 }, stuff: { adobe: .3, daub: .25 }, dados: [NONE, NONE, RED, NONE, OCHRE, NONE, RED, NONE], poor: { apsidal: 4, cottage: 4 }, plain: { apsidal: 2, cottage: 3, row: 2, angled: 2, longhouse: 1 }, rich: { atrium: 1, hipped: 2 } }, ITALIC),
  // The confluence: posts and daub on hard grey rock, thatch and shingle; the first houses of the colony on Fourvière were timber and mud brick.
  lugdunum: way({ core: 'daub', rock: 'schist', damp: 1, steep: 1.3, cover: { thatch: 6, shingle: 3, tile: 2 }, stuff: { daub: .55 }, dados: [NONE, NONE, NONE, OX, NONE, RED, NONE, NONE], poor: { longhouse: 6, cottage: 2 }, plain: { longhouse: 4, framed: 3, row: 2, cottage: 1 }, rich: { framed: 2, hipped: 2, atrium: 1 } }, ITALIC),
  // Corinth: mud brick on poros footings under pale pitched tiles, the city's own kind; half of it still in ruins in 44.
  corinth: way({ damp: .08, arch: 'corinthian', stuff: { stone: .12, adobe: .12 } }, GREEK),
  // Carthage: pale sandstone from El Haouaria, piers of upright blocks filled with rubble, lime over all, flat roofs, the towers by the harbour lost in 146.
  carthage: way({ rock: 'tuff', core: 'rubble', stuff: { stone: .1, adobe: .16 } }, PUNIC),
  // Luna: river cobbles, clay and Apuan timber in the wettest corner of the coast. The first houses had no marble in them, and no quarry to get it from.
  luna: way({ core: 'adobe', rock: 'cobble', damp: .85, steep: 1.15, cover: { tile: 6, thatch: 3, shingle: 2 }, stuff: { daub: .18, rubble: .14 }, poor: { cottage: 5, row: 3, framed: 1 }, plain: { row: 4, storeyed: 2, angled: 2, framed: 1 }, rich: { atrium: 3, hipped: 2 } }, ITALIC),
  // Copia: a plain without stone. Mud brick on cobble footings, as the Greeks of Thurii had built, with their squared blocks for the corners.
  copia: way({ core: 'adobe', rock: 'cobble', damp: .2, arch: 'laconian', cover: { tile: 9, flat: 1 }, stuff: { adobe: .24 }, plain: { pastas: 4, angled: 2, row: 3, hipped: 1 }, rich: { pastas: 2, atrium: 2 } }, GREEK),
  // Turris Libisonis: cream limestone, soft enough for an axe, squared by the settlers and laid dry by the people before them.
  turris: way({ rock: 'tuff', damp: .12, cover: { tile: 5, flat: 4, thatch: 1 }, stuff: { stone: .2, rubble: .24 }, poor: { drystone: 4, cottage: 3, row: 1 }, plain: { row: 3, cottage: 2, angled: 2, terraced: 1 }, rich: { atrium: 1, hipped: 2 } }, ITALIC),
  // Buthrotum: a Greek town of court houses on footings of the hill's own grey limestone, under pale tiles from Corcyra's kilns.
  buthrotum: way({ core: 'adobe', foot: 'polygon', damp: .6, arch: 'corinthian', stuff: { rubble: .12, stone: .1 }, plain: { pastas: 6, row: 1, hipped: 1, cottage: 1 }, rich: { pastas: 4, atrium: 1 } }, GREEK),
  // Aleria: a hill of pebbles bound in clay. Cobble footings and mud brick, timber from the mountains, and tile; the oldest wall used the same three things.
  aleria: way({ core: 'adobe', rock: 'cobble', damp: .4, cover: { tile: 7, thatch: 2, shingle: 1 }, stuff: { adobe: .16, rubble: .12 }, poor: { cottage: 5, row: 2, drystone: 1 }, plain: { row: 3, angled: 3, storeyed: 1, cottage: 1 }, rich: { atrium: 2, hipped: 2 } }, ITALIC),
  // Equestris: field stones from the glaciers for footings, wattle and clay on timber above, and shingles split from the firs of the Jura. Tiles came with the stone town a generation later.
  equestris: way({ core: 'daub', rock: 'cobble', damp: 1, steep: 1.35, cover: { shingle: 6, thatch: 4, tile: 1 }, stuff: { daub: .5, rubble: .1 }, dados: [NONE, NONE, NONE, OX, NONE, RED, NONE, NONE], poor: { longhouse: 5, cottage: 3 }, plain: { longhouse: 3, framed: 4, row: 2, cottage: 1 }, rich: { framed: 3, hipped: 2, atrium: 1 } }, ITALIC),
  // Muranum: stones off the mountain set in clay, tiles on the better roofs and shingles from the firs above on the others. No house of the village is known; Lucanian farms of the time stood on footings like these.
  muranum: way({ damp: .8, steep: 1.3, cover: { shingle: 5, tile: 4, thatch: 2 }, stuff: { rubble: .44, daub: .08 }, poor: { cottage: 6, drystone: 1, row: 1 }, plain: { cottage: 4, angled: 3, row: 1 }, rich: { hipped: 3, atrium: 1 } }, ITALIC),
  // Sinope: a Greek city in a rainy land of timber, which shipped its red tiles all round the Black Sea.
  sinope: way({ core: 'daub', rock: 'schist', damp: .9, steep: 1.2, cover: { tile: 8, shingle: 3 }, stuff: { wood: .16 }, arch: 'laconian', plain: { pastas: 4, framed: 3, row: 2, storeyed: 1 }, poor: { cottage: 4, framed: 2 } }, GREEK)
});
export function waysOf(geography, world) {
  const place = geography?.placeId ?? geography?.like ?? (geography?.atlasId === 'ostia-castrum' ? 'ostia' : '');
  const base = place === 'fregellae' && world?.startYearBCE === 328 ? LIRIS : BUILDING_WAYS[place] ?? ITALIC;
  if (!place || !world) return base;
  const start = world.startYearBCE;
  const ways = { ...base, place, start };
  if (start > 150 && base.plain.tenement) {
    // A later multistorey lodging block would dominate these earlier streets.
    const {tenement, ...low} = base.plain;
    ways.plain = low;
  }
  return ways;
}

const deal = (shares, draw) => { const list = Object.entries(shares); let left = draw * list.reduce((n, [, w]) => n + w, 0); for (const [name, w] of list) if ((left -= w) < 0) return name; return list.at(-1)[0]; };
/** How many forms of one kind of house a town has: enough that no street repeats itself, few enough to draw. */
const FORMS = { poor: 5, plain: 4, rich: 4 };
/** The house on a parcel: its kind, its style, which of the kind's forms it is, and a key shared by all houses like it. */
export function dwelling(ways, id, level, rank) {
  const class_ = rank === 'family' || rank === 'stately' || level >= 3 ? 'rich' : level <= 1 ? 'poor' : 'plain', kind = localPlan(ways.place, ways.start, id, level, rank) ?? deal(ways[class_], noise(id, 951)), form = Math.floor(noise(id, 952) * FORMS[class_]);
  const made = style(ways, kind, form + 1);
  // Geometry caches can live through a restart in the same culture.
  if (ways.place) made.key += '@' + ways.place;
  if (ways.place === 'fregellae' && ways.start === 328) {
    made.key += '-328';
    if (kind === 'strip' && form % 2 === 0) made.style.tileSill = true;
  }
  return made;
}
/** Kind and form fix the walls and the roof: what one builder did, he did again. */
function style(ways, kind, seed) {
  const r = k => noise(seed * 7 + kind.length * 13 + kind.charCodeAt(0), k), stuffs = Object.entries(ways.stuff); let left = r(961), stuff = null;
  if (!['atrium', 'tetrastyle', 'prostas'].includes(kind)) for (const [name, w] of stuffs) if (!stuff && (left -= w) < 0) stuff = name;
  let cover = deal(ways.cover, r(962)); if (cover === 'flat' && ['atrium', 'storeyed', 'angled', 'tenement', 'pastas', 'framed'].includes(kind) || kind === 'atrium' || kind === 'pastas') cover = 'tile'; if (['terraced', 'towerhouse', 'drystone'].includes(kind)) cover = 'flat'; if (cover === 'tile' && ['longhouse', 'apsidal'].includes(kind)) cover = 'thatch';
  if (['tetrastyle', 'prostas', 'strip'].includes(kind)) cover = 'tile';
  if (['piercourt', 'adobeCourt'].includes(kind)) cover = 'flat';
  if (kind === 'posthouse' && cover === 'flat') cover = 'shingle';
  const wash = ways.walls[Math.floor(r(964) * ways.walls.length)], band = ways.dados[Math.floor(r(965) * ways.dados.length)];
  const foot = ways.foot ?? (ways.rock === 'cobble' ? 'cobble' : ways.rock === 'tuff' ? 'tuff' : 'rubble');
  const flat = cover === 'flat', trim = ['oak', 'oak', 'deep', 'pale', '#b9835f', '#8d9a86'][Math.floor(r(963) * 6)];
  return { key: `${kind}#${seed}`, kind, seed, style: { paint: 'white', dado: stuff || !band ? null : 'red', stuff: stuff ?? undefined, core: ways.core, cover: flat ? 'tile' : cover, flat, arch: ways.arch, steep: ways.steep, loose: 1, trim, footMaterial: foot, wash, band } };
}
/** What grows between and before the houses (domus.js): built like the poorer houses of the place, in a handful of forms. */
export const annexe = (ways, kind, id) => { const form = 1 + Math.floor(noise(id, 955) * 6), made = style(ways, 'cottage', form); return { ...made, kind, key: `${kind}#${form}` }; };
/** The shops, farms and stores of the place, after its own manner. */
export function premises(ways, type, id) {
  const timber = ways.place === 'lugdunum' || ways.place === 'equestris' || ways.place === 'narbo' && ways.start === 118;
  const kind = { workshop: 'workshop', smithy: 'smithy', granary: timber ? 'raisedStore' : 'storehouse', farm: 'farmstead' }[type] ?? 'workshop';
  const made = style(ways, kind, 1 + Math.floor(noise(id, 953) * 4));
  if (ways.place) made.key += '@' + ways.place;
  if (ways.place === 'fregellae' && ways.start === 328) made.key += '-328';
  if (kind === 'smithy' && !made.style.flat && made.style.cover === 'thatch') made.style.cover = 'tile';
  if (kind === 'raisedStore') {
    made.style.cover = made.style.cover === 'thatch' ? 'thatch' : 'shingle';
    made.style.flat = false;
  }
  return made;
}

/** The gods' houses: whose manner each temple follows, by place. Rome's colonists built in their own wherever they went. */
const SHRINES = { italic: [['temple', { columns: 4 }], ['temple', { antis: true, broad: 5.6, deep: 7.6, deck: 1.1, h: 4.2 }], ['temple', { columns: 4, broad: 8.2, deck: 2.1, wall: 'white' }], ['temple', { columns: 6, broad: 8.4, wall: 'ochre', h: 4.6 }]], hellenic: [['temple', { order: 'doric', columns: 4 }], ['temple', { order: 'ionic', columns: 4, broad: 6.8, wall: 'white' }], ['temple', { order: 'doric', antis: true, broad: 5.8, deep: 7.8 }], ['temple', { columns: 4 }]], punic: [['chapel', {}], ['temple', { columns: 4, wall: 'white' }], ['chapel', { paint: 'cream' }]], gallic: [['precinct', {}], ['temple', { columns: 4 }], ['temple', { antis: true, broad: 5.6, deep: 7.4, deck: 1.1, h: 4.2 }]], iberian: [['temple', { antis: true, broad: 5.8, deep: 7.8, deck: 1, h: 4.2, wall: 'white' }], ['temple', { columns: 4, wall: 'white' }]] };
export const temple = (ways, culture, id) => {
  if (ways.place === 'tarracina' || ways.place === 'fregellae' && ways.start === 328) {
    return { key: 'temple:italic:small', name: 'temple',
      style: { antis: true, broad: 5.5, deep: 7, deck: .75, h: 3.3, wall: 'cream', dado: null, cover: 'tile' } };
  }
  const list = SHRINES[culture] ?? SHRINES.italic, k = Math.floor(noise(id, 957) * list.length), [name, style] = list[k]; return { key: `temple:${culture}:${k}`, name, style: { ...style, arch: ways.arch, steep: ways.steep, cover: name === 'precinct' ? 'shingle' : 'tile' } }; };
/** A plain building or a bare roof for the lesser works, cut to the size they ask for. */
export function lesser(ways, kind, id, w, d, h) {
  const size = [w, d, h].map(v => Math.max(2, Math.round(v * 40)) / 4), form = 1 + Math.floor(noise(id, 954) * 3), made = style(ways, 'cottage', form);
  return { ...made, kind, key: `${kind}:${size.join('x')}#${form}`, style: { ...made.style, size } };
}

const linear = hex => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r, c.g, c.b); };
/** Colours and climate of a place's houses, for `edificeSurface`. */
export function colourHouses(colours, ways, look) {
  colours.wallTint.value.set(...look.tints.plaster); colours.roofTint.value.set(...look.tints.roof); colours.houseSoil.value.set(...look.earth);
  colours.houseCore.value = SURFACES[ways.core].layer; colours.houseDamp.value = ways.damp; colours.housePainted.value = 1;
  colours.wallPaints.value = ways.walls.map(linear); colours.dadoPaints.value = ways.dados.map(p => p ? linear(p) : new THREE.Vector3(-1, -1, -1)); return colours;
}
export const placeColours = (geography, look) => colourHouses(houseColours(), waysOf(geography), look);
const LIFE = new THREE.Color();
/**
 * A house's life, carried where an instance has its colour: how worn it is (0 new, 1 ruinous), its paints, and a number of its own.
 * `stage` is the weathering stage, `condition` what repair has left, `means` 0 for the poor to 1 for the landed.
 */
export const life = (id, stage, condition = 100, means = .5) => LIFE.clone().setRGB(Math.min(1, Math.max(0, [.03, .16, .34, .52, .7][stage] + (noise(id, 971) - .5) * .26 + (condition < 70 ? (70 - condition) / 150 : 0) + (.5 - means) * .2)), noise(id, 972), noise(id, 973));
