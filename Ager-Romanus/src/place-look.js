// How each place looks: relief, the colour of its soil, rock and water, what grows there, what its houses are built
// of, and what stands on the horizon. Presentation only: the rules never read this, and a place without an entry is
// drawn with the defaults. Each entry follows the site's known geography; the notes say what it stands for.
//
// relief   lift     height of hill parcels (a hilltop town stands on its plateau)
//          wood     extra height under woodland, so wooded country reads as ridges
//          inland   rise of the open country away from water
//          roll     rolling of the open country
//          ramps    [side, height, reach]: high ground climbing toward a map edge (n, e, s, w), reach as a share of the map
// land     multiplies the painted meadow; earth and rock are the colours of bare soil and outcrop; arid bares the soil
// altRock  heights between which turf gives way to bare rock
// sea, fresh, leaf   multiply the colours of salt water, fresh water and foliage
// trees    shares of species among the trees; scrubOlive puts wild olive in the macchia
// tints    multiply plaster, roof tile and building stone
// ranges   what stands beyond the map: {side, from, to (along the side, 0–1), height, dist (parcels beyond the edge),
//          kind: 'range' | 'cone' | 'rock', tone: [r, g, b], snow: height above which it is white, peaks}
const deepFreeze = v => { if (v && typeof v === 'object') { Object.values(v).forEach(deepFreeze); Object.freeze(v); } return v; };
const LIMESTONE = [.80, .77, .69], GREY = [.70, .70, .68], WOODED = [.36, .44, .27], DRY = [.66, .60, .42], BLUE = [.52, .58, .62];
export const DEFAULT_LOOK = deepFreeze({
  relief: { lift: 1.15, wood: 0, inland: 0, roll: 0, ramps: [] },
  land: [1, 1, 1], earth: [.57, .49, .375], rock: LIMESTONE, arid: 0, altRock: [50, 60],
  sea: [1, 1, 1], fresh: [1, 1, 1], silt: [0, 0, 0, 0], leaf: [1, 1, 1],
  trees: { pine: .3, cypress: .15, oak: .55, olive: 0 }, scrubOlive: true,
  tints: { plaster: [1, 1, 1], roof: [1, 1, 1], stone: [1, 1, 1] },
  ranges: [],
});
const look = spec => ({ ...DEFAULT_LOOK, ...spec, relief: { ...DEFAULT_LOOK.relief, ...spec.relief }, tints: { ...DEFAULT_LOOK.tints, ...spec.tints } });

const LOCAL_ART = deepFreeze({
  agyrium: {culture:'hellenic', ground:'anatolia'},
  paestum: {culture:'hellenic', ground:'anatolia'},
  corinth: {culture:'hellenic', ground:'anatolia'},
  sinope: {culture:'hellenic', ground:'anatolia'},
  carthage: {culture:'punic', ground:'savanna', trees:{palm:.36}},
  carteia: {culture:'punic', trees:{palm:.21}},
  tarraco: {culture:'iberian'},
  palma: {culture:'iberian', trees:{palm:.22}},
  narbo: {culture:'gallic', ground:'alpine'},
  lugdunum: {culture:'gallic', ground:'alpine', trees:{fir:.36,beech:.35}},
  aquileia: {ground:'alpine', trees:{fir:.32,beech:.22}},
  'alba-fucens': {ground:'alpine', trees:{fir:.22,beech:.36}},
  fregellae: {trees:{fir:.1,beech:.30}},
  luna: {ground:'alpine', trees:{fir:.08,beech:.24}},
  copia: {culture:'hellenic', ground:'anatolia'},
  turris: {villageCulture:'iberian', trees:{palm:.1}},
  buthrotum: {culture:'hellenic', ground:'anatolia', trees:{beech:.06}},
  aleria: {villageCulture:'iberian', trees:{fir:.05}},
  equestris: {culture:'gallic', ground:'alpine', trees:{fir:.4,beech:.4}},
  muranum: {ground:'alpine', trees:{fir:.14,beech:.34}},
  placentia: {villageCulture:'gallic'},
});

export function localCulture(geography, countryside=false) {
  const local = LOCAL_ART[geography?.placeId ?? geography?.like];
  return (countryside && local?.villageCulture) || local?.culture || 'italic';
}

