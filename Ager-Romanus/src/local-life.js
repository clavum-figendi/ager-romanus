// Who lives in a place and what they have: dress, build and colouring, arms by people and by date, breeds of beast, carts, boats
// and jars. Read by the bodies of the street (street-company.js) and by the things put about the town. Presentation only.
import { localCulture } from './place-look.js';
import { noise } from './scene-model.js';

const pick = (list, draw) => list[Math.min(list.length - 1, Math.floor(draw * list.length))];
// Undyed wool of white, brown and black flocks; madder, weld, walnut; the bleached linen and bright borders of Spain; Gallic checks.
const WOOL = ['#cfc2a4', '#bfae8c', '#a58662', '#7f654a', '#cbc3b2', '#74675a'], TUNICS = { italic: [...WOOL, '#8f5b43', '#ad945c', '#86493a', '#6f7760'], hellenic: ['#e2dccb', '#d8cbb0', '#c9b78f', '#9c7f55', '#7d8f96', '#a8664c', '#8a8f6c', ...WOOL.slice(0, 3)], punic: ['#e6dfcd', '#d9b88f', '#b9694a', '#7c4a5a', '#c98f4e', '#5f7a83', '#e0d2b0', '#a24f3d'], iberian: ['#ece6d6', '#e4dcc6', '#e9e2cf', '#d9cdb0', '#c4a77c'], gallic: ['#9a7a4a', '#7c8a5c', '#8e5a3c', '#5f7078', '#b09a62', '#6d5a72', '#a3493a'] };
const CLOAKS = { italic: ['#6f5642', '#8c463a', '#7d714f', '#aa956a', '#4f4a3e', '#c4b899'], hellenic: ['#efe8d6', '#d9ccb0', '#b0845a', '#7f8f94', '#9a5a48', '#c7b27c'], punic: ['#8c3f35', '#5c3f56', '#c79a5a', '#e0d8c4', '#3f5a63'], iberian: ['#2e2822', '#3a3028', '#4a3a2c', '#6a5236'], gallic: ['#5c6f58', '#7a4a34', '#40566a', '#a3884e', '#6f3a3a', '#4a5a44'] };
const HAIR = { italic: ['#2a1c14', '#1c1512', '#3d281a', '#4a3020', '#5a3c24'], gallic: ['#8a6236', '#a87a42', '#6f4a28', '#5a3c24', '#b88a52'], punic: ['#17110e', '#1c1512', '#2a1c14', '#120d0b'] };
// Tones laid over one mean Mediterranean skin.
const SKINS = { italic: [[1.06, 1.05, 1.04], [1, 1, 1], [.92, .88, .84], [.86, .80, .74]], gallic: [[1.14, 1.16, 1.16], [1.08, 1.08, 1.06], [1, 1, 1]], punic: [[.96, .93, .9], [.86, .8, .74], [.74, .65, .58], [.52, .42, .36]] };
const MEN = { italic: { tunica: 5, rusticus: 2, paenula: 1 }, hellenic: { himation: 4, tunica: 4, rusticus: 2 }, punic: { punicus: 5, tunica: 4 }, iberian: { sagatus: 5, tunica: 3 }, gallic: { bracatus: 5, tunica: 3, paenula: 1 } };
const WOMEN = { italic: { palla: 4, chiton: 2 }, hellenic: { chiton: 4, palla: 3 }, punic: { palla: 3, chiton: 3 }, iberian: { palla: 3, chiton: 2 }, gallic: { palla: 3, chiton: 3 } };
const FOES = { gaul: 'bellator', iberian: 'iberus', libyan: 'libycus', pirate: 'pirata', brigand: 'rusticus', rustic: 'rusticus', italic: 'italicus' };
/** Cattle, by coat and size: great white Umbrian oxen, small dun Gauls, red Spaniards, the narrow beasts of Africa (Columella 6.1; Varro 2.5). */
const HERDS = { italic: { size: 1.06, coats: [['#d8d2c4', '#b8b0a0'], ['#cfc4ae', '#a89a84'], ['#b8aa94', '#8f826e'], ['#a5714a', '#7d5236']] }, gallic: { size: .86, coats: [['#8a5f3f', '#5d3f2a'], ['#5f4433', '#33251c'], ['#b39372', '#8b6d50'], ['#2f2620', '#1e1814']] }, iberian: { size: .95, coats: [['#7d3f26', '#5a2c1b'], ['#2f2620', '#1e1814'], ['#9c5a34', '#6f3f25']] }, punic: { size: .82, coats: [['#a8784c', '#6f4a30'], ['#8a6a4c', '#4f3a2a'], ['#c2a37c', '#8d7050']] }, hellenic: { size: .92, coats: [['#9c6a42', '#6a4529'], ['#c9bca6', '#9c8d76'], ['#3a2d24', '#241b15'], ['#b08a5e', '#7d5f40']] } };
/** Fleeces: white in Apulia and at Mutina, black at Pollentia, red-brown in Baetica (Pliny 8.190–191). */
const FLEECES = { brundisium: ['#e6dec8', '#ddd2b8'], placentia: ['#e2dac6', '#cfc2a2', '#3b332c'], carteia: ['#a4744a', '#8f6240', '#b98a5e'], tarraco: ['#c9b48e', '#6f5a46'], default: ['#ddd2b8', '#cfc2a2', '#a8967a', '#5d4f42'] };
const GOATS = { corinth: .6, carthage: .5, palma: .55, agyrium: .5, sinope: .3, carteia: .4, tarraco: .4, narbo: .35, cosa: .3, 'alba-fucens': .3, lugdunum: .15, placentia: .1, aquileia: .1, luna: .3, copia: .35, turris: .6, buthrotum: .45, aleria: .55, equestris: .15, muranum: .45 };
/** Carts: the solid wheel of the plaustrum in Italy and Spain, spokes and wicker in Gaul, whose words for carts Rome borrowed. */
const LOADS = ['sacks', 'jars', 'timber', 'hay', 'none', 'stone', 'hides'], CARTS = { italic: [{ solid: true, sides: 'boards' }, { solid: true, sides: 'stakes' }, { solid: false, sides: 'boards' }], gallic: [{ solid: false, sides: 'wicker' }, { solid: false, sides: 'boards', four: true }, { solid: false, sides: 'stakes' }], iberian: [{ solid: true, sides: 'wicker' }, { solid: true, sides: 'stakes' }], punic: [{ solid: false, sides: 'boards' }, { solid: true, sides: 'stakes' }], hellenic: [{ solid: false, sides: 'boards' }, { solid: true, sides: 'wicker' }, { solid: false, sides: 'stakes' }] };
/** Boats: horse-headed prows among the Phoenicians of Gades and Carthage (Strabo 2.3.4), towed barges on the Tiber, square-ended ones on the Saône. */
const SAILS = { italic: [['cream', null], ['pale', 'rose'], ['mud', null]], punic: [['#c98f6a', null], ['cream', 'red'], ['straw', null]], hellenic: [['cream', null], ['white', 'blue'], ['straw', null]], iberian: [['mud', null], ['cream', null]], gallic: [['#a88a66', null], ['mud', 'soot']] };
/** Jars, by profile [radius, height] for one unit of height: Greco-Italic, Dressel 1, the long Punic jar, Corinthian B, Rhodian, Massaliote. */
export const JARS = Object.freeze({ grecoitalic: [[.03, 0], [.05, .06], [.17, .36], [.2, .56], [.19, .685], [.16, .72], [.08, .78], [.07, .92], [.1, .966], [.1, .98], [.07, 1], [.06, .99]], dressel: [[.035, 0], [.045, .12], [.125, .34], [.135, .62], [.12, .72], [.06, .8], [.055, .94], [.075, .96], [.075, 1], [.05, .99]], punic: [[.03, 0], [.09, .06], [.12, .2], [.105, .5], [.125, .8], [.11, .9], [.09, .93], [.11, 1], [.08, .99]], corinthian: [[.04, 0], [.07, .04], [.2, .3], [.24, .55], [.19, .74], [.075, .84], [.07, .92], [.115, 1], [.07, .99]], rhodian: [[.025, 0], [.05, .1], [.15, .4], [.16, .6], [.13, .7], [.06, .76], [.055, .95], [.07, 1], [.045, .99]], massaliote: [[.05, 0], [.12, .06], [.22, .32], [.24, .56], [.16, .74], [.08, .82], [.08, .93], [.12, 1], [.08, .99]], storage: [[.16, 0], [.27, .14], [.38, .46], [.36, .72], [.24, .9], [.24, .94], [.29, 1], [.22, .99]], water: [[.12, 0], [.17, .05], [.26, .36], [.25, .58], [.12, .76], [.1, .92], [.16, 1], [.1, .99]] });
const TRADE = { italic: ['grecoitalic', 'storage', 'water', 'rhodian'], punic: ['punic', 'storage', 'water', 'grecoitalic'], hellenic: ['corinthian', 'rhodian', 'storage', 'water'], iberian: ['punic', 'grecoitalic', 'storage', 'water'], gallic: ['massaliote', 'storage', 'water', 'grecoitalic'] }, CLAYS = { italic: ['#c98a66', '#b9724c', '#d9b48e', '#a5623f'], punic: ['#d8a06a', '#e0c096', '#c27a4e', '#cf8a5a'], hellenic: ['#e0c49c', '#d6b184', '#c48a5e', '#e6d2b0'], iberian: ['#dcb083', '#c98858', '#b06a44'], gallic: ['#9a8a78', '#7c6f62', '#c9a27c', '#6a5a4e'] };

