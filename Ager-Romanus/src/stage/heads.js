// Fifteen heads by age, sex and custom. From a few steps off a head is modelled whole; near by, a painted face takes its
// place and only what stands out from it is modelled: a beard, a knot of hair, a plait, a cloth. Nothing about a head says
// who was free and who was not. Which customs these are, and how sure they are, is set out in PERIOD-AUDIT.md.
import { Matrix4, Vector3 } from 'three';
import { cutaway, folds, limb, mass, part, ripple, sculpt, tapered, weld } from './sculpt.js';
import { headGeometry } from './face-mesh.js';

const SKIN = ['#c58f68', 4], HAIR = ['#ffffff', 3], CLOTH = ['#ffffff', 2], EYE = ['#4c3226', 0], BAND = ['#a33d2a', 0];
const curl = (depth, n) => ripple(depth, [[n], [0, n * .85, n * .95]]), strands = ripple(.003, [[0, 30, 0, 34]]);
const both = f => [f(1), f(-1)];
/** Skull, nose, eyes and ears. `wide`, `jaw` and `nose` make one man’s face unlike the next. */
const face = ({ wide = 1, jaw = 1, nose = 1 }) => [
  mass([0, 1.665, .008], [.077 * wide, .1, .095], 2, SKIN, { k: .035 }), mass([0, 1.603, .034], [.052 * wide * jaw, .046, .058], 2, SKIN, { k: .04 }),
  limb([0, 1.676, .097], [0, 1.638, .1 + .014 * nose], .009, .0145, 2, SKIN, { k: .025 }), mass([0, 1.69, .086], [.05 * wide, .008, .014], 2, SKIN, { k: .02 }),
  ...both(s => mass([s * .032, 1.67, .093], [.0135, .0075, .009], 2, EYE, { k: .006 })), ...both(s => mass([s * .079 * wide, 1.648, .0], [.011, .028, .018], 2, SKIN, { k: .012 })), mass([0, 1.609, .092], [.022, .006, .008], 2, ['#9c5a46', 0], { k: .008 })];