const LANDS = deepFreeze({
  // The Tiber mouth: flat alluvium, salt pans, umbrella pines, and the yellow river ("flavus Tiberis").
  ostia: look({ relief: { lift: .06 }, land: [.97, 1.03, .92], fresh: [1.5, 1.3, .7], silt: [.235, .182, .075, .8], trees: { pine: .6, cypress: .1, oak: .3, olive: 0 },
    ranges: [{ side: 'e', from: .5, to: 1, height: 3.5, dist: 46, kind: 'range', tone: BLUE, peaks: 3 }] }),
  // A limestone headland above a lagoon, in macchia; Monte Argentario stands in the sea to the west.
  cosa: look({ relief: { lift: 1.7, wood: .5, roll: .12, ramps: [['n', 1.6, .2]] }, rock: [.82, .80, .74], arid: .15, altRock: [1.5, 2.6], trees: { pine: .4, cypress: .1, oak: .5, olive: 0 },
    ranges: [{ side: 'w', from: .45, to: .95, height: 7, dist: 22, kind: 'range', tone: WOODED, peaks: 2 }, { side: 'n', from: 0, to: 1, height: 4, dist: 30, kind: 'range', tone: WOODED, peaks: 5 }] }),
  // Tarracina climbs from the Pontine lowlands onto pale limestone at
  // the sea. The wooded Ausoni rise to the north and east, open sea south.
  tarracina: look({ relief: { lift: 1.85, wood: .14, roll: .12, ramps: [['n', 2.1, .30]] },
    land: [.97, 1.03, .9], rock: [.81, .79, .74], altRock: [1.4, 2.9], earth: [.56, .44, .34],
    sea: [.87, 1.07, 1.06], fresh: [1.16, 1.03, .74], leaf: [.93, .97, .86], trees: { pine: .22, cypress: 0, oak: .72, olive: .06 },
    tints: { plaster: [.98, .95, .86], stone: [1.01, 1, .96], roof: [1.06, .96, .86] },
    ranges: [{ side: 'n', from: .28, to: 1, height: 8, dist: 13, kind: 'range', tone: WOODED, peaks: 5 },
      { side: 'e', from: 0, to: .39, height: 6, dist: 8, kind: 'range', tone: LIMESTONE, peaks: 3 }] }),
  // A plateau over the Liris among the wooded Apennine valleys.
  fregellae: look({ relief: { lift: 1.5, wood: .9, roll: .2, ramps: [['e', 2.4, .22], ['n', 1.6, .15]] }, land: [.92, 1.05, .9], fresh: [.95, 1.15, .95], silt: [.085, .11, .06, .5], altRock: [2.4, 3.6], trees: { pine: .08, cypress: .12, oak: .8, olive: 0 },
    ranges: [{ side: 'e', from: 0, to: 1, height: 9, dist: 16, kind: 'range', tone: WOODED, snow: 8.2, peaks: 6 }, { side: 'w', from: .2, to: 1, height: 6, dist: 26, kind: 'range', tone: WOODED, peaks: 4 }, { side: 'n', from: 0, to: 1, height: 7, dist: 22, kind: 'range', tone: WOODED, peaks: 5 }] }),
  // The Sicilian interior: a steep height over golden wheat country, with Etna on the eastern sky.
  agyrium: look({ relief: { lift: 2.3, wood: .4, roll: .45, ramps: [['n', 1.8, .2]] }, land: [1.13, 1.02, .8], earth: [.62, .52, .36], rock: [.78, .72, .58], arid: .45, altRock: [1.6, 2.8], leaf: [1.03, .98, .88], trees: { pine: .2, cypress: .2, oak: .3, olive: .3 },
    ranges: [{ side: 'e', from: .25, to: .8, height: 15, dist: 44, kind: 'cone', tone: [.42, .40, .42], snow: 9 }, { side: 'n', from: 0, to: 1, height: 5.5, dist: 20, kind: 'range', tone: DRY, peaks: 5 }, { side: 'w', from: 0, to: 1, height: 5, dist: 22, kind: 'range', tone: DRY, peaks: 4 }] }),
  // A mountain basin a thousand metres up: beech and oak, no olive, Monte Velino over the town and the Fucine lake below.
  'alba-fucens': look({ relief: { lift: 1.7, wood: 1.5, roll: .3, ramps: [['n', 3.6, .26], ['w', 2.4, .16]] }, land: [.86, 1.04, .9], rock: GREY, altRock: [2.6, 3.8], fresh: [.85, 1, 1.12], leaf: [.9, 1.02, .92], trees: { pine: .1, cypress: 0, oak: .9, olive: 0 }, scrubOlive: false,
    tints: { plaster: [.95, .95, .95], stone: [.93, .94, .97] },
    ranges: [{ side: 'n', from: 0, to: 1, height: 15, dist: 12, kind: 'range', tone: GREY, snow: 11, peaks: 4 }, { side: 'w', from: 0, to: 1, height: 10, dist: 16, kind: 'range', tone: GREY, snow: 9, peaks: 5 }, { side: 'e', from: 0, to: .7, height: 9, dist: 24, kind: 'range', tone: GREY, snow: 8.4, peaks: 4 }, { side: 's', from: .0, to: .45, height: 8, dist: 40, kind: 'range', tone: BLUE, snow: 7, peaks: 3 }] }),
  // The Sele plain under the pale wall of the Alburni.
  paestum: look({ relief: { lift: 1.1, wood: .3, roll: .1, ramps: [['e', 2.2, .16]] }, land: [.95, 1.05, .9], rock: [.84, .78, .62], altRock: [1.8, 3], trees: { pine: .3, cypress: .15, oak: .55, olive: 0 },
    ranges: [{ side: 'e', from: 0, to: 1, height: 11, dist: 16, kind: 'range', tone: [.74, .72, .66], peaks: 3 }, { side: 'n', from: .5, to: 1, height: 6, dist: 30, kind: 'range', tone: BLUE, peaks: 3 }] }),
  // The Po plain: dead flat, deep green, oak and elm, a broad brown river; Apennines to the south, the Alps far north.
  placentia: look({ relief: { lift: .35, roll: .04 }, land: [.84, 1.09, .82], earth: [.50, .44, .33], fresh: [1.3, 1.25, .85], silt: [.18, .155, .08, .7], leaf: [.92, 1.06, .9], trees: { pine: 0, cypress: 0, oak: 1, olive: 0 }, scrubOlive: false,
    tints: { plaster: [.93, .88, .8], roof: [.92, .9, .88] },
    ranges: [{ side: 's', from: 0, to: 1, height: 5.5, dist: 34, kind: 'range', tone: WOODED, peaks: 6 }, { side: 'n', from: 0, to: 1, height: 9, dist: 60, kind: 'range', tone: BLUE, snow: 4.5, peaks: 7 }] }),
  // The Sallentine plain: red earth, olives, a deep-blue Adriatic harbour, nothing on the horizon.
  brundisium: look({ relief: { lift: .5, roll: .08 }, land: [1.07, 1, .84], earth: [.66, .40, .28], rock: [.84, .76, .62], arid: .35, sea: [.8, .95, 1.25], leaf: [1, 1, .94], trees: { pine: .25, cypress: .05, oak: .1, olive: .6 } }),
  // Lagoon country at the head of the Adriatic, with the Julian Alps white on the northern sky.
  aquileia: look({ relief: { lift: .3, roll: .04 }, land: [.86, 1.07, .86], earth: [.50, .45, .35], sea: [1.25, 1.3, .9], fresh: [1.05, 1.25, 1], silt: [.07, .115, .095, .35], leaf: [.93, 1.05, .92], trees: { pine: .2, cypress: 0, oak: .8, olive: 0 }, scrubOlive: false,
    tints: { plaster: [.93, .88, .8], roof: [.92, .9, .88] },
    ranges: [{ side: 'n', from: 0, to: 1, height: 13, dist: 50, kind: 'range', tone: BLUE, snow: 6, peaks: 8 }, { side: 'e', from: 0, to: .6, height: 4.5, dist: 30, kind: 'range', tone: [.6, .62, .56], peaks: 3 }] }),
  // A coastal hill of golden stone in dry pine country, the Prades hills inland.
  tarraco: look({ relief: { lift: 1.8, wood: .6, roll: .25, ramps: [['n', 2.4, .2]] }, land: [1.08, 1, .84], earth: [.63, .50, .34], rock: [.86, .74, .50], arid: .3, altRock: [1.6, 2.8], sea: [.9, 1, 1.12], trees: { pine: .55, cypress: .1, oak: .1, olive: .25 },
    tints: { plaster: [1.02, .97, .86], stone: [1.06, .98, .8] },
    ranges: [{ side: 'n', from: 0, to: 1, height: 8, dist: 20, kind: 'range', tone: DRY, peaks: 5 }, { side: 'w', from: 0, to: .6, height: 6, dist: 28, kind: 'range', tone: DRY, peaks: 3 }] }),
  // The Burning Fields: yellow tufa and dark volcanic sand, crater rims, Vesuvius across the bay.
  puteoli: look({ relief: { lift: 2, wood: .7, roll: .4, ramps: [['n', 2, .2]] }, land: [.98, 1.03, .88], earth: [.42, .38, .34], rock: [.82, .70, .40], arid: .2, altRock: [1.4, 2.4], sea: [.82, .95, 1.2], trees: { pine: .5, cypress: .1, oak: .4, olive: 0 },
    tints: { plaster: [1.04, .98, .82], stone: [1.08, .98, .72] },
    ranges: [{ side: 'e', from: .3, to: .85, height: 13, dist: 46, kind: 'cone', tone: [.44, .46, .44] }, { side: 'n', from: .1, to: .9, height: 6, dist: 16, kind: 'range', tone: WOODED, peaks: 3 }] }),
  // The bay of Calpe: dry cork-oak country, the Rock across the bay and Africa beyond the strait.
  carteia: look({ relief: { lift: 1.4, wood: .7, roll: .25, ramps: [['n', 2.2, .2]] }, land: [1.06, 1.01, .84], earth: [.62, .49, .34], arid: .3, altRock: [1.8, 3], sea: [.85, 1.05, 1.1], trees: { pine: .35, cypress: .05, oak: .3, olive: .3 },
    ranges: [{ side: 'e', from: .5, to: .78, height: 11, dist: 14, kind: 'rock', tone: [.74, .73, .70] }, { side: 's', from: .1, to: .9, height: 8, dist: 60, kind: 'range', tone: BLUE, peaks: 3 }, { side: 'n', from: 0, to: 1, height: 6.5, dist: 22, kind: 'range', tone: WOODED, peaks: 5 }] }),
  // Lagoons behind the shore, pale garrigue limestone, Aleppo pine; the Pyrenees far to the south-west.
  narbo: look({ relief: { lift: 1.2, wood: .4, roll: .12 }, land: [1.05, 1.01, .86], earth: [.60, .50, .37], rock: [.86, .84, .78], arid: .28, altRock: [1.2, 2.2], sea: [1.1, 1.2, .98], fresh: [1.1, 1.2, .95], silt: [.12, .115, .066, .5], trees: { pine: .5, cypress: .1, oak: .3, olive: .1 },
    ranges: [{ side: 'w', from: .3, to: 1, height: 9, dist: 52, kind: 'range', tone: BLUE, snow: 5.5, peaks: 5 }, { side: 'n', from: 0, to: 1, height: 5, dist: 34, kind: 'range', tone: [.58, .6, .52], peaks: 5 }] }),
  // The Isthmus: pale marl and poros stone, cypress and olive, buff Corinthian roof tiles, Acrocorinth over the town.
  corinth: look({ relief: { lift: 1.6, wood: .5, roll: .3, ramps: [['s', 3.4, .2]] }, land: [1.1, 1.02, .84], earth: [.68, .60, .44], rock: [.86, .82, .70], arid: .42, altRock: [1.5, 2.8], sea: [.72, .9, 1.3], leaf: [1, .98, .9], trees: { pine: .3, cypress: .3, oak: .05, olive: .35 },
    tints: { plaster: [1.06, 1.04, .98], roof: [1.2, 1.18, .95], stone: [1.05, 1.03, .96] },
    ranges: [{ side: 's', from: .3, to: .75, height: 16, dist: 9, kind: 'rock', tone: [.72, .68, .58] }, { side: 's', from: 0, to: 1, height: 8, dist: 24, kind: 'range', tone: DRY, peaks: 5 }, { side: 'n', from: .1, to: 1, height: 9, dist: 60, kind: 'range', tone: BLUE, snow: 7.5, peaks: 4 }] }),
  // The Byrsa above the lake of Tunis: red-ochre soil, olive and dry scrub, the two horns of Bou Kornine across the gulf.
  carthage: look({ relief: { lift: 1.5, wood: .3, roll: .18 }, land: [1.13, 1, .8], earth: [.68, .46, .30], rock: [.84, .74, .56], arid: .55, altRock: [1.3, 2.4], sea: [.85, 1.15, 1.1], fresh: [1.2, 1.25, .9], leaf: [1.02, .97, .86], trees: { pine: .25, cypress: .1, oak: .1, olive: .55 },
    tints: { plaster: [1.05, 1, .9], stone: [1.06, .97, .8] },
    ranges: [{ side: 's', from: .55, to: .72, height: 10, dist: 48, kind: 'cone', tone: BLUE }, { side: 's', from: .68, to: .86, height: 9, dist: 50, kind: 'cone', tone: BLUE }, { side: 'w', from: 0, to: 1, height: 4, dist: 36, kind: 'range', tone: DRY, peaks: 4 }] }),
  // The bay of Palma: pine and holm oak on limestone, the Tramuntana range behind.
  palma: look({ relief: { lift: 1.4, wood: .8, roll: .2, ramps: [['n', 2.8, .22], ['w', 2, .15]] }, land: [1.05, 1.02, .85], earth: [.64, .47, .33], rock: [.84, .80, .72], arid: .28, altRock: [1.7, 2.9], sea: [.78, 1.1, 1.18], trees: { pine: .6, cypress: .05, oak: .15, olive: .2 },
    ranges: [{ side: 'n', from: 0, to: 1, height: 12, dist: 14, kind: 'range', tone: [.66, .66, .60], peaks: 6 }, { side: 'w', from: 0, to: .8, height: 9, dist: 18, kind: 'range', tone: [.62, .64, .56], peaks: 4 }] }),
  // The hill over the meeting of Arar and Rhodanus: cool green country, no olive; on a clear day the Alps to the east.
  lugdunum: look({ relief: { lift: 2, wood: 1, roll: .3, ramps: [['w', 2.6, .22]] }, land: [.86, 1.06, .86], earth: [.52, .46, .35], rock: [.58, .55, .51], altRock: [2.6, 3.8], fresh: [.9, 1.1, 1.15], silt: [.075, .118, .1, .42], leaf: [.9, 1.04, .9], trees: { pine: .05, cypress: 0, oak: .95, olive: 0 }, scrubOlive: false,
    tints: { plaster: [.93, .88, .8], roof: [.92, .9, .88] },
    ranges: [{ side: 'e', from: 0, to: 1, height: 13, dist: 64, kind: 'range', tone: BLUE, snow: 5.5, peaks: 7 }, { side: 'w', from: 0, to: 1, height: 6, dist: 18, kind: 'range', tone: WOODED, peaks: 4 }] }),
  // A headland in the Euxine: rain-green Pontic forest, a dark sea, olives all the same (Strabo 12.3.12).
  sinope: look({ relief: { lift: 1.9, wood: 1.1, roll: .25, ramps: [['s', 3, .22]] }, land: [.84, 1.06, .84], earth: [.60, .40, .30], rock: [.62, .60, .58], altRock: [2.4, 3.6], sea: [.62, .78, .98], leaf: [.88, 1.03, .88], trees: { pine: .25, cypress: 0, oak: .55, olive: .2 },
    ranges: [{ side: 's', from: 0, to: 1, height: 11, dist: 16, kind: 'range', tone: [.28, .40, .28], peaks: 6 }, { side: 's', from: 0, to: 1, height: 14, dist: 40, kind: 'range', tone: BLUE, snow: 11.5, peaks: 5 }] }),
  // Under the Apuan mountains: rain-green ground, oak and pine, and summits as pale as snow in August, which is bare marble. No quarry scars.
  luna: look({ relief: { lift: 1.9, wood: 1, roll: .12, ramps: [['n', 2.6, .18], ['e', 3.4, .2]] }, land: [.88, 1.07, .86], earth: [.53, .47, .37], rock: [.86, .86, .85], altRock: [1.6, 2.8], sea: [.82, .98, 1.08], fresh: [.95, 1.12, 1.06], silt: [.1, .11, .085, .4], leaf: [.91, 1.04, .9], trees: { pine: .35, cypress: 0, oak: .65, olive: 0 }, scrubOlive: false,
    tints: { plaster: [.97, .95, .9] },
    ranges: [{ side: 'e', from: 0, to: .62, height: 16, dist: 10, kind: 'range', tone: [.72, .73, .72], snow: 11.5, peaks: 6 }, { side: 'n', from: .3, to: 1, height: 13, dist: 14, kind: 'range', tone: [.62, .65, .62], snow: 11.8, peaks: 5 }, { side: 'w', from: .1, to: .75, height: 5, dist: 10, kind: 'range', tone: WOODED, peaks: 3 }] }),
  // The plain of Sybaris: wheat land as flat as water, a warm Ionian sea, Pollino white to the north and the dark Sila to the south.
  copia: look({ relief: { lift: .8, wood: .4, roll: .05, ramps: [['n', 1.8, .12]] }, land: [1.07, 1.03, .8], earth: [.60, .51, .36], rock: [.82, .78, .70], arid: .22, altRock: [1.4, 2.6], sea: [.74, .98, 1.2], fresh: [1.25, 1.25, .8], silt: [.17, .15, .075, .6], leaf: [1, 1, .9], trees: { pine: .2, cypress: .1, oak: .35, olive: .35 },
    ranges: [{ side: 'n', from: 0, to: .8, height: 14, dist: 22, kind: 'range', tone: GREY, snow: 10.5, peaks: 4 }, { side: 'w', from: 0, to: 1, height: 6, dist: 30, kind: 'range', tone: DRY, peaks: 5 }, { side: 's', from: 0, to: .8, height: 8, dist: 24, kind: 'range', tone: WOODED, peaks: 4 }] }),
  // The gulf of north-west Sardinia: low pale limestone, wind-bent scrub and wild olive, a very clear sea, the long back of Hercules’ island.
  turris: look({ relief: { lift: .9, wood: .3, roll: .2, ramps: [['s', 1.4, .18]] }, land: [1.04, 1, .8], earth: [.64, .53, .38], rock: [.87, .83, .72], arid: .4, altRock: [1.1, 2], sea: [.7, 1.14, 1.16], fresh: [1.05, 1.15, .9], silt: [.1, .1, .06, .35], leaf: [.97, .98, .86], trees: { pine: .15, cypress: 0, oak: .4, olive: .45 },
    ranges: [{ side: 'n', from: 0, to: .32, height: 4, dist: 26, kind: 'range', tone: BLUE, peaks: 3 }, { side: 's', from: .3, to: 1, height: 4.5, dist: 30, kind: 'range', tone: DRY, peaks: 3 }] }),
  // A wooded hill in a lake: oak and cypress over grey limestone, green brackish water, Corcyra along the west, Epirus standing up behind.
  buthrotum: look({ relief: { lift: 1.6, wood: 1, roll: .15, ramps: [['e', 2.8, .16]] }, land: [.93, 1.05, .84], earth: [.58, .45, .33], rock: [.78, .77, .73], altRock: [1.7, 3], sea: [.76, 1.02, 1.06], fresh: [.85, 1.08, .92], silt: [.08, .11, .08, .35], leaf: [.92, 1.03, .88], trees: { pine: .1, cypress: .2, oak: .5, olive: .2 },
    ranges: [{ side: 'w', from: 0, to: .7, height: 8, dist: 18, kind: 'range', tone: [.50, .56, .55], peaks: 3 }, { side: 'e', from: 0, to: 1, height: 13, dist: 20, kind: 'range', tone: GREY, snow: 11, peaks: 6 }, { side: 'n', from: .4, to: 1, height: 9, dist: 40, kind: 'range', tone: BLUE, peaks: 4 }] }),
  // The eastern plain of Corsica: a low flat-topped hill, holm oak and arbutus scrub, brown pebbly earth, and the whole west shut by granite mountains that keep their snow into May. Oglasa lies like a cone on the sea.
  aleria: look({ relief: { lift: 1.35, wood: .5, roll: .1, ramps: [['w', 2.6, .2]] }, land: [.99, 1.03, .83], earth: [.60, .47, .35], rock: [.74, .69, .65], arid: .16, altRock: [1.9, 3.1], sea: [.74, .97, 1.15], fresh: [.95, 1.14, 1], silt: [.1, .115, .075, .35], leaf: [.93, 1.01, .87], trees: { pine: .25, cypress: 0, oak: .65, olive: .1 },
    ranges: [{ side: 'w', from: 0, to: 1, height: 15, dist: 18, kind: 'range', tone: [.55, .55, .55], snow: 10.8, peaks: 7 }, { side: 'n', from: 0, to: .5, height: 7, dist: 26, kind: 'range', tone: WOODED, peaks: 4 }, { side: 'e', from: .16, to: .24, height: 3.4, dist: 62, kind: 'cone', tone: BLUE }] }),
  // The north shore of Lemannus: a green shelf with walnut and oak, the long dark wall of the Jura along the whole north-west, and the Alps of the Allobroges across the water with the white dome behind them to the south.
  equestris: look({ relief: { lift: 1.5, wood: 1.2, roll: .2, ramps: [['w', 3, .24], ['n', 2, .16]] }, land: [.84, 1.06, .86], earth: [.54, .47, .37], rock: [.74, .73, .70], altRock: [2.6, 3.8], fresh: [.78, 1.02, 1.2], silt: [.055, .115, .125, .3], leaf: [.88, 1.03, .9], trees: { pine: .06, cypress: 0, oak: .94, olive: 0 }, scrubOlive: false,
    tints: { plaster: [.95, .94, .92], roof: [.93, .9, .87] },
    ranges: [{ side: 'w', from: 0, to: 1, height: 10.5, dist: 17, kind: 'range', tone: WOODED, snow: 9.6, peaks: 6 }, { side: 'n', from: 0, to: .6, height: 8.5, dist: 26, kind: 'range', tone: WOODED, peaks: 4 }, { side: 'e', from: 0, to: 1, height: 11, dist: 40, kind: 'range', tone: BLUE, snow: 7, peaks: 7 }, { side: 's', from: .35, to: .8, height: 15, dist: 58, kind: 'range', tone: BLUE, snow: 4.5, peaks: 3 }] }),
  // A basin at the head of the Sybaris: oak and beech on pale limestone, the Pollino with its snow over the north, wooded mountains close behind to the west, and the plain of Thurii far down in the south-east.
  muranum: look({ relief: { lift: 1.9, wood: 1.3, roll: .3, ramps: [['w', 3.4, .24], ['n', 2.2, .12]] }, land: [.93, 1.02, .84], earth: [.60, .48, .35], rock: [.78, .76, .70], altRock: [2.6, 3.9], fresh: [.82, 1.04, 1.1], leaf: [.93, 1, .88], trees: { pine: .16, cypress: 0, oak: .84, olive: 0 }, scrubOlive: false,
    tints: { plaster: [.97, .95, .9], stone: [.97, .96, .93] },
    ranges: [{ side: 'n', from: 0, to: 1, height: 15.5, dist: 13, kind: 'range', tone: GREY, snow: 11.4, peaks: 5 }, { side: 'w', from: 0, to: 1, height: 11, dist: 11, kind: 'range', tone: WOODED, snow: 10.2, peaks: 5 }, { side: 's', from: 0, to: .65, height: 9.5, dist: 14, kind: 'range', tone: WOODED, peaks: 4 }, { side: 'e', from: .55, to: 1, height: 6, dist: 60, kind: 'range', tone: BLUE, peaks: 4 }] }),
});

