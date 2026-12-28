// A table in a court, a board on it, and somebody on the other side. The three boards are drawn after what has been found: a grid of
// lines for the soldiers (Varro, On the Latin Language 10.22), three rows of twelve signs parted in the middle for the twelve points
// (the lettered board from Ostia, CIL XIV 5317, among many), and lines scratched into a tile for the three pebbles.
// Metres. The games themselves are decided in boards/*.js; what stands where is told by the keeper of the game (board-ui.js).
import * as THREE from 'three';
import { openStage, at, noise } from './set.js';
import { portico } from './furnishings.js';
import { tumble, dieShape, dieSkin, STEPS } from './dice.js';
import { createFigures } from '../interior-figures.js';
import { spot } from '../boards/scripta.js';

const TOP = .74, TAU = Math.PI * 2, UP = new THREE.Vector3(0, 1, 0), { min, max, sin, cos, abs, PI } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => max(a, min(b, v)), smooth = t => t * t * (3 - 2 * t);
/** A late morning; the light comes in from the side and a little from behind, so that glass is seen lit through. */
const LIGHT = Object.freeze({ sun: [-.84, .64, -.2], colour: '#ffe0b4', power: 4.4, sky: '#2f6db0', low: '#ecd6b2', ground: '#8a7256', haze: '#dcc8a4', fill: .78, north: PI * .1 });
const seeded = seed => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };

// ── The boards ──
/** `w` and `d` of a board, its thickness, the radius of its stones, how far a finger may miss, and where its places lie. */
const BOARDS = Object.freeze({
  latrunculi: { w: .4, d: .4, h: .022, stone: .0145, near: .022, count: 64, place: i => [(i % 8 - 3.5) * .0425, (Math.floor(i / 8) - 3.5) * .0425] },
  scripta: { w: .56, d: .212, h: .026, stone: .0125, near: .026, count: 36, place: i => { const [c, r] = spot(i + 1); return [(c - 5.5) * .0405 + (c < 6 ? -.0155 : .0155), (r - 1) * .058]; } },
  lapilli: { w: .27, d: .27, h: .02, stone: .0165, near: .05, count: 9, place: i => [(i % 3 - 1) * .09, (Math.floor(i / 3) - 1) * .09] }
});
const PX = 2048;
/** Draws on a board seen from above, in metres from its middle: `ink` what is laid in or painted, `relief` what is cut (dark is deep). */
function plan({ w, d }, draw, fine) {
  const size = fine ? PX : PX / 2, sheets = [0, 1].map(k => { const c = document.createElement('canvas'); c.width = size; c.height = Math.round(size * d / w); const g = c.getContext('2d'); if (k) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } g.scale(size / w, size / w); g.translate(w / 2, d / 2); return g; });
  draw(...sheets); return sheets.map((g, k) => { const t = new THREE.CanvasTexture(g.canvas); if (!k) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
}
const DRAWN = {
  // Boxwood and ebony laid into walnut, the lines of bone. The corners are capped with bronze, as those of a board from Stanway were.
  latrunculi(ink, relief) {
    const c = .0425, R = 4 * c, box = (g, x, y, w, h, hue) => { g.fillStyle = hue; g.fillRect(x, y, w, h); };
    box(ink, -R - .011, -R - .011, 2 * R + .022, 2 * R + .022, '#2a1810'); box(ink, -R - .0075, -R - .0075, 2 * R + .015, 2 * R + .015, '#e4d3ab'); box(ink, -R - .0058, -R - .0058, 2 * R + .0116, 2 * R + .0116, '#2a1810'); ink.globalCompositeOperation = 'destination-out'; box(ink, -R, -R, 2 * R, 2 * R, '#000'); ink.globalCompositeOperation = 'source-over';
    for (let i = 0; i <= 8; i++) for (const turn of [0, 1]) { const p = -R + i * c, q = (g, wide, hue) => turn ? box(g, -R, p - wide / 2, 2 * R, wide, hue) : box(g, p - wide / 2, -R, wide, 2 * R, hue); q(ink, .0022, '#e8d9b4'); q(relief, .003, '#c4c4c4'); q(relief, .0018, '#f2f2f2'); }
    for (const x of [-1, 1]) for (const y of [-1, 1]) { ink.save(); ink.translate(x * (R + .0145), y * (R + .0145)); ink.fillStyle = '#c9983f'; ink.beginPath(); ink.arc(0, 0, .0062, 0, 7); ink.fill(); ink.restore(); relief.fillStyle = '#999'; relief.beginPath(); relief.arc(x * (R + .0145), y * (R + .0145), .0068, 0, 7); relief.fill(); relief.fillStyle = '#fff'; relief.beginPath(); relief.arc(x * (R + .0145), y * (R + .0145), .0058, 0, 7); relief.fill(); }
  },
  // Three rows of twelve signs with a rosette where the bar of a later board would be; the cuts rubbed with red, as letters on stone were.
  scripta(ink, relief) {
    const { place } = BOARDS.scripta, cut = (draw, wide, hue = '#8e2a1b') => { for (const [g, style, w] of [[relief, '#8a8a8a', wide * 1.5], [relief, '#4c4c4c', wide * .7], [ink, hue, wide]]) { g.strokeStyle = style; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); draw(g); g.stroke(); } };
    cut(g => g.rect(-.27, -.096, .54, .192), .0016); cut(g => g.rect(-.2655, -.0915, .531, .183), .0008);
    for (let i = 0; i < 36; i++) {
      const [x, y] = place(i), r = .0155, row = i < 12 ? 1 : i < 24 ? 0 : 2;
      // The outer rows carry squares, the middle one rings: they are not played alike.
      if (row === 1) { cut(g => { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }, .0014); cut(g => { g.moveTo(x + .0042, y); g.arc(x, y, .0042, 0, TAU); }, .001); }
      else { cut(g => g.rect(x - r, y - r, 2 * r, 2 * r), .0014); cut(g => { for (const e of [-1, 1]) { g.moveTo(x - r, y - e * r); g.lineTo(x + r, y + e * r); } }, .0007); }
    }
    // Half-rounds at the ends of the outer rows and a six-petalled flower in the middle, drawn with compasses.
    for (const y of [-.058, 0, .058]) { const r = y ? .0105 : .0135; cut(g => { g.moveTo(r, y); g.arc(0, y, r, 0, TAU); }, .001); for (let k = 0; k < 6; k++) { const a = k * PI / 3, px = cos(a) * r, py = y + sin(a) * r; cut(g => { g.moveTo(px + cos(a + PI * 2 / 3) * r, py + sin(a + PI * 2 / 3) * r); g.arc(px, py, r, a + PI * 2 / 3, a + PI * 4 / 3); }, .0008); } }
    for (const x of [-1, 1]) for (const y of [-.0285, .0285]) cut(g => { g.moveTo(x * .247, y); g.quadraticCurveTo(x * .12, y + .003 * Math.sign(y), x * .035, y); }, .0006);
  },
  // Scratched with a nail, and gone over more than once.
  lapilli(ink, relief) {
    const random = seeded(41), line = (x, y, u, v) => { for (let k = 0; k < 3; k++) { const j = () => (random() - .5) * .0028, a = [x + j(), y + j()], b = [u + j(), v + j()], m = [(a[0] + b[0]) / 2 + j(), (a[1] + b[1]) / 2 + j()]; for (const [g, hue, w] of [[relief, k ? '#8a8a8a' : '#3a3a3a', k ? .0009 : .0024], [ink, k ? 'rgba(247,214,178,.5)' : 'rgba(250,222,190,.85)', k ? .0006 : .0017]]) { g.strokeStyle = hue; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...m, ...b); g.stroke(); } } }, r = .09;
    for (const e of [-r, 0, r]) { line(-r - .003, e, r + .003, e); line(e, -r - .003, e, r + .003); } line(-r, -r, r, r); line(-r, r, r, -r);
    for (let i = 0; i < 9; i++) { const [x, y] = BOARDS.lapilli.place(i); relief.fillStyle = '#777'; relief.beginPath(); relief.arc(x, y, .0042, 0, 7); relief.fill(); ink.fillStyle = 'rgba(250,222,190,.7)'; ink.beginPath(); ink.arc(x, y, .0034, 0, 7); ink.fill(); }
  }
};
/** What the boards and the table are made of, worked out for every point of the block, so that the ends show their grain. */
const STUFF = {
  wood: (light, dark, close) => `vec3 q=vO*${close.toFixed(1)};float wave=fbm(q.xz*vec2(1.1,3.))*.5;float d=length(vec2(q.y+1.1+.18*sin(q.x*1.3),q.z*1.25+wave+.3*sin(q.x*.9+1.)));float ring=sin(d*34.+fbm(q.xz*2.)*3.);
    float fibre=vn(vec2(q.x*7.,q.z*230.))*.6+vn(vec2(q.x*19.,q.z*540.))*.4;float pore=smoothstep(.7,.95,vn(vec2(q.x*11.,q.z*460.)))*.7;
    stuff=mix(${dark},${light},smoothstep(-.9,.9,ring)*.55+fibre*.45);stuff*=1.-.45*pore;stuff*=.86+.28*fbm(q.xz*1.7+3.);slick=.36+.22*fibre+.2*pore;grit=vec2(fibre-.5,pore)*.10;`,
  marble: () => `vec3 q=vO*9.;float w=fbm(q.xz*1.1+fbm(q.zx*2.3)*1.6);float vein=1.-smoothstep(.0,.05,abs(w-.46));float thin=1.-smoothstep(.0,.02,abs(fbm(q.xz*3.1+7.)-.5));
    stuff=mix(vec3(.80,.765,.69),vec3(.70,.655,.58),fbm(q.xz*.8+2.));stuff=mix(stuff,vec3(.47,.44,.42),vein*.42+thin*.14);stuff*=.94+.1*vn(q.xz*90.);slick=.34+.16*vn(q.xz*14.);grit=vec2(vn(q.xz*60.)-.5,vn(q.zx*60.)-.5)*.05;`,
  tile: () => `vec3 q=vO*10.;float f=fbm(q.xz*2.2),s=vn(q.xz*70.),b=smoothstep(.56,.72,fbm(q.xz*23.+q.y*9.));stuff=mix(vec3(.52,.235,.135),vec3(.69,.37,.23),f*1.1);stuff*=.84+.3*s;stuff=mix(stuff,vec3(.33,.17,.11),b*.4);stuff=mix(stuff,vec3(.74,.55,.38),smoothstep(.6,.8,fbm(q.xz*.9+5.))*.35);slick=.9;grit=vec2(s-.5,vn(q.zx*70.+3.)-.5)*.35;`
};
/** A block of one stuff with worn edges. `drawn` is the plan laid on its upper face; `cut` how deep its darkest lines go, in metres. */
function block({ w, h, d, edge = .004, stuff, drawn = null, cut = 0, coat = 0 }) {
  const shape = new THREE.Shape(), r = edge * 1.6, x = w / 2 - edge, y = d / 2 - edge; shape.moveTo(-x + r, -y); shape.lineTo(x - r, -y); shape.quadraticCurveTo(x, -y, x, -y + r); shape.lineTo(x, y - r); shape.quadraticCurveTo(x, y, x - r, y); shape.lineTo(-x + r, y); shape.quadraticCurveTo(-x, y, -x, y - r); shape.lineTo(-x, -y + r); shape.quadraticCurveTo(-x, -y, -x + r, -y);
  const g = new THREE.ExtrudeGeometry(shape, { depth: h - 2 * edge, bevelEnabled: true, bevelSize: edge, bevelThickness: edge, bevelSegments: 3, curveSegments: 5 }).rotateX(-PI / 2).translate(0, edge, 0), m = new THREE.MeshPhysicalMaterial({ roughness: .6, clearcoat: coat, clearcoatRoughness: .3 });
  m.onBeforeCompile = s => {
    if (drawn) Object.assign(s.uniforms, { ink: { value: drawn[0] }, relief: { value: drawn[1] } });
    s.vertexShader = 'varying vec3 vO,vN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vN=normal;');
    s.fragmentShader = `${noise}varying vec3 vO,vN;${drawn ? 'uniform sampler2D ink,relief;' : ''}\n` + s.fragmentShader
      .replace('#include <map_fragment>', `vec3 stuff;float slick;vec2 grit;{${stuff}}vec2 lean=grit*smoothstep(.5,.9,vN.y);
        ${drawn ? `if(vN.y>.5){vec2 st=vec2(vO.x/${w.toFixed(4)}+.5,.5-vO.z/${d.toFixed(4)});vec4 laid=texture2D(ink,st);stuff=mix(stuff,laid.rgb*(.9+.2*vn(vO.xz*900.)),laid.a);slick=mix(slick,.42,laid.a);
         const vec2 e=vec2(${(1 / PX).toFixed(6)},${(w / d / PX).toFixed(6)});float a=texture2D(relief,st).r;stuff*=mix(.55,1.,a);lean+=vec2(a-texture2D(relief,st+vec2(e.x,0.)).r,texture2D(relief,st+vec2(0.,e.y)).r-a)*${(cut * PX / w).toFixed(3)};}` : ''}
        diffuseColor.rgb=stuff;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=slick;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(lean.x,0.,lean.y,0.)).xyz);');
  };
  m.customProgramCacheKey = () => `board/${stuff.length}/${w}/${d}/${!!drawn}`;
  const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; return mesh;
}

// ── The stones ──
const lathe = (profile, sides) => new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), sides);
/** Counters turned on a lathe: a low dome above, flat below. */
const counterShape = fine => lathe([[0, 0], [.9, 0], [.985, .05], [1, .13], [.985, .22], [.9, .34], [.72, .45], [.45, .53], [.2, .56], [0, .565]], fine ? 40 : 22);
/** A pebble from a beach. */
function pebbleShape(fine) { const g = new THREE.SphereGeometry(1, fine ? 30 : 16, fine ? 20 : 11), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .07 * sin(x * 2.3 + 1) + .05 * sin(z * 3.1 + 2) + .03 * sin(x * 4 - z * 3); p.setXYZ(i, x * k, y * .42 * (1 + .1 * x) + .42, z * k * .9); } g.computeVertexNormals(); return g; }
/** The two sides. `glow` is what the light brings through; bone lets none through. */
const SIDES = Object.freeze([{ hue: '#e9dcbd', mark: '#7c3a22', glow: [0, 0, 0], rough: .42 }, { hue: '#16283f', mark: '#d8c48e', glow: [.12, .42, .95], rough: .16 }]);
function stoneSkin({ hue, mark, glow, rough }, pebble, toSun) {
  const m = new THREE.MeshPhysicalMaterial({ color: hue, roughness: pebble ? .55 : rough, clearcoat: pebble ? .25 : .7, clearcoatRoughness: .2 }), sun = { value: toSun }, through = glow.some(Boolean) && !pebble;
  m.onBeforeCompile = s => {
    s.uniforms.toSun = sun; s.uniforms.mark = { value: new THREE.Color(mark) };
    s.vertexShader = 'varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    s.fragmentShader = `${noise}varying vec3 vO;uniform vec3 toSun,mark;\n` + s.fragmentShader
      .replace('#include <map_fragment>', pebble ? 'float speck=fbm(vO.xz*3.+vO.y*5.);diffuseColor.rgb*=.72+.56*speck;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.47,.41),smoothstep(.6,.78,vn(vO.xz*2.1+vO.y*4.))*.22);' : `float r=length(vO.xz),aa=fwidth(r)*1.2+1e-4;
        // Rings turned into the upper side; a cross cut into the lower one, which shows when a stone is tied and turned over.
        float ring=(1.-smoothstep(.09,.3,aa))*max(max(1.-smoothstep(.035,.035+aa,abs(r-.62)),1.-smoothstep(.03,.03+aa,abs(r-.36))),1.-smoothstep(.09,.09+aa,r))*step(.2,vO.y);float cross_=(1.-smoothstep(.07,.07+aa,min(abs(vO.x-vO.z),abs(vO.x+vO.z))*.707))*step(vO.y,.02)*step(r,.72);
        diffuseColor.rgb*=.86+.28*fbm(vO.xz*2.7+vO.y);diffuseColor.rgb=mix(diffuseColor.rgb,mark,max(ring*.8,cross_));`)
      .replace('#include <opaque_fragment>', `${through ? `{vec3 ray=refract(-normalize(vViewPosition),normal,.66),l=normalize((viewMatrix*vec4(toSun,0.)).xyz);outgoingLight+=vec3(${glow.join()})*(pow(max(0.,dot(ray,l)),3.)*1.5+.10*pow(1.-max(0.,dot(normal,normalize(vViewPosition))),2.));}` : ''}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `stone/${pebble}/${hue}`; return m;
}

// ── What else lies on the table ──
function props(scene, game, random, fine) {
  const n = fine ? 40 : 18, clay = new THREE.MeshPhysicalMaterial({ color: '#b5623d', roughness: .78 }), black = new THREE.MeshPhysicalMaterial({ color: '#15110f', roughness: .34, clearcoat: .6, clearcoatRoughness: .3, side: THREE.DoubleSide }), wine = new THREE.MeshPhysicalMaterial({ color: '#3b0a12', roughness: .22 }), bronze = new THREE.MeshStandardMaterial({ color: '#a8773a', metalness: .85, roughness: .36 }), nut = new THREE.MeshStandardMaterial({ color: '#8d5f34', roughness: .8 });
  const put = (g, m, x, y, z, turn = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, TOP + y, z); o.rotation.y = turn; o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  // Black-gloss ware of Campania, on every table of the third and second centuries: a cup with two handles and a bowl.
  const cup = [[0, .004], [.021, .004], [.024, 0], [.026, .004], [.017, .012], [.016, .02], [.036, .032], [.047, .05], [.049, .07], [.0465, .07], [.0445, .051], [.034, .0355], [0, .029]], [cx, cz] = game === 'scripta' ? [.40, -.16] : [.335, -.17];
  put(lathe(cup, n), black, cx, 0, cz); put(new THREE.CircleGeometry(.0445, n).rotateX(-PI / 2), wine, cx, .056, cz); for (const e of [-1, 1]) { const h = put(new THREE.TorusGeometry(.015, .0034, 8, 18), black, cx + e * .058, .054, cz); h.scale.set(1.1, .8, 1); }
  const [bx, bz] = game === 'scripta' ? [-.41, -.19] : [-.35, -.2]; put(lathe([[0, .005], [.03, .005], [.032, 0], [.035, .005], [.03, .012], [.06, .026], [.071, .042], [.068, .042], [.057, .029], [0, .018]], n), black, bx, 0, bz);
  const kernel = new THREE.SphereGeometry(.0105, fine ? 14 : 8, fine ? 10 : 6).scale(1, .92, 1.16), heap = new THREE.InstancedMesh(kernel, nut, 26); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .0125 * Math.sqrt(i % 17), up = i < 17 ? 0 : .015; heap.setMatrixAt(i, at(bx + cos(a) * r * (up ? .5 : 1), TOP + .032 + up - r * .05, bz + sin(a) * r * (up ? .5 : 1), random() * 6, 1)); heap.setColorAt(i, new THREE.Color().setScalar(.7 + random() * .5)); } heap.castShadow = heap.receiveShadow = true; scene.add(heap);
  if (game === 'scripta') {
    // The cup the dice are shaken in.
    const cupped = new THREE.Group(), body = new THREE.Mesh(lathe([[0, 0], [.023, 0], [.0245, .003], [.022, .008], [.0195, .03], [.021, .056], [.0245, .062], [.0245, .066], [.0225, .066], [.019, .056], [.0175, .03], [0, .008]], n), new THREE.MeshPhysicalMaterial({ color: '#d9c49a', roughness: .5, clearcoat: .3, side: THREE.DoubleSide })); body.castShadow = body.receiveShadow = true;
    for (const y of [.018, .043]) { const band = new THREE.Mesh(new THREE.TorusGeometry(.0205, .0013, 6, n).rotateX(PI / 2).translate(0, y, 0), bronze); cupped.add(band); } cupped.add(body); scene.add(cupped); return cupped;
  }
  // A lamp of clay, not yet lit.
  put(lathe([[0, 0], [.02, 0], [.034, .012], [.034, .02], [.024, .027], [.012, .0275], [.011, .025], [0, .025]], n), clay, .345, 0, .1); const nose = put(new THREE.CapsuleGeometry(.0105, .03, 5, 12).rotateX(PI / 2), clay, .322, .0165, .127, -.7); nose.scale.y = .8; put(new THREE.TorusGeometry(.012, .0032, 7, 16), clay, .374, .022, .078, .9); return null;
}
/** A small table with a round-edged top on four splayed legs. */
function table(scene, w, d) {
  const stuff = STUFF.wood('vec3(.215,.108,.052)', 'vec3(.085,.038,.018)', 2.4), top = block({ w, h: .036, d, edge: .008, stuff, coat: .16 }); top.position.y = TOP - .036; scene.add(top);
  const leg = new THREE.CylinderGeometry(.027, .018, TOP - .036, 12), m = new THREE.MeshStandardMaterial({ color: '#4a2b18', roughness: .6 }), feet = new THREE.InstancedMesh(leg, m, 4); let i = 0; for (const x of [-1, 1]) for (const z of [-1, 1]) feet.setMatrixAt(i++, new THREE.Matrix4().compose(V(x * (w / 2 - .06), (TOP - .036) / 2, z * (d / 2 - .06)), new THREE.Quaternion().setFromEuler(new THREE.Euler(z * .05, 0, -x * .05)), V(1, 1, 1))); feet.castShadow = true; scene.add(feet);
}