const cap = (high, fold, back = .1) => [mass([0, 1.695, -.018], [.087, high, .102], 2, HAIR, { k: .012, fold }), mass([0, 1.64, -.052], [.076, .062, .058], 2, HAIR, { k: .02, fold })].concat(back > .1 ? [mass([0, 1.6, -.062], [.07, .05, .046], 2, HAIR, { k: .025, fold })] : []);
const beard = (long, fold) => [mass([0, 1.566 - long * .4, .056], [.068, .042 + long, .058], 2, HAIR, { k: .02, fold }), ...both(s => limb([s * .073, 1.645, .012], [s * .058, 1.585, .048], .012, .026, 2, HAIR, { k: .02, fold })), ...both(s => mass([s * .02, 1.617, .098], [.022, .0065, .012], 2, HAIR, { k: .008 }))];
const parted = [...both(s => mass([s * .036, 1.7, -.014], [.056, .083, .1], 2, HAIR, { k: .006, fold: strands })), ...both(s => mass([s * .066, 1.655, .012], [.024, .046, .05], 2, HAIR, { k: .015, fold: strands }))];
const knot = [mass([0, 1.632, -.118], [.046, .04, .038], 2, HAIR, { k: .015, fold: curl(.003, 110) })];
const plait = Array.from({ length: 7 }, (_, i) => mass([(i % 2 ? 1 : -1) * .006, 1.6 - i * .042, -.105 - .012 * Math.min(i, 3)], [.025 - i * .0015, .026, .02], i > 2 ? 1 : 2, HAIR, { k: .012 }));
/** The matron’s hair, wound up high with bands (tutulus: Varro, On the Latin Language 7.44). */
const tower = [limb([0, 1.74, -.04], [0, 1.8, -.05], .054, .036, 2, HAIR, { k: .015, fold: strands }), ...[[1.765, .056], [1.792, .048]].map(([y, r]) => mass([0, y, -.045], [r, .0065, r], 2, BAND, { k: .003 }))];
const kerchief = [mass([0, 1.706, -.026], [.094, .087, .108], 2, CLOTH, { k: .01, fold: folds(ripple(.004, [[60, 0, 34]]), cutaway(.055, .9)) }), mass([0, 1.628, -.095], [.05, .062, .036], 2, CLOTH, { k: .03 })];
/** A child’s head is large for the body: made greater about the neck. */
const CHILD = 1.2, grown = (list, k) => k === 1 ? list : list.map(m => { const at = p => [p[0] * k, 1.53 + (p[1] - 1.53) * k, p[2] * k]; return m.r ? { ...m, c: at(m.c), r: m.r.map(v => v * k) } : { ...m, a: at(m.a), b: m.b.map(v => v * k), ra: m.ra * k, rb: m.rb * k }; });
/** `look` is the painted face used near by (portrait-mesh.js), `build` its bones, `hair` the cap of hair, `stands` what stands out from the face. */
export const HEADS = Object.freeze({
  crop: { look: 0, build: {}, hair: cap(.086, curl(.004, 95)), stands: [] },
  curls: { look: 1, build: { wide: .98 }, hair: cap(.098, curl(.009, 78), .2), stands: [] },
  fringe: { look: 0, build: { wide: .93, nose: 1.7, jaw: .92 }, hair: [...cap(.084, strands), mass([0, 1.728, .058], [.062, .018, .04], 2, HAIR, { k: .012, fold: strands })], stands: [] },
  heavy: { look: 1, build: { wide: 1.05, jaw: 1.09, nose: .85 }, hair: cap(.088, curl(.005, 88)), stands: [] },
  lean: { look: 2, build: { wide: .92, jaw: .86, nose: 1.8 }, hair: [mass([0, 1.66, -.05], [.081, .055, .068], 2, HAIR, { k: .015, fold: strands }), mass([0, 1.738, -.03], [.055, .03, .06], 2, HAIR, { k: .012 })], stands: [] },
  beard: { look: 1, build: { nose: 1.2 }, hair: cap(.092, curl(.007, 84), .2), stands: beard(.012, curl(.005, 100)) },
  greybeard: { look: 2, build: { wide: .96, nose: 1.4 }, hair: cap(.084, strands), stands: beard(.03, strands) },
  knot: { look: 3, build: { wide: .95 }, hair: parted, stands: knot },
  tower: { look: 4, build: { wide: .93, jaw: .9 }, hair: parted, stands: tower },
  plait: { look: 4, build: { wide: .9, jaw: .86 }, hair: parted, stands: plait },
  kerchief: { look: 3, build: { wide: .97, jaw: 1.05 }, hair: parted, stands: kerchief },
  crone: { look: 5, build: { wide: .95, nose: 1.4 }, hair: parted, stands: knot },
  youth: { look: 1, build: { wide: .95, jaw: .9, nose: .9 }, hair: cap(.093, curl(.007, 82)), stands: [] },
  boy: { look: 1, build: { wide: .97, jaw: .82, nose: .45 }, size: CHILD, hair: cap(.09, curl(.006, 80)), stands: [] },
  girl: { look: 4, build: { wide: .95, jaw: .8, nose: .45 }, size: CHILD, hair: parted, stands: plait.slice(0, 4) }
});
/** What the hair of each painted face looks like in the sun. */
export const PAINTED_HAIR = Object.freeze(['#4a3324', '#2a1f19', '#625950', '#2b201b', '#3f2d21', '#6c6359']);
export const wholeHead = name => { const h = HEADS[name]; return grown([...face(h.build), ...h.hair, ...h.stands], h.size ?? 1); };
const TRESSES = new Map();
/** The heads whose faces are painted on the street's own sheet (street-media.js); the others are on the first (material-images.js). */
const NEIGHBOURS = Object.freeze({ fringe: 0, curls: 1, boy: 2, youth: 2, kerchief: 3, plait: 4, girl: 5 });
export const onStreetSheet = name => Object.hasOwn(NEIGHBOURS, name);
/**
 * The head of somebody near by, ears and all, tied to the neck. The painted front fades into the colour of the throat: how
 * far is kept in the fraction of the dye's slot, where the material for portraits (sculpt.js) looks for it.
 */