// The building stone and roof clay of each place, by eye from what its ruins are made of: brown Tiber tuff, pale limestone at Cosa and
// Alba, honey travertine at Paestum, golden sandstones on the Spanish coast and in Mallorca, grey gneiss at Lugdunum;
// grey schist and sandstone at Luna before the marble, river cobbles and reused Greek blocks at Copia, cream limestone in Sardinia, hard grey limestone at Buthrotum, a brown pebble rock at Aleria, white Jura limestone at Equestris, pale limestone again at Muranum.
const QUARRIES = { ostia: [[.95, .86, .72], [1, .96, .92]], cosa: [[1, .99, .94], [1, 1, 1]], fregellae: [[.93, .88, .78], [.98, .94, .9]], agyrium: [[1.05, .96, .78], [1.12, 1.02, .82]], paestum: [[1.05, .96, .76], [1.1, 1, .84]], brundisium: [[1.08, 1, .82], [1.1, 1.04, .86]], placentia: [[.96, .92, .86], [1.02, .92, .84]], aquileia: [[1, .98, .95], [1, .93, .86]], carteia: [[1.05, .94, .74], [1.08, .98, .8]], narbo: [[1, .96, .86], [1.02, .97, .85]], palma: [[1.1, .98, .74], [1.05, .97, .82]], lugdunum: [[.86, .87, .88], [.92, .88, .86]], sinope: [[.80, .80, .80], [1.04, .82, .74]], tarraco: [[1.1, .97, .74], [1.05, .96, .8]], carthage: [[1.08, .97, .78], [1.06, .95, .78]],
  luna: [[.93, .94, .93], [1.01, .93, .87]], copia: [[1.02, .96, .82], [1.1, 1, .84]], turris: [[1.08, 1, .82], [1.05, .95, .82]], buthrotum: [[.94, .94, .90], [1.09, 1.01, .87]], aleria: [[.95, .89, .80], [1.04, .92, .83]], equestris: [[1, .98, .92], [.94, .93, .88]], muranum: [[1, .97, .89], [1.05, .95, .84]] };

