// The race as it is seen: a levelled field outside the walls, a bank of earth between wooden posts, plank benches on trestles.
// Livy knows the starting stalls of Rome from 329 BCE (8.20) and the wooden eggs that count the circuits from 174 (41.27); a colony's
// own course is a reconstruction from those and from the Ludi of its charter. The race itself is decided in race-model.js.
import * as THREE from 'three';
import { TRACK, LAP, project, onCourse } from '../race-model.js';
import { openStage, LIGHTS, at, country, townside, statue, soils, vec, plies, lay, Dust, noise } from './set.js';
import { meta, counter, altar, pillar, pedestal, benches, tribunal, awning, booth } from './furnishings.js';
import { workShape } from '../works.js';
import { CLOTHS, bodyFor, dressFor, vehicleFor } from '../local-life.js';
import { madeOf } from '../domus.js';
import { temple } from '../building-ways.js';
import { raiseTown } from './town-seen.js';
import { Poses, Rig, bodyMaterial, troop, part, placed, weld } from './sculpt.js';
import { horseRig, horseShape, gallop, bodyRig, person, choreography, CLIPS, HAIR_COLOURS } from './creatures.js';

const { half, bank, width } = TRACK, RIM = bank + width, TAU = Math.PI * 2;
/** White and red are the oldest colours (Tertullian, On the Shows 9); the other two drive in undyed and in ochre wool. */
export const COLOURS = Object.freeze([{ name: 'White', hue: '#ece6d8', css: '#efe8d6' }, { name: 'Red', hue: '#a3271c', css: '#c4442f' }, { name: 'Ochre', hue: '#c08a2c', css: '#d8a13d' }, { name: 'Umber', hue: '#4b3a30', css: '#8a6a55' }]);
const COATS = { rosea: [['#b9b4aa', '#d9d3c6', '#9a948a'], ['#a7a199', '#e6e0d2', '#77716a']], apulia: [['#7c4123', '#1a1210', '#1a1210'], ['#8d4d29', '#20140f', '#d8cfc0']], agrigentum: [['#241c19', '#120d0b', '#120d0b'], ['#30241f', '#15100d', '#cfc5b4']] };

const CAR = [[0, [0, .33, 0]], [0, [.66, .33, 0]], [0, [-.66, .33, 0]]];
/** The racing car: a light frame of ash and hide, open behind, on two low wheels, with a pole to the yoke. */
function carShape() {
  const wood = ['#8a6238'], hide = ['#ffffff', 1], iron = ['#5d5a55'], pieces = [];
  const add = (g, bone, dye, m) => pieces.push(part(g, bone, dye, m));
  add(new THREE.CylinderGeometry(.035, .035, 1.36, 8), 0, wood, placed(0, .33, 0, 0, 0, Math.PI / 2));
  add(new THREE.CylinderGeometry(.44, .44, .05, 18, 1, false, -Math.PI / 2, Math.PI), 0, wood, placed(0, .42, -.02));
  add(new THREE.CylinderGeometry(.44, .45, .58, 18, 1, true, -Math.PI / 2, Math.PI), 0, hide, placed(0, .72, -.02)); add(new THREE.CylinderGeometry(.425, .435, .58, 18, 1, true, -Math.PI / 2, Math.PI).scale(-1, 1, 1), 0, hide, placed(0, .72, -.02));
  add(new THREE.TorusGeometry(.44, .026, 6, 20, Math.PI), 0, wood, placed(0, 1.01, -.02, Math.PI / 2));
  for (const s of [1, -1]) add(new THREE.CylinderGeometry(.02, .026, .6, 6), 0, wood, placed(s * .44, .72, -.02));
  add(new THREE.CylinderGeometry(.045, .036, 2.5, 8), 0, wood, placed(0, .67, 1.62, Math.PI / 2 - .27)); add(new THREE.CylinderGeometry(.036, .036, 1.3, 8), 0, wood, placed(0, 1.33, 2.72, 0, 0, Math.PI / 2));
  for (const s of [1, -1]) {
    const bone = s > 0 ? 1 : 2, x = s * .66;
    add(new THREE.TorusGeometry(.32, .028, 7, 26), bone, iron, placed(x, .33, 0, 0, Math.PI / 2)); add(new THREE.TorusGeometry(.295, .024, 6, 26), bone, wood, placed(x, .33, 0, 0, Math.PI / 2));
    add(new THREE.CylinderGeometry(.06, .07, .16, 10), bone, wood, placed(x, .33, 0, 0, 0, Math.PI / 2));
    for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(.014, .02, .56, 5), bone, wood, placed(x, .33, 0, i / 6 * Math.PI));
  }
  return weld(...pieces);
}