export function faceShape(name, fine) {
  const { look, build, size = 1 } = HEADS[name], street = onStreetSheet(name), g = headGeometry(NEIGHBOURS[name] ?? look, fine, { ...build, street, walker: true });
  const head = part(g, 2, ['#ffffff', 4], new Matrix4().makeTranslation(0, 1.53 + .023 * size, .005).scale(new Vector3(size, size, size))), { dye } = head.attributes;
  head.setAttribute('uv', g.attributes.uv); for (let i = 0; i < dye.count; i++) dye.setW(i, 4 + g.userData.skin[i]);
  // Ambient occlusion of the eight ear rings in street/head.rs.
  const steps = fine ? 18 : 10, rings = [.42,.57,.89,.72,1,.94,.73,.55];
  for (let i = dye.count-16*steps; i < dye.count; i++) {
    const k = rings[Math.floor((i-dye.count+16*steps)/steps)%8];
    dye.setXYZ(i,k,k*k,k*k);
  }
  head.userData.size = size;
  head.userData.lids = g.userData.lids; return head;
}
/** The curly head is painted in a deeper tone than the rest, and neck and hands go with it. Answers the dress and the tone of the face. */
export const complexion = (head, wear) => ({ faceTone: wear[3], wear: head === 'curls' ? [...wear.slice(0, 3), wear[3].map((n, i) => n * [.55, .47, .42][i])] : wear });
/** The dyes of a near head and of the hair that stands round it. */
export const faceDyes = (head, wear, faceTone) => [wear[3], PAINTED_HAIR[HEADS[head].look], '#ffffff', faceTone], hairDyes = (head, wear) => [wear[0], wear[1], PAINTED_HAIR[HEADS[head].look], wear[3]];

// Curved, tapering locks break up the silhouette above the temples and
// sweep into the hairline. Keep their roots below the sculpted crown.
function forelocks(name, h) {
  const scale = h.size ?? 1, width = h.build.wide ?? 1;
  const partedHair = h.hair === parted;
  const pieces = [];
  for (let i = -7; i <= 7; i++) {
    const t = i/7, side = i < 0 ? -1 : 1, turn = Math.abs(t);
    const x = t*.062, y = 1.717-.026*turn*turn+.005*Math.sin(i*1.7);
    const z = .087-.036*turn*turn;
    const sweep = partedHair ? .014*side : .009+.004*Math.cos(i*2.7);
    const ringlet = name==='curls' || name==='beard' || name==='youth';
    const path = [
      [x*.69,1.75,.026],
      [x*.91,1.743-.02*turn,z-.015],
      [x,y+.018,z+.002],
      [x+sweep,y,z+.004],
      [x+sweep+(ringlet?-.009:.003),y+(ringlet?.003:-.007),z-.008]
    ].map(([u,v,w])=>new Vector3(u*scale*width,1.53+(v-1.53)*scale,w*scale));
    const tube = tapered(path,.0036*scale,9,5,1.86);
    pieces.push(part(tube,2,[i%3?'#dfd3c9':'#fffdf7',3]));
  }
  return pieces;
}

// A painted face alone has no silhouette behind the temples. Keep the hair
// clear of the brow and carry the same ears and locks through a turn.
export function streetHair(name, cell, covered = false) {
  const key = `street/${name}/${cell}/${covered}`;
  if (!TRESSES.has(key)) {
    const h = HEADS[name], wide = h.build.wide ?? 1;
    const hair = h.hair.map(m => ({...m, r:[m.r[0]*wide, m.r[1], m.r[2]*.94]}));
    // Ears are part of the near head itself. Tuck the fringe back,
    // taper the locks above the ear and connect the braid to its crown.
    if(name==='fringe')hair[hair.length-1]=mass([0,1.726,.05],[.06,.023,.039],2,HAIR,{k:.012,fold:strands});
    if(name==='plait'||name==='girl')hair.push(mass([0,1.647,-.094],[.04,.049,.033],2,HAIR,{k:.018,fold:curl(.002,125)}));
    if(h.hair===parted)for(const m of hair.slice(2,4)){
      m.c=[m.c[0],1.69,.035];m.r=[.017,.041,.039];
    }
    // Grow beards from the jaw below the mouth. The whole-head beard
    // covers the lips of the closer, more forward-projecting portraits.
    let stands=h.stands;
    if(name==='beard'||name==='greybeard'){
      const long=name==='greybeard'?.024:.008, fold=curl(.0027,170);
      stands=[mass([0,1.54-long,.058],[.057,.029+long,.047],2,HAIR,{k:.01,fold}),
        ...both(s=>limb([s*.066,1.629,.024],[s*.049,1.553,.067],.009,.022,2,HAIR,{k:.013,fold})),
        ...both(s=>limb([s*.004,1.595,.102],[s*.032,1.582,.092],.007,.008,2,HAIR,{k:.006,fold}))];
    }
    const cap = sculpt(grown(covered ? stands : [...hair,...stands], h.size ?? 1), cell);
    TRESSES.set(key, covered || cell > .01 || name === 'kerchief' || name === 'lean' ? cap : weld(cap,...forelocks(name,h)));
  }
  return TRESSES.get(key);
}