export const PLACE_LOOK = Object.freeze(Object.fromEntries(Object.entries(LANDS).map(([id, l]) => [id, QUARRIES[id] ? deepFreeze({ ...l, tints: { ...l.tints, stone: QUARRIES[id][0], roof: QUARRIES[id][1] } }) : l])));
/** The look of a world's place, from its geography record ({ placeId, atlasId }); the defaults when it has none. */
export function lookFor(geography) {
  const id = geography?.placeId ?? (geography?.atlasId === 'ostia-castrum' ? 'ostia' : null);
  return (id && Object.hasOwn(PLACE_LOOK, id) && PLACE_LOOK[id]) || DEFAULT_LOOK;
}
export const localGround = geography => LOCAL_ART[geography?.placeId ?? geography?.like]?.ground ?? null;
export const localTrees = geography => LOCAL_ART[geography?.placeId ?? geography?.like]?.trees ?? null;
/** A tree species for a draw in [0, 1), by the place's shares. */
export function treeFor(look, draw, extra) {
  const shares = look?.trees ?? DEFAULT_LOOK.trees;
  const weights = [['oak',shares.oak],['pine',shares.pine],['cypress',shares.cypress],['olive',shares.olive],...Object.entries(extra??{})];
  const total = weights.reduce((sum,[,weight])=>sum+weight,0) || 1;
  let left = draw * total;
  for (const [kind,weight] of weights) { left -= weight; if (left < 0) return kind; }
  return 'oak';
}
/**
 * The culture of a people on the border, by its name or its look and not by the town it lives beside: whose face its envoys have. The Carni were Gauls to
 * the Romans (“de Galleis Karneis”, the triumph of 115), and Ebusus was a Punic city. Empty for whoever has no face of his own and is shown as the stranger with a letter.
 */
const BY_NAME = [
  ['ligurian', /Ligurian/], ['sardinian', /^(?:Balari|Sardi)$/], ['corsican', /^(?:Corsi|Old Alerians|Syrbi|Macrini)$/], ['', /Illyrians|Istri|Iapydes|Raeti/],
  ['hellenic', /Greek|Sicyon|Sinopeis|Paphlagon|Heniochi|Corcyraean|Chaonian|Thesprotian|Bosporan/]], BY_LOOK = { gaul: 'gallic', iberian: 'iberian', libyan: 'punic' };
export const cultureOf = ({ name, look }) => BY_NAME.find(([, names]) => names.test(name))?.[0] ?? BY_LOOK[look] ?? 'italic';