/** Awnings and stall cloths, as the stripes they are sewn of; tints over plain linen. */
export const CLOTHS = Object.freeze({ italic: [['#ffffff', '#b4543c'], ['#d9a24a'], ['#c9b48e', '#a8906a'], ['#b4543c'], ['#ffffff', '#c98f4a'], ['#a8906a']], hellenic: [['#ffffff', '#6f93ad'], ['#ffffff'], ['#d9b070', '#ffffff'], ['#a0584a', '#e0c49a'], ['#c9b890']], punic: [['#8c3f4a', '#d9a86a'], ['#c9764a'], ['#ffffff', '#8c3f4a'], ['#5f8088', '#e0cfa0'], ['#d9b070']], iberian: [['#ffffff', '#8c3a30'], ['#c4a77c'], ['#6a5236', '#c4a77c'], ['#ffffff']], gallic: [['#7c8f5c', '#c2a05a'], ['#8a6a48'], ['#a3493a', '#5f7078'], ['#a8906a', '#6f5a40']] });
/** The manners of a world's place and date. */
export function mannersOf(world) {
  const place = world?.geography?.placeId ?? 'ostia', culture = localCulture(world?.geography), year = (world?.startYearBCE ?? 240) - Math.floor((world?.day ?? 0) / 360), base = culture === 'gallic' ? 'gallic' : culture === 'punic' ? 'punic' : 'italic';
  return { place, culture, year, key: `${place}/${culture}/${year > 107}/${year > 140}`, tunics: TUNICS[culture], cloaks: CLOAKS[culture], hair: HAIR[base], skins: SKINS[base], herd: HERDS[culture], fleeces: FLEECES[place] ?? FLEECES.default, goats: GOATS[place] ?? .2, jars: TRADE[culture].map(j => (j === 'grecoitalic' || j === 'corinthian') && year <= 140 ? 'dressel' : j), clays: CLAYS[culture] };
}
const ABROAD = { greek: 'hellenic', punic: 'punic', venetic: 'gallic', italic: 'italic' };
/** The manners of a man from elsewhere, who has not changed his clothes for the town he is in: by the language he greets in, or by his people’s culture. */
export function mannersFrom(m, speech) {
  const culture = ABROAD[speech] ?? speech, base = culture === 'gallic' || culture === 'punic' ? culture : 'italic';
  return { ...m, culture, native: true, tunics: TUNICS[culture], cloaks: CLOAKS[culture], hair: HAIR[base], skins: SKINS[base] };
}
const deal = (shares, draw) => { let left = draw * Object.values(shares).reduce((n, w) => n + w, 0); for (const [k, w] of Object.entries(shares)) if ((left -= w) < 0) return k; return Object.keys(shares)[0]; };
/** Whose dress somebody keeps to. Colonists stay with Italian dress among the people of the place, about half and half. */
const ownOf = (m, seed) => m.native || noise(seed, 612) < .55 ? m.culture : 'italic';
/** Which body stands for a figure. */
export function bodyFor(m, v, seed, foe) {
  const r = noise(seed, 611), home = ownOf(m, seed);
  if (v === 'soldier' || v === 'warrior' && foe === 'roman') return m.year <= 107 ? 'legionary' : r < .3 ? 'miles' : r < .82 ? 'hastatus' : r < .94 ? 'velesCap' : 'veles';
  if (v === 'warrior') return foe === 'italic' && ['punic'].includes(m.culture) ? 'libycus' : FOES[foe] ?? 'italicus';
  if (v === 'child') return 'tunica'; if (v === 'citizen') return m.culture === 'hellenic' && home === 'hellenic' ? 'himation' : 'toga';
  return deal((v === 'woman' ? WOMEN : MEN)[home], r);
}
/**
 * What is pulled over the rest in rain and cold: the hooded paenula in Italy and Gaul (Plautus, Mostellaria 991; Cato has hoods and
 * cloaks mended on wet days, On Agriculture 2.3), the black cloak in Spain (Strabo 3.3.7), the mantle among Greeks. Women draw theirs over the head.
 */