/** Marks laid over a place: rings for what may be taken up, fields for where it may go. Four kinds, each one mesh. */
const MARKS = Object.freeze({ pick: { hue: '#ffd166', inner: .8, k: 1.34 }, held: { hue: '#fff1b8', inner: .7, k: 1.5 }, goal: { hue: '#8fe3b0', inner: 0, k: .62 }, take: { hue: '#ff8a66', inner: .7, k: 1.5 }, last: { hue: '#f4e3b8', inner: .88, k: 1.42 }, here: { hue: '#ffffff', inner: .86, k: 1.75 } });
const NUMERALS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];

/**
 * `game` is latrunculi, scripta or lapilli, `stones` how many each side has; `rival` { guise, seed, world } is who sits opposite, as
 * face-picture.js would draw him. A place is a number, or `[side, i]` for the i-th stone lying at that side's edge of the board.
 */
export function createBoardScene(canvas, { game, stones: count = 16, quality = 1, place = {}, seed = 240, rival, reduced = false }) {
  const stage = openStage(canvas, LIGHT, quality, place), { scene, camera, look } = stage, board = BOARDS[game], random = seeded(seed * 31 + 7), fine = quality > 0, own = []; stage.renderer.toneMappingExposure = 1; if (!quality && devicePixelRatio > 1) stage.sharp = 1.6; // little is drawn here, and it is looked at closely
  const keep = x => { own.push(x); return x; };
  // ── The court: paving, a covered walk behind, and something green ──
  const { shafts, flat } = { hellenic: { shafts: 'doric' }, punic: { shafts: 'pier', flat: true }, iberian: { shafts: 'post' }, gallic: { shafts: 'post' } }[stage.manner.culture] ?? { shafts: 'tuscan' };
  stage.make(b => { b.box(0, -.2, 0, 26, .2, 22, 'signinum', '#d8cbb4'); }, 0, 0, 0);
  const walk = { shafts, flat, storeys: 1, dado: 'red' }; stage.make(b => portico(b, { ...walk, length: 21, seed: seed % 7 }), 0, 0, -4.6); stage.make(b => portico(b, { ...walk, length: 15, seed: 3 + seed % 5 }), -9.2, 0, 1, PI / 2);
  stage.plant([['bush', -3.4, 0, -3.5, 1.15], ['bush', 3.1, 0, -3.6, 1.3], [look.trees.olive > .05 ? 'olive' : null, 5.6, 0, -2.6, 3.4], ['vine', -5.7, 0, -1.9, 2.6]]);
  const wide = game === 'scripta' ? 1.1 : .94, deep = game === 'scripta' ? .9 : .8; table(scene, wide, deep);
  const cup = props(scene, game, random, fine), figures = createFigures(scene, rival.seed, rival.world, fine), sitter = { ...rival.guise, pose: 'sit', act: 'ponder', x: 0, z: -deep / 2 - .36, turn: 0, label: '', text: '' }; figures.set([sitter]);
  stage.make(b => { b.box(0, 0, 0, .52, .4, .46, 'wood', 'oak'); b.box(0, .4, 0, .56, .06, .5, 'linen', 'red'); }, 0, 0, sitter.z - .06);

  // ── The board and its stones ──
  const ground = new THREE.Group(), drawn = plan(board, DRAWN[game], fine).map(keep); ground.position.y = TOP; scene.add(ground);
  ground.add(block({ w: board.w, h: board.h, d: board.d, drawn, ...{ latrunculi: { stuff: STUFF.wood('vec3(.60,.40,.215)', 'vec3(.36,.205,.10)', 5.5), cut: .00045, coat: .5 }, scripta: { stuff: STUFF.marble(), cut: .0011, edge: .005, coat: .12 }, lapilli: { stuff: STUFF.tile(), cut: .0012, edge: .005 } }[game] }));
  const pebble = game === 'lapilli', shape = pebble ? pebbleShape(fine) : counterShape(fine), high = (pebble ? .8 : .565) * board.stone, stones = SIDES.map(s => { const m = new THREE.InstancedMesh(shape, stoneSkin(s, pebble, stage.toSun), 24); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; for (let i = 0; i < 24; i++) m.setColorAt(i, new THREE.Color().setScalar(.88 + random() * .2)); ground.add(m); return m; });
  // Light gathered by the dark stones and thrown on the board behind them.
  const spill = document.createElement('canvas'); spill.width = spill.height = 64; { const g = spill.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(90,170,255,.9)'); r.addColorStop(.4, 'rgba(50,120,220,.34)'); r.addColorStop(1, 'rgba(20,60,140,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
  const caustic = pebble ? null : new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: keep(new THREE.CanvasTexture(spill)), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .36 }), 24); if (caustic) { caustic.count = 0; caustic.frustumCulled = false; ground.add(caustic); }
  const pieces = new Map(), rim = board.d / 2 + .024, row = pebble ? count : max(15, count), room = min(board.stone * 2.15, board.w / (row - 1));
  /** Where a stone lies: a place on the board, `level` stones high, or the edge of the table on its owner's side. */
  function lies(p, level = 0) {
    if (Array.isArray(p)) { const [side, i] = p; return V((i - (row - 1) / 2) * room * (side ? -1 : 1), 0, (side ? -1 : 1) * (rim + (i % 2) * .004)); }
    const [x, z] = board.place(p); return V(x, board.h + level * high, z);
  }
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), flip = new THREE.Quaternion(), S = V(1, 1, 1).multiplyScalar(board.stone), sunward = stage.toSun.clone().setY(0).normalize();
  /** Brings the instances up to where the stones are now. */
  function lay() {
    const n = [0, 0]; for (const s of pieces.values()) {
      const i = n[s.side]++; s.index = i; q4.setFromAxisAngle(UP, s.turn); flip.setFromAxisAngle(s.axis, s.over * PI); q4.premultiply(flip); const p = V(0, s.over ? sin(s.over * PI) * board.stone + (s.over > .5 ? high : 0) : 0, 0).add(s.at); stones[s.side].setMatrixAt(i, m4.compose(p, q4, S));
      if (s.side && caustic) { const low = p.y < board.h + .03 && !s.over; m4.compose(V(p.x, low ? p.y + .0006 : -1, p.z).addScaledVector(sunward, -board.stone * 1.12), q4.setFromAxisAngle(UP, 0), V(1, 1, 1).multiplyScalar(board.stone * 2.3)); caustic.setMatrixAt(i, m4); }
    }
    stones.forEach((m, k) => { m.count = n[k]; m.instanceMatrix.needsUpdate = true; }); if (caustic) { caustic.count = n[1]; caustic.instanceMatrix.needsUpdate = true; }
  }
  // ── Marks, numbers ──
  const marks = Object.fromEntries(Object.entries(MARKS).map(([k, { hue, inner, k: size }]) => { const m = new THREE.InstancedMesh(inner ? new THREE.RingGeometry(inner, 1, 40).rotateX(-PI / 2) : new THREE.CircleGeometry(1, 28).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: hue, transparent: true, opacity: .9, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }), 64); m.count = 0; m.frustumCulled = false; m.renderOrder = 2; ground.add(m); m.userData.size = size; return [k, m]; }));
  const signs = new Map(), labels = new THREE.Group(); ground.add(labels);
  const sign = text => { if (!signs.has(text)) { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.font = '600 46px "EB Garamond",Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 9; g.strokeStyle = 'rgba(24,14,8,.85)'; g.lineJoin = 'round'; g.strokeText(text, 64, 34); g.fillStyle = '#fff2cc'; g.fillText(text, 64, 34); const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; signs.set(text, keep(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, toneMapped: false }))); } return signs.get(text); };
  // ── The way round, and the dice ──
  const heads = game === 'scripta' ? (() => { const m = new THREE.InstancedMesh(new THREE.ShapeGeometry(new THREE.Shape([[-.7, -.8], [.9, 0], [-.7, .8], [-.25, 0]].map(p => new THREE.Vector2(...p)))).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#2f8f6a', transparent: true, opacity: .85, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3 }), board.count); m.frustumCulled = m.visible = false; m.renderOrder = 3; ground.add(m); return m; })() : null;
  /** A wave runs along the heads in the direction of play. */
  function follow() { for (let i = 0; i < board.count; i++) { const [x, z] = board.place(i), [u, v] = i < board.count - 1 ? board.place(i + 1) : [x + 1, z], wave = 1 - ((time * .32 - i / board.count) % 1 + 1) % 1, turn = Math.atan2(-(v - z), u - x), k = .0046 + .005 * max(0, 1 - (1 - wave) * 6); heads.setMatrixAt(i, m4.compose(V(x + (u - x) * (i < board.count - 1 ? .5 : .02), board.h + .001, z + (v - z) * .5), q4.setFromAxisAngle(UP, turn), V(k, 1, k))); } heads.instanceMatrix.needsUpdate = true; }
  const dice = game === 'scripta' ? (() => { const skin = keep(dieSkin(random)), m = new THREE.MeshPhysicalMaterial({ map: skin, roughness: .42, clearcoat: .3 }), g = dieShape(); return [0, 1].map(() => { const o = new THREE.Mesh(g, m); o.scale.setScalar(.0155); o.castShadow = o.receiveShadow = true; o.visible = false; scene.add(o); return o; }); })() : [];

  // ── The eye ──
  const eye = V(0, 1.5, 1.2), aim = V(0, TOP, 0), views = { board: null, rival: null }; let view = 'board', upright = false, time = 0, drift = reduced ? 1 : 0;
  /** The part of the window that belongs to the board: shares of its height kept clear above and below. */
  let clear = [.1, .2];
  const throwAt = () => upright ? V(0, 0, board.w / 2 + .05) : V(0, 0, board.d / 2 + .085);
  function frame() {
    stage.size(); upright = camera.aspect < .82; const turned = upright && game === 'scripta'; ground.rotation.y = turned ? PI / 2 : 0; ground.updateMatrixWorld();
    camera.fov = upright ? 40 : 34; camera.clearViewOffset(); camera.updateProjectionMatrix();
    const hx = (turned ? board.d / 2 + .04 : board.w / 2) + .012, near = (turned ? board.w / 2 : rim + .012) + (dice.length ? .1 : .012), far = turned ? board.w / 2 : rim + .012, corners = [[-hx, near], [hx, near], [-hx, -far], [hx, -far]].map(([x, z]) => V(x, TOP + board.h, z)), probe = camera.clone(), pitch = upright ? 1.12 : .98, p = V(0, 0, 0);
    // Step back until every corner fits the part of the window that is free, then settle the board in the middle of that part.
    const goal = V(0, TOP, 0), room = [-1 + 2 * clear[1], 1 - 2 * clear[0]]; let away = 1;
    const box = d => { probe.position.set(0, TOP + sin(pitch) * d, goal.z + cos(pitch) * d); probe.lookAt(goal); probe.updateMatrixWorld(); let l = 9, r = -9, b = 9, t = -9; for (const c of corners) { p.copy(c).project(probe); l = min(l, p.x); r = max(r, p.x); b = min(b, p.y); t = max(t, p.y); } return [max(-l, r), b, t]; };
    for (let k = 0; k < 8; k++) { let low = .2, high = 6; for (let i = 0; i < 18; i++) { const d = (low + high) / 2, [side, b, t] = box(d); if (side <= .955 && t - b <= room[1] - room[0]) high = d; else low = d; } away = high; const [, b, t] = box(high); goal.z += ((room[0] + room[1]) / 2 - (b + t) / 2) * high * .4; }
    views.board = { eye: V(0, TOP + sin(pitch) * away, goal.z + cos(pitch) * away), aim: goal }; views.rival = { eye: V(.16, TOP + .5, upright ? 1.5 : 1.02), aim: V(0, TOP + (upright ? .16 : .24), -.35) };
  }
  // ── What is moving ──
  const running = new Set(); let think = 0;
  const animate = (seconds, step) => new Promise(done => { const job = { t: 0, seconds: reduced ? min(seconds, .12) : seconds, step, done }; running.add(job); });
  const wait = seconds => animate(seconds, () => {});
  let struck = () => {};
  frame();
  const ray = new THREE.Raycaster(), flatly = new THREE.Plane(UP, -(TOP + board.h)), hit = V(0, 0, 0);
  return {
    camera, dice, get view() { return view; },
    /** Called with 'stone', 'die' or 'cup' and a strength when something can be heard. */
    set onStrike(fn) { struck = fn; },
    /** Puts the stones where they belong at once: a list of { id, side, at, level, tied }. */
    set(list) { pieces.clear(); for (const s of list) pieces.set(s.id, { ...s, at: lies(s.at, s.level), turn: random() * TAU, over: s.tied ? 1 : 0, axis: V(1, 0, 0) }); lay(); },
    /** Moves every stone that lies elsewhere now than before, one after the other where `via` names a way: { id: [place, ...] }. */
    async show(list, { via = {}, pace = 1 } = {}) {
      const all = []; for (const s of list) {
        const p = pieces.get(s.id), to = lies(s.at, s.level), stops = (via[s.id] ?? []).map(q => lies(q)).concat(to); if (!p) { pieces.set(s.id, { ...s, at: to, turn: random() * TAU, over: 0, axis: V(1, 0, 0) }); continue; }
        if (p.at.distanceToSquared(to) > 1e-8) all.push((async () => { for (const stop of stops) { const from = p.at.clone(), far = from.distanceTo(stop), rise = .016 + min(.05, far * .3); await animate((.2 + min(.34, far * 1.1)) / pace, t => { const e = smooth(t); p.at.lerpVectors(from, stop, e); p.at.y += sin(t * PI) * rise; }); p.at.copy(stop); struck('stone', .5 + far); } })());
        const over = s.tied ? 1 : 0; if (p.over !== over) all.push((async () => { await wait(.22 / pace); const from = p.over; p.axis.set(random() - .5, 0, random() - .5).normalize(); await animate(.34 / pace, t => { p.over = from + (over - from) * smooth(t); }); p.over = over; struck('stone', .35); })());
      }
      const ids = new Set(list.map(s => s.id)); for (const id of pieces.keys()) if (!ids.has(id)) pieces.delete(id); await Promise.all(all); lay();
    },
    /** Lifts a stone a little off the board while it is held, and follows the pointer with it when `to` is a point of the window. */
    hold(id, to = null) { const p = pieces.get(id); if (!p) return; p.home ??= p.at.clone(); if (to) { const h = this.point(...to); if (h) { ground.worldToLocal(h); p.at.set(h.x, p.home.y + .02, h.z); } } else p.at.copy(p.home).y += .008; lay(); },
    drop(id) { const p = pieces.get(id); if (p?.home) { p.at.copy(p.home); delete p.home; lay(); } },
    /** Where a stone is let go it stays: its next move begins there. */
    release(id) { const p = pieces.get(id); if (p) delete p.home; },
    /** Lays marks by kind, each a list of { at, level }; one with a `die` has its number written over it. */
    mark(kinds) {
      labels.clear(); for (const [k, m] of Object.entries(marks)) {
        const list = kinds[k] ?? []; m.count = list.length; m.instanceMatrix.needsUpdate = true;
        list.forEach(({ at: q, level, die }, i) => { const p = lies(q, level); p.y += .0012; m.setMatrixAt(i, m4.compose(p, q4.identity(), V(1, 1, 1).multiplyScalar(board.stone * m.userData.size))); if (die) { const s = new THREE.Sprite(sign(NUMERALS[die])); s.position.copy(p).y += .012; s.scale.set(.056, .028, 1); s.renderOrder = 5; labels.add(s); } });
      }
    },
    /** Shows, or hides, the way round the board: small heads that follow one another from place to place. */
    way(shown) { if (heads) heads.visible = shown; },
    /** Where a place lies as the player sees the board: to the right, and towards him. */
    where(q) { const p = ground.localToWorld(lies(q)); return [p.x, p.z]; },
    wait,
    point(x, y) { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), camera); return ray.ray.intersectPlane(flatly, hit) ? hit.clone() : null; },
    /** The place under a point of the window, or -1. */
    pick(x, y) { const h = this.point(x, y); if (!h) return -1; ground.worldToLocal(h); let best = -1, near = board.near; for (let i = 0; i < board.count; i++) { const [px, pz] = board.place(i), d = Math.hypot(px - h.x, pz - h.z); if (d < near) { near = d; best = i; } } return best; },
    /** Whether a point of the window lies on the edge of the board where `side` keeps its stones. */
    atEdge(x, y, side) { const h = this.point(x, y); if (!h) return false; ground.worldToLocal(h); return abs(h.x) < board.w / 2 && (side ? -h.z : h.z) > rim - .016 && (side ? -h.z : h.z) < rim + .03; },
    /** Shakes the cup and throws; resolves when the dice lie still. */
    async throw(shown, side) {
      const goal = throwAt().setY(0), from = V(goal.x + (upright ? .07 : .27), .1, goal.z + (side ? -.06 : .06)), rest = cup.position.clone(), base = V(0, TOP, 0); sitter.act = side ? 'dice' : 'ponder'; for (const d of dice) d.visible = false;
      await animate(.62, t => { const k = min(1, t * 2.4); cup.position.lerpVectors(rest, base.clone().add(from), smooth(k)); if (k === 1) { cup.position.x += sin(t * 70) * .006; cup.position.y += abs(sin(t * 58)) * .01; if (random() < .22) struck('cup', .5); } });
      const flight = tumble({ from, to: goal, reach: upright ? [min(.09, board.d / 2 + .02), .028] : [.17, .03], size: .0155, shown, random }), n = max(...flight.map(f => f.places.length)), heard = flight.map(() => 0); dice.forEach(d => { d.visible = true; });
      await animate(n / STEPS / .8, t => { const at_ = t * n; cup.rotation.z = min(1, t * 6) * (1 - smooth(clamp(t * 2 - 1, 0, 1))) * 1.9; flight.forEach((f, i) => { const j = min(f.places.length - 1, Math.floor(at_)); dice[i].position.copy(f.places[j]).add(base); dice[i].quaternion.copy(f.turns[j]); while (heard[i] < f.strikes.length && f.strikes[heard[i]][0] * STEPS <= at_) struck('die', min(1, f.strikes[heard[i]++][1])); }); });
      flight.forEach((f, i) => { dice[i].position.copy(f.places.at(-1)).add(base); dice[i].quaternion.copy(f.turns.at(-1)); }); sitter.act = 'ponder'; const back = cup.position.clone(); animate(.4, t => { cup.position.lerpVectors(back, rest, smooth(t)); cup.rotation.z *= .8; if (t === 1) cup.rotation.z = 0; });
    },
    lookAt(which) { view = which; drift = 1; },
    /** What the opponent does: he ponders, reaches for a stone, or is pleased. */
    act(what) { sitter.act = what; },
    clear(top, bottom) { clear = [top, bottom]; frame(); },
    async enter() { if (reduced) { eye.copy(views.board.eye); aim.copy(views.board.aim); return; } eye.copy(views.rival.eye).add(V(.35, .12, .3)); aim.copy(views.rival.aim); view = 'rival'; drift = .35; await wait(1.5); view = 'board'; drift = 1; await wait(1); },
    update(dt) {
      time += dt; think += dt;
      for (const j of [...running]) { j.t += dt; const t = min(1, j.t / j.seconds); j.step(t); if (t === 1) { running.delete(j); j.done(); } } if (running.size) lay(); if (heads?.visible) follow();
      const goal = views[view], k = reduced ? 1 : 1 - Math.exp(-dt * 3.4 * drift); eye.lerp(goal.eye, k); aim.lerp(goal.aim, k); camera.position.copy(eye); if (!reduced && view === 'rival') camera.position.x += sin(time * .4) * .012; camera.lookAt(aim);
      figures.update(time, dt, null); const beat = .78 + .22 * sin(time * 4); marks.pick.material.opacity = .5 + .4 * beat * (reduced ? 0 : 1); marks.goal.material.opacity = .55 + .25 * beat; marks.take.material.opacity = .6 + .4 * beat;
    },
    draw() { stage.follow(0, 0); stage.draw(time); }, size: frame,
    /** Less of everything on a slow machine; the eye stays where it was. */
    ease() { stage.ease(); frame(); },
    close() { figures.dispose(); for (const x of own) x.dispose(); stage.close(); },
    stats: () => stage.renderer.info.render,
    /** Before the first picture. */
    start() {
      // Shadows of things a finger's breadth high: a narrow box of light, and hardly any allowance for error in it.
      stage.cover(quality ? 1.5 : 1.05); const { shadow } = stage.sun; Object.assign(shadow.camera, { near: 91, far: 99 }); shadow.camera.updateProjectionMatrix(); shadow.normalBias = .0002; shadow.bias = 0; shadow.radius = 1.6; stage.follow(0, 0); if (cup) cup.position.set(upright ? -.24 : .42, TOP, upright ? .3 : .06); camera.position.copy(eye);
    }
  };
}