/** Where the horses stand to the car: a yoked pair at the pole and a trace horse outside each. */
const SPANS = [[-1.18, 2.0], [-.4, 2.15], [.4, 2.15], [1.18, 2.0]];
const CROWD = ['sit', 'cheer', 'acclaim', 'clap', 'fist', 'stand'];

export function createRaceScene(canvas, race, { quality = 1, place = {}, eggs = true, own = 0, reduced = false } = {}) {
  const light = LIGHTS.games, stage = openStage(canvas, light, quality, place), { scene, camera, ways, look, manner } = stage, { soil, turf } = soils(look), cloths = CLOTHS[manner.culture], hues = cloths[0].concat(cloths[1]);
  // ── The field ──
  const marks = document.createElement('canvas'); marks.width = 2048; marks.height = 640;
  const pen = marks.getContext('2d'), ruts = new THREE.CanvasTexture(marks), SX = 2048 / (2 * (half + RIM + 2)), SZ = 640 / (2 * (RIM + 2));
  pen.fillStyle = '#808080'; pen.fillRect(0, 0, 2048, 640); ruts.anisotropy = 8;
  const field = new THREE.MeshStandardMaterial({ roughness: .97 });
  field.onBeforeCompile = shader => {
    shader.uniforms.ruts = { value: ruts }; shader.uniforms.forge = stage.forge;
    shader.vertexShader = 'varying vec3 onField;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nonField=position;');
    shader.fragmentShader = `${noise}${plies}varying vec3 onField;uniform sampler2D ruts;\n` + shader.fragmentShader.replace('#include <map_fragment>', `
      vec2 p=onField.xz;float far=smoothstep(10.,90.,length(vViewPosition));
      float d=length(vec2(max(abs(p.x)-${half.toFixed(1)},0.),p.y));
      float course=smoothstep(${(bank - .4).toFixed(1)},${bank.toFixed(1)},d)*(1.-smoothstep(${(RIM - .6).toFixed(1)},${(RIM + 1.2).toFixed(1)},d+vn(p*.7)*1.2));
      float broad=fbm(p*.11),fine=mix(fbm(p*3.1),.47,far),grit=mix(vn(p*41.),.5,smoothstep(3.,14.,length(vViewPosition)));
      vec3 turf=mix(vec3(.17,.2,.06),vec3(.34,.29,.11),smoothstep(.25,.7,broad+fine*.25-.05));turf*=.8+.4*mix(vn(p*vec2(23.,17.)),.5,far);turf*=${vec(turf)};
      vec3 sand=mix(vec3(.36,.235,.115),vec3(.54,.385,.21),broad*.9+fine*.5);sand*=.92+.16*grit;sand*=${vec(soil)};sand*=.9+.2*mix(vn(p*13.),.5,smoothstep(8.,30.,length(vViewPosition)));
      // Harrow lines follow the course; the inside is trodden darkest.
      float comb=mix(sin(d*21.+fbm(p*.4)*4.),0.,smoothstep(8.,40.,length(vViewPosition)));sand*=1.+.07*comb;sand*=mix(.8,1.,smoothstep(0.,4.,d-${bank.toFixed(1)}));
      float cut=texture2D(ruts,vec2(p.x/${(2 * (half + RIM + 2)).toFixed(2)}+.5,.5-p.y/${(2 * (RIM + 2)).toFixed(2)})).r-.5;sand*=1.+cut*1.5;
      Ply sod=${lay('grass', 'p')},grit1=${lay('earth', 'p*1.7')},grit2=${lay('gravel', 'p.yx*3.7')};float stony=smoothstep(.5,.72,fbm(p*.37+4.));vec3 tone=mix(sod.tone,mix(grit1.tone,grit2.tone,stony*.4),course);
      vec2 lean=mix(sod.slope,mix(grit1.slope,grit2.slope,stony*.25),course);diffuseColor.rgb=mix(turf,sand,course)*mix(vec3(1.),tone,.85);`)
      .replace('#include <normal_fragment_maps>', `vec3 bump=vec3(vn(p*7.)-.5,0.,vn(p*7.+31.)-.5)*(1.-far)*.22;bump+=vec3(vn(p*37.)-.5,0.,vn(p*37.+11.)-.5)*(1.-smoothstep(2.,12.,length(vViewPosition)))*.42;
      bump-=vec3(lean.x,0.,lean.y)*.8;normal=normalize(normal+(viewMatrix*vec4(bump,0.)).xyz);`);
  };
  const ground = new THREE.Mesh(new THREE.CircleGeometry(182, 72).rotateX(-Math.PI / 2), field);
  ground.receiveShadow = true; scene.add(ground); country(stage, place, light, quality);

  // ── The bank, the posts and what stands on it ──
  const outline = new THREE.Shape(), r = bank - .75, b = half + .6;
  outline.moveTo(-b, -r); outline.lineTo(b, -r); outline.absarc(b, 0, r, -Math.PI / 2, Math.PI / 2, false); outline.lineTo(-b, r); outline.absarc(-b, 0, r, Math.PI / 2, 3 * Math.PI / 2, false);
  const earth = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, { depth: .55, bevelEnabled: true, bevelSize: .7, bevelThickness: .55, bevelSegments: 5, curveSegments: 20 }).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#6d6a35', roughness: 1 }));
  earth.material.onBeforeCompile = s => { s.uniforms.forge = stage.forge; s.vertexShader = 'varying vec3 e,en;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ne=position;en=normal;'); s.fragmentShader = noise + plies + 'varying vec3 e,en;\n' + s.fragmentShader.replace('#include <map_fragment>', `float top=smoothstep(.55,.85,en.y+(fbm(e.xz*.9)-.45)*.5);vec2 f=abs(en.z)>abs(en.x)?e.xy:e.zy;Ply bare=${lay('earth', 'mix(f,e.xz,step(.7,en.y))')},sod=${lay('grass', 'e.xz')};
    vec3 grass=mix(vec3(.12,.16,.045),vec3(.3,.27,.09),fbm(e.xz*.8))*(.75+.5*vn(e.xz*13.))*${vec(turf)}*sod.tone,soil=vec3(.36,.25,.13)*(.8+.4*fbm(vec2(e.x*3.,e.y*9.)))*${vec(soil)}*bare.tone;diffuseColor.rgb=mix(soil,grass,top);vec2 lean=mix(bare.slope,sod.slope,top);`).replace('#include <normal_fragment_maps>', 'normal=normalize(normal-(viewMatrix*vec4(lean.x,0.,lean.y,0.)).xyz*.7);'); };
  earth.castShadow = earth.receiveShadow = true; scene.add(earth);
  // The posts at the ends; between them what the towns of the time put on such a bank: an altar, a small temple, gods and victories on columns.
  const kinds = { meta: [meta, [1, -1].map(e => [e * (half + .9), .2, 0, e > 0 ? 0 : Math.PI])], altar: [altar, [[-18, 1.05, 0, 0]]], tall: [pillar(4.2), [[-54, 1.05, 0, 0], [46, 1.05, 0, 0]]], low: [pedestal, [[-29, 1.05, 0, 0], [15.5, 1.05, 0, 0], [57, 1.05, 0, 0]]] };
  for (const [drawn, spots] of Object.values(kinds)) stage.raise(madeOf(drawn), spots.map(([x, y, z, turn]) => [at(x, y, z, turn)]));
  scene.add(statue([['chiton', 'acclaim', -54, 5.6, 1.15], ['palla', 'cheer', 46, 5.6, 1.1], ['toga', 'sermo', -29, 2.6, 1.15], ['tunica', 'acclaim', 15.5, 2.6, 1.15], ['himation', 'contentio', 57, 2.6, 1.1]], quality));
  { const { name, style } = temple(ways, manner.culture, 3); stage.raise(workShape(name, style), [[at(6, 1.05, 0, 0, .34)]]); }
  // Two columns with a beam: the count of the circuits hangs there, eggs of wood or, before 174, painted boards.
  const counters = [];
  for (const x of [26, -40]) {
    stage.make(counter, x, .35, 0);
    const tokens = Array.from({ length: race.laps }, (_, i) => {
      const m = new THREE.Mesh(eggs ? new THREE.SphereGeometry(.21, 14, 11).scale(1, 1.4, 1).translate(0, .3, 0) : new THREE.CylinderGeometry(.24, .24, .06, 16).rotateX(Math.PI / 2).translate(0, -.42, 0), new THREE.MeshStandardMaterial({ color: eggs ? '#efe6cf' : '#a3271c', roughness: .55 }));
      m.position.set(x + (i - (race.laps - 1) / 2) * .62, eggs ? 5.12 : 4.95, 0); m.castShadow = true; scene.add(m);
      return m;
    });
    counters.push(tokens);
  }
  // ── Benches, tribunal, rope ──
  const seats = [], tiers = quality ? 6 : 5, rows = new Map(), wild = seeded(race.seed + 3);
  const stand = (cx, side, length) => {
    const z = side * (RIM + 2.6); if (!rows.has(length)) rows.set(length, []); rows.get(length).push([at(cx, 0, z, side > 0 ? Math.PI : 0)]);
    for (let t = 0; t < tiers; t++) for (let x = cx - length / 2 + .45; x < cx + length / 2; x += .66) seats.push([x + (hash(x, t) - .5) * .22, .77 + t * .48, z + side * t * .82, side > 0 ? Math.PI : 0, t]);
  };
  for (const cx of [-50, 0, 50]) stand(cx, 1, 40);
  for (const cx of [-46, 46]) stand(cx, -1, 46);
  for (const [length, places] of rows) stage.raise(madeOf(benches(length, tiers, cloths.flat())), places);
  const tz = -(RIM + 5.4);
  stage.make(tribunal(hues), 0, 0, tz); stage.make(awning(13.4, 6.8, 5.3, hues), 0, 0, tz);
  // Behind the crowd: pedlars, awnings, and the carts people came in.
  for (let i = 0; i < 9; i++) { const a = (i < 5 ? -1 : 1) * (.35 + (i % 5) * .5), e = i < 5 ? 1 : -1, R = RIM + 12 + wild() * 5; stage.make(booth(cloths[i % cloths.length], i % 3), e * (half + Math.cos(a) * R), 0, Math.sin(a) * R, Math.atan2(-e * Math.cos(a), -Math.sin(a)) + (wild() - .5) * .5, {}, { far: i > 6 }); }
  for (let i = 0; i < 8; i++) { const { name, style } = vehicleFor(manner, { kind: 'cart', seed: race.seed % 997 + i * 13, loaded: i % 2 }), e = i % 2 ? 1 : -1; stage.raise(workShape(name, style), [[at(e * (half + RIM + 2 + wild() * 14), 0, (wild() - .5) * 70, wild() * 6.28)]], { far: i > 4 }); }
  const stakes = [], rope = [];
  for (let s = 0; s < LAP + 60; s += 3) {
    // The rope runs just outside the course.
    const u = s / (LAP + 60) * LAP, q = onCourse(u, width + .35);
    stakes.push([at(q.x, 0, q.z, q.x)]); rope.push(new THREE.Vector3(q.x, .92, q.z), new THREE.Vector3().lerpVectors(new THREE.Vector3(q.x, .92, q.z), (() => { const n = onCourse(u + 3 * LAP / (LAP + 60), width + .35); return new THREE.Vector3(n.x, .92, n.z); })(), .5).setY(.8));
  }
  stage.raise(madeOf(b => { b.post(0, 0, 0, .05, 1); if (b.fine) b.turned(0, .84, 0, [[.05, 0], [.075, .03], [.05, .07]], 'thatch', 'straw', 8); }), stakes);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rope, true, 'centripetal'), 700, .022, 4, true), new THREE.MeshStandardMaterial({ color: '#b9a37c', roughness: 1 })));

  // ── Town and trees ──
  const random = seeded(race.seed + 11), blocks = [], turn = -.06, inTown = (x, z) => [30 + x * Math.cos(turn) + z * Math.sin(turn), -96 - x * Math.sin(turn) + z * Math.cos(turn)];
  // The player's own town where there is one; for a race that belongs to no campaign, a town of the place.
  if (place.town) raiseTown(stage, place.town, manner.culture); else {
  for (let z = -11; z > -58; z -= 11.5) for (let x = -84; x < 84; x += 11 + random() * 3) if (Math.abs(x - 16) > 12 || z > -18 || z < -46) { const [px, pz] = inTown(x, z); blocks.push([px, pz, turn + Math.floor(random() * 4) * Math.PI / 2, random() < .2 ? 3 : random() < .4 ? 1 : 2]); }
  stage.houses(blocks); townside(stage, 30, -96, turn, 200);
  { const { name, style } = temple(ways, manner.culture, 8), [x, z] = inTown(16, -30); stage.raise(workShape(name, style), [[at(x, 1.5, z, turn, 1.45)]]); }
  }
  const spots = [], plant = (kind, x, z, high) => spots.push([kind, x, -.1, z, high * (.8 + random() * .45)]), warm = look.trees.olive > .05 || look.trees.cypress > .1, avenue = warm ? 'cypress' : look.trees.pine > .3 ? 'pine' : 'poplar';
  for (let i = 0; i < 34; i++) { const a = random() * TAU, R = 122 + random() * 48, x = Math.cos(a) * R, z = Math.sin(a) * R * .8; if (z > -62 || !place.town && Math.abs(x - 30) > 108) plant(null, x, z, 10); }
  for (let i = 0; i < 9; i++) plant(avenue, -58 + i * 15 + random() * 4, 47 + random() * 5, 10);
  for (const [x, z] of [[-70, -52], [-32, -54], [84, -46], [104, 30], [-112, 22], [66, 56], [-20, 58]]) plant(null, x, z, 11);
  for (let i = 0; i < 70; i++) { const x = -150 + (i % 14) * 9 + random() * 3, z = 66 + Math.floor(i / 14) * 10 + random() * 3; plant(warm ? 'olive' : 'vine', x + 30, z, warm ? 5.4 : 2.4); }
  for (let i = 0; i < 40; i++) { const a = random() * TAU, R = 62 + random() * 60; plant('bush', Math.cos(a) * (R + 40), Math.sin(a) * R, 1.6); }
  stage.plant(spots, [4, 9, 15][quality]);

  // ── People ──
  const moves = choreography(CROWD), poses = new Poses(bodyRig(), moves.rows); moves.fill(poses);
  const wear = bodyMaterial(poses), shapes = {}, shapeOf = kind => shapes[kind] ??= person(kind, [.115, .09, .066][quality]), share = [.42, .62, .8][quality], fans = [];
  // Seats and rope are drawn by sector, so that what is behind the eye costs nothing.
  const audience = new Map(), folk = (role, x) => { const seed = Math.round(x * 97) + audience.size * 7 + Math.floor(random() * 4096); return [bodyFor(manner, role, seed), seed]; }, join = (kind, seed, x, y, z, turn, seated) => { const key = kind + (z > 0 ? 's' : 'n') + Math.round(x / 50); if (!audience.has(key)) audience.set(key, { kind, list: [] }); audience.get(key).list.push([x, y, z, turn, seated, seed]); };
  for (const [x, y, z, turn, tier] of seats) if (random() < share) join(...folk(tier === 0 && z < 0 ? 'citizen' : random() < .3 ? 'woman' : 'man', x), x, y - .52, z, turn + (random() - .5) * .3, true);
  // The rest stand along the rope at the bends.
  for (let i = 0; i < [120, 320, 480][quality]; i++) { const right = i % 2, a = (random() * .92 + .04) * Math.PI, R = RIM + 1.4 + random() ** 2 * 7; join(...folk(random() < .25 ? 'woman' : 'man', i), (right ? 1 : -1) * (half + Math.sin(a) * R), 0, Math.cos(a) * R, 0, false); }
  const matrix = new THREE.Matrix4(), toCourse = (x, z) => { const q = project(x, z); return Math.atan2(q.tz, -q.tx); };
  for (const { kind, list } of audience.values()) {
    const mesh = troop(shapeOf(kind), wear, list.length, { shadow: quality > 0 });
    list.forEach(([x, y, z, turn, seated, seed], i) => {
      mesh.setMatrixAt(i, at(x, y, z, seated ? turn : toCourse(x, z), .95 + random() * .1));
      mesh.userData.dress(i, ...dressFor(manner, kind, seed));
      fans.push({ mesh, i, x, z, at: random(), pace: .5 + random() * .5, seated, noble: kind === 'toga' || kind === 'himation', heart: random(), clip: seated ? 'sit' : 'stand' });
    });
    mesh.computeBoundingSphere(); mesh.frustumCulled = true; scene.add(mesh);
  }
  for (const shape of Object.values(shapes)) shape.dispose();
  // The bench of the magistrates.
  const bench = [[0, tz + 1.2, 'toga'], [-2, tz + 1, 'toga'], [2.1, tz + 1, 'toga'], [-4, tz + .8, 'palla'], [4, tz + .9, 'toga'], [-5.2, tz + 2, 'tunica'], [5.2, tz + 2, 'tunica']];
  for (const kind of ['toga', 'palla', 'tunica']) {
    const list = bench.filter(b => b[2] === kind), mesh = troop(person(kind, .034), wear, list.length);
    list.forEach(([x, z], i) => { mesh.setMatrixAt(i, at(x, 1.82, z)); mesh.userData.dress(i, '#e9e0cd', kind === 'toga' ? '#efe7d4' : '#a65348', pick(HAIR_COLOURS, random)); fans.push({ mesh, i, x, z, at: random(), pace: .6, seated: false, noble: true, heart: .5, clip: 'stand' }); });
    scene.add(mesh);
  }

  // ── The teams ──
  const strides = new Poses(horseRig(), 16), hides = bodyMaterial(strides, { roughness: .6, cloth: false }), horses = troop(horseShape(quality ? .036 : .052), hides, 16);
  const carPoses = new Poses(new Rig(CAR), 4), carSkin = bodyMaterial(carPoses, { roughness: .7, cloth: false }), carts = troop(carShape(), carSkin, 4);
  const hands = new Poses(bodyRig(), 4), manSkin = bodyMaterial(hands), men = troop(person('auriga', quality ? .026 : .036), manSkin, 4);
  // The model's own livery comes first: the player wears the colour he chose.
  const colours = COLOURS.map((_, i) => (i + own) % 4), livery = i => COLOURS[race.player < 0 ? i : i === race.player ? own : colours[(i - race.player + 4) % 4]];
  race.cars.forEach((c, i) => {
    carts.userData.rows.setX(i, i); men.userData.rows.setX(i, i); carts.userData.dress(i, livery(i).hue); men.userData.dress(i, livery(i).hue);
    for (let h = 0; h < 4; h++) { horses.userData.rows.setX(i * 4 + h, i * 4 + h); horses.userData.dress(i * 4 + h, ...COATS[c.breed][(h + i) % 2]); }
  });
  scene.add(horses, carts, men);
  const reins = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(4 * 4 * 2 * 6), 3).setUsage(THREE.DynamicDrawUsage)), new THREE.LineBasicMaterial({ color: '#2b1a10' }));
  reins.frustumCulled = false; scene.add(reins);
  const dust = new Dust([90, 170, 300][quality], '#c9a878'); scene.add(dust.mesh);

  const state = race.cars.map(() => ({ spin: 0, stride: Math.random(), roll: 0, wreck: 0, x: 0, z: 0 }));
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), wantEye = new THREE.Vector3(), wantLook = new THREE.Vector3();
  let time = 0, roar = 0, view = 'behind', first = true, marked = 0, shake = 0;
  function pose(dt) {
    race.cars.forEach((c, i) => {
      const s = state[i], fx = Math.cos(c.heading), fz = Math.sin(c.heading), turn = Math.atan2(fx, fz), pace = Math.min(1, c.v / 10.5);
      s.stride = (s.stride + dt * (.7 + c.v * .135)) % 1; s.spin += c.v * dt / .33;
      s.wreck += ((c.wreck ? 1 : 0) - s.wreck) * Math.min(1, dt * 6);
      const jolt = Math.sin(time * 23 + i * 9) * .014 * pace + (c.scrape > 0 ? Math.sin(time * 60) * .07 : 0);
      s.roll += ((c.steer * -c.v * .011 + c.slip * .045) - s.roll) * Math.min(1, dt * 7);
      carPoses.set(i, { move: [0, Math.abs(jolt) + s.wreck * .24, 0], 0: [jolt + s.wreck * .22, s.wreck * .8, s.roll + jolt + s.wreck * 1.35], 1: [s.spin, 0, 0], 2: [s.spin * 1.01, 0, 0] });
      // The car swings out behind the horses when it slides.
      const swing = Math.atan2(c.slip, Math.max(4, c.v)) * .7;
      carts.setMatrixAt(i, matrix.compose(new THREE.Vector3(c.x, 0, c.z), new THREE.Quaternion().setFromAxisAngle(UP, turn - swing), ONE));
      const hidden = view === 'driver' && i === race.player && !c.wreck && c.finish === null && race.count <= 0;
      const clip = c.wreck ? 'cheer' : c.rein ? 'haul' : c.urge || c.surge ? 'whip' : 'drive', man = CLIPS[clip](s.stride);
      if (c.wreck) { men.setMatrixAt(i, at(c.x - fx * Math.min(3, c.wreck * 2.4) - fz * 1.2, Math.max(0, .5 - c.wreck), c.z - fz * Math.min(3, c.wreck * 2.4) + fx * 1.2, turn)); hands.set(i, c.wreck < 1.8 ? { move: [0, -.72, 0], 0: [-1.45, c.wreck * 2.2, 0], 3: [-2.4, 0, 0], 5: [-1.9, 0, 0], 7: [-.6, 0, 0], 8: [.9, 0, 0] } : CLIPS.stand(s.stride)); }
      else { man[0] = [man[0][0] + jolt, 0, -s.roll * 1.3]; hands.set(i, man); men.setMatrixAt(i, matrix.compose(new THREE.Vector3(c.x - fx * .1, .44 + Math.abs(jolt), c.z - fz * .1), new THREE.Quaternion().setFromAxisAngle(UP, turn - swing * .8), hidden ? NONE : ONE)); }
      const line = reins.geometry.attributes.position;
      SPANS.forEach(([side, front], h) => {
        const k = i * 4 + h, p = (s.stride + [.08, 0, .03, .12][h]) % 1, x = c.x + fx * front - fz * -side, z = c.z + fz * front + fx * -side;
        strides.set(k, gallop(p, Math.min(1.05, c.v / 10), 0, -c.steer * .16 - (h === 0 ? .1 : h === 3 ? -.1 : 0)));
        horses.setMatrixAt(k, at(x, 0, z, turn, 1));
        for (const e of [1, -1]) {
          const o = (k * 2 + (e > 0 ? 0 : 1)) * 2, hx = c.x - fx * -.32, hz = c.z - fz * -.32, bx = x + fx * 1.2 + fz * .06 * e, bz = z + fz * 1.2 - fx * .06 * e;
          line.setXYZ(o, hx + fz * .12 * (side < 0 ? 1 : -1), c.wreck ? .3 : 1.38, hz - fx * .12 * (side < 0 ? 1 : -1)); line.setXYZ(o + 1, bx, 1.42 + .06 * Math.sin(p * TAU), bz);
        }
      });
      line.needsUpdate = true;
      if (c.v > 3 && dt) {
        const rate = (.4 + Math.abs(c.slip) * .7 + (c.rein ? .5 : 0)) * c.v * dt * [1.2, 2.4, 4][quality];
        for (let n = rate + Math.random(); n >= 1; n--) { const s2 = Math.random() < .5 ? .7 : -.7, back = Math.random() * 2.4 - .6; dust.puff(c.x + fx * back - fz * s2, .12, c.z + fz * back + fx * s2, fx * c.v * .12 - fz * c.slip * .3 + Math.random() - .5, .55 + Math.random() * .7, fz * c.v * .12 + fx * c.slip * .3 + Math.random() - .5, .45 + Math.random() * .5); }
      }
      if (c.v > .5 && (s.x || s.z)) {
        pen.strokeStyle = c.slip > 1.5 || c.slip < -1.5 ? 'rgba(60,60,60,.35)' : 'rgba(84,84,84,.16)'; pen.lineWidth = 1.6;
        for (const e of [.66, -.66]) { pen.beginPath(); pen.moveTo((s.x - fz * e) * SX + 1024, (s.z + fx * e) * SZ + 320); pen.lineTo((c.x - fz * e) * SX + 1024, (c.z + fx * e) * SZ + 320); pen.stroke(); }
      }
      s.x = c.x; s.z = c.z;
    });
    for (const m of [carts, men, horses]) m.instanceMatrix.needsUpdate = true;
    if (time - marked > .35) { marked = time; ruts.needsUpdate = true; }
  }
  function people(dt) {
    roar = Math.max(0, roar - dt * .22);
    const lead = race.cars[race.order[0]], mine = race.cars[Math.max(0, race.player)];
    for (const f of fans) {
      const close = c => Math.max(0, 1 - Math.hypot(c.x - f.x, c.z - f.z) / 34), heat = roar + Math.max(close(lead), close(mine)) * .75 * (race.count > 0 ? 0 : 1);
      f.at += dt * f.pace;
      if (f.at >= 1) { f.at %= 1; f.clip = heat > .35 + f.heart * .5 ? (f.noble ? 'acclaim' : f.heart < .3 ? 'clap' : f.heart < .42 ? 'fist' : f.heart < .7 ? 'acclaim' : 'cheer') : f.seated ? 'sit' : 'stand'; }
      f.mesh.userData.rows.setX(f.i, moves.row(f.clip, reduced ? .1 : f.at));
      f.mesh.userData.rows.needsUpdate = true;
    }
  }
  function film(dt) {
    const c = race.cars[Math.max(0, race.player)] ?? race.cars[0], fx = Math.cos(c.heading), fz = Math.sin(c.heading), narrow = Math.max(1, 1.15 / camera.aspect);
    if (race.count > 0) {
      // Down the line of the teams before the rope drops.
      const t = 1 - race.count / 3, k = t * t * (3 - 2 * t), cz = bank + 11;
      wantEye.set(-half + 17 - 22 * k, 1.5 + 2.1 * k, cz + (15 - 15 * k) * .5 + (c.z - cz) * k); wantLook.set(-half + 2 + k * 14, 1.2, cz + (c.z - cz) * k);
    } else if (race.player < 0 || view === 'tribunal') {
      const l = race.cars[race.order[0]]; wantEye.set(l.x * .55, 5.2, -(RIM + 3)); wantLook.set(l.x, 1, l.z);
      if (l.z < 0) wantEye.set(l.x * .7 - 8, 4, RIM + 1.5);
    } else if (view === 'driver') { wantEye.set(c.x + fx * .12, 2.02, c.z + fz * .12); wantLook.set(c.x + fx * 9 + fz * c.steer * 2.5, 1.1, c.z + fz * 9 - fx * c.steer * 2.5); }
    else {
      const away = 6.2 * Math.min(1.3, narrow), high = 3.1 * Math.min(1.22, narrow);
      wantEye.set(c.x - fx * away - fz * c.steer * .9, high, c.z - fz * away + fx * c.steer * .9); wantLook.set(c.x + fx * 6.5 + fz * c.steer * 2.6, 1.15, c.z + fz * 6.5 - fx * c.steer * 2.6);
      if (c.finish !== null || c.wreck) { const a = time * .35; wantEye.set(c.x + Math.cos(a) * 7.5, 2.4, c.z + Math.sin(a) * 7.5); wantLook.set(c.x + fx, 1.1, c.z + fz); }
    }
    const k = first ? 1 : 1 - Math.exp(-dt * (view === 'driver' ? 16 : 7)); first = false;
    eye.lerp(wantEye, k); aim.lerp(wantLook, k); camera.position.copy(eye);
    shake = Math.max(shake * (1 - dt * 5), c.scrape > 0 ? .5 : 0);
    if (!reduced && race.count <= 0) camera.position.y += (Math.sin(time * 19) * .012 * Math.min(1, c.v / 12) + Math.sin(time * 47) * .09 * shake);
    camera.lookAt(aim); stage.follow(aim.x, aim.z);
  }
  const fit = () => stage.lift(innerWidth < 700 ? .09 : 0);
  fit();
  return {
    camera, livery,
    update(dt) {
      time += dt; pose(dt); people(dt); dust.update(dt); film(dt);
      const lap = race.cars[race.order[0]].lap;
      for (const tokens of counters) tokens.forEach((m, i) => { if (i >= lap) return; if (m.position.y > 3) m.position.y -= dt * 2.2; m.visible = m.position.y > 3; });
    },
    cheer(n) { roar = Math.min(1.2, roar + n); }, get roar() { return roar; },
    turnView() { view = view === 'behind' ? 'driver' : 'behind'; first = true; return view; },
    draw() { stage.draw(reduced ? 0 : time); }, size: fit, ease: stage.ease, close: stage.close,
    root: scene, stats: () => ({ ...stage.renderer.info.render, memory: { ...stage.renderer.info.memory } })
  };
}
const UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1), NONE = new THREE.Vector3(1e-4, 1e-4, 1e-4);
const hash = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
const seeded = seed => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const pick = (list, random) => list[Math.floor(random() * list.length)];