const WRAPS = { italic: 'paenula', hellenic: 'himation', punic: 'paenula', iberian: 'sagatus', gallic: 'paenula' }, LIGHT = new Set(['tunica', 'rusticus', 'paenula', 'punicus', 'sagatus', 'bracatus', 'himation', 'chiton']);
/** The body a grown man or woman has in the weather outside: `sky` is 'rain', 'cold', 'hot' or null. In the heat the cloaks stay at home and the straw hats come out. */
export function weathered(m, kind, v, seed, sky) {
  if (!sky || v === 'child' || !LIGHT.has(kind)) return kind;
  const r = noise(seed, 616); if (sky === 'hot') return kind === 'paenula' || kind === 'tunica' && r < .3 && ownOf(m, seed) !== 'punic' ? r < .5 ? 'rusticus' : 'tunica' : kind;
  return r > (sky === 'rain' ? .7 : .4) ? kind : v === 'woman' ? 'palla' : WRAPS[ownOf(m, seed)];
}
/** One walker in four carries something, and some are old. `null` for the rest. The load decides how he walks (street-company.js). */
export function burdenFor(v, seed) {
  const r = noise(seed, 613); if (v === 'woman') return r < .16 ? 'aquaria' : r < .32 ? 'corbularia' : null;
  return v === 'man' || v === 'worker' || v === undefined ? r < .1 ? 'baiulus' : r < .19 ? 'saccarius' : r < .26 ? 'senex' : null : null;
}
/**
 * The head somebody has (stage/heads.js), settled by age, sex, people and year. Barbers came to Italy about 300 (Varro, On
 * Farming 2.11.10) and shaving spread slowly; Carthaginians and older Greeks wore the beard.
 */
export function headFor(m, kind, v, seed, grey) {
  const r = noise(seed, 614), pickFrom = list => list[Math.floor(r * list.length)];
  if (v === 'child') return seed % 2 ? 'boy' : 'girl';
  if (v === 'woman') return grey ? 'crone' : pickFrom(kind === 'aquaria' ? ['knot', 'plait'] : m.culture === 'italic' ? ['knot', 'tower', 'plait', 'kerchief'] : ['knot', 'plait', 'kerchief', 'kerchief']);
  const bearded = m.culture === 'punic' ? .7 : m.culture === 'hellenic' ? .4 : m.year > 200 ? .32 : m.year > 100 ? .18 : .08;
  return noise(seed, 615) < bearded ? grey ? 'greybeard' : 'beard' : grey ? 'lean' : pickFrom(kind === 'toga' ? ['fringe', 'crop', 'heavy', 'fringe'] : ['crop', 'curls', 'heavy', 'fringe']);
}
/** Whether hair has gone grey. */
export const greyOf = (kind, seed, k = 0) => kind === 'senex' || noise(seed * 7 + k, 621) < .16;
/** Tunic, cloak or shield, hair and skin of a figure. */
export function dressFor(m, kind, seed, k = 0) {
  const d = n => noise(seed * 7 + k, n), grey = greyOf(kind, seed, k), hair = grey ? pick(['#8d8378', '#b5ada2', '#6f665d'], d(622)) : pick(m.hair, d(622)), skin = pick(m.skins, d(623));
  if (['miles', 'hastatus', 'veles', 'velesCap', 'legionary'].includes(kind)) return [kind === 'legionary' ? pick(['#8f3a2c', '#86493a', '#cbbfa6'], d(624)) : pick(['#cbbfa6', '#a58662', '#8f3a2c', '#bfae8c', '#86493a'], d(624)), pick(['#8e2f24', '#b58a3a', '#8a4a2c', '#3f5a4a', '#a33d2a', '#c9b98e', '#5a3a2a', '#d6cdb8'], d(625)), hair, skin];
  if (kind === 'bellator') return [pick(TUNICS.gallic, d(624)), pick(CLOAKS.gallic, d(625)), pick(HAIR.gallic, d(622)), pick(SKINS.gallic, d(623))]; if (kind === 'iberus') return ['#ece6d6', pick(['#7a4a30', '#3a2d24', '#a33d2a'], d(625)), hair, skin];
  const own = ownOf(m, seed); return [pick(TUNICS[own], d(624)), kind === 'toga' ? pick(['#cbbfa6', '#c2b495', '#d2c7b0', '#b9a987', '#e0d8c6'], d(625)) : pick(CLOAKS[own], d(625)), hair, skin];
}
/** What a boat or a cart is: the work that draws it, its style, its crew in metres and the beasts before it. */
export function vehicleFor(m, a) {
  const s = a.seed, d = n => noise(s, n), sails = SAILS[m.culture], [sheet, stripe] = pick(sails, d(631)), phoenician = m.culture === 'punic' && d(632) < .7;
  if (a.kind === 'boat' || a.kind === 'raidship') {
    if (a.kind === 'raidship') return { name: 'galley', size: .62, style: {}, crew: [[-.4, 1.2, -5, 'haul'], [.5, 1.2, -1, 'march'], [-.4, 1.2, 3, 'guard']] };
    const river = a.facts?.vessel === 'River barge' || a.traffic === 'moored' && ['ostia', 'lugdunum', 'placentia', 'fregellae', 'equestris'].includes(m.place) && d(633) < .7, band = pick(['red', 'ochre', 'oak', 'blue', 'green'], d(634)), prow = phoenician ? 'horse' : m.culture === 'hellenic' || d(635) < .3 ? 'eyes' : 'plain', load = pick(LOADS.slice(0, 4), d(636));
    if (a.traffic === 'fishing') return { name: 'smack', size: 1, style: { prow, band, sheet: d(637) < .35 ? sheet : null }, crew: [[0, .3, -1.4, 'haul'], [.1, .3, 1, 'stand']] };
    if (river) return { name: 'barge', size: .82, style: { towed: !['lugdunum', 'placentia', 'aquileia', 'equestris'].includes(m.place), load }, crew: [[0, .5, -4.4, 'haul']] };
    return { name: 'coaster', size: .86, style: { furled: a.traffic === 'moored', sheet, stripe, band, prow, load }, crew: [[.3, .9, -4, 'haul'], [-.8, .9, 2.6, 'stand']] };
  }
  const make = pick(CARTS[noise(s, 638) < .6 ? m.culture : 'italic'], d(639)); return { name: 'cart', size: 1, style: { ...make, load: a.loaded ? pick(['sacks', 'jars', 'timber', 'hay', 'hides'], d(640)) : 'none' }, team: make.solid ? [['ox', -.5], ['ox', .5]] : make.four ? [['mule', -.45], ['mule', .45]] : [[['agyrium', 'corinth', 'carthage', 'palma'].includes(m.place) ? 'ass' : 'mule', 0]] };
}
/** Coat and size of a beast. */
export function beastFor(m, kind, seed) {
  const d = n => noise(seed, n); if (kind === 'sheep') return d(641) < m.goats ? { kind: 'goat', dress: pick([['#2f2822', '#1c1613'], ['#8a6a48', '#4a3626'], ['#d8cdb8', '#8f8474'], ['#a5896a', '#2e2620'], ['#6a4a34', '#d0c4ae']], d(642)), size: .92 + .2 * d(643) } : { kind, dress: [pick(m.fleeces, d(642)), pick(['#4a3d33', '#8a7a66', '#3f342b', '#cfc2a2'], d(644))], size: .84 + .26 * d(643) };
  if (kind === 'cattle' || kind === 'ox') return { kind, dress: pick(m.herd.coats, d(642)), size: m.herd.size * (kind === 'ox' ? 1 : .8 + .28 * d(643)) };
  // Bristled and dark, or reddish; hens of no breed; geese white, or grey as the wild ones (Varro, On Agriculture 2.4, 3.9, 3.10).
  if (kind === 'pig') return { kind, dress: pick([['#4a3a30', '#2a201a'], ['#6e4a35', '#3f2a1e'], ['#8b6f60', '#5a4438'], ['#38302b', '#1d1815']], d(642)), size: .82 + .3 * d(643) };
  if (kind === 'hen') return { kind, dress: pick([['#9a5a2c', '#6b3a1c', '#b87a3c'], ['#3a302a', '#241d1a', '#6b4a2c'], ['#d9cdb4', '#b9a98a', '#e6dcc6'], ['#7a5a3c', '#4a3524', '#a8845a']], d(642)), size: .85 + .25 * d(643) };
  if (kind === 'goose') return { kind, dress: pick([['#e9e4d8', '#d8d0c0', '#f0ece2'], ['#e9e4d8', '#8d8578', '#efe9dc'], ['#9a9082', '#6b6257', '#a89e90']], d(642)), size: .88 + .2 * d(643) };
  if (kind === 'wolf') return { kind, dress: ['#6f655a', '#4a4038', '#8d8378'], size: .95 + .15 * d(643) };
  return { kind, dress: pick(kind === 'ass' ? [['#8f867a', '#5a5048', '#cfc6b8'], ['#6f655a', '#3f3731', '#b8ae9e'], ['#4a4038', '#2a231e', '#a89c8a']] : [['#6b5140', '#2a201a', '#3a2c24'], ['#54443a', '#1e1714', '#2a211c'], ['#8a7a68', '#4a4038', '#5a4e44'], ['#a08a6c', '#3a2f26', '#6a5a48']], d(642)), size: .92 + .14 * d(643) };
}
