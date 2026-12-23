// The race as it is seen: a levelled field outside the walls, a bank of earth between wooden posts, plank benches on trestles.
// Livy knows the starting stalls of Rome from 329 BCE (8.20) and the wooden eggs that count the circuits from 174 (41.27); a colony's
// own course is a reconstruction from those and from the Ludi of its charter. The race itself is decided in race-model.js.
import * as THREE from 'three';
import { TRACK, LAP, project, onCourse } from '../race-model.js';
import { openStage, LIGHTS, surfaces, box, many, built, gable, at, trees, country, houses, temple, wall, Dust, noise } from './set.js';
import { Poses, Rig, bodyMaterial, troop, part, placed, weld } from './sculpt.js';
import { horseRig, horseShape, gallop, bodyRig, person, choreography, CLIPS, TUNIC_COLOURS, CLOAK_COLOURS, HAIR_COLOURS, TOGA_COLOURS } from './creatures.js';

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
  const light = LIGHTS.games, stage = openStage(canvas, light, quality), { scene, camera } = stage, stuff = surfaces();
  // ── The field ──
  const marks = document.createElement('canvas'); marks.width = 2048; marks.height = 640;
  const pen = marks.getContext('2d'), ruts = new THREE.CanvasTexture(marks), SX = 2048 / (2 * (half + RIM + 2)), SZ = 640 / (2 * (RIM + 2));
  pen.fillStyle = '#808080'; pen.fillRect(0, 0, 2048, 640); ruts.anisotropy = 8;
  const field = new THREE.MeshStandardMaterial({ roughness: .97 });
  field.onBeforeCompile = shader => {
    shader.uniforms.ruts = { value: ruts };
    shader.vertexShader = 'varying vec3 onField;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nonField=position;');
    shader.fragmentShader = `${noise}varying vec3 onField;uniform sampler2D ruts;\n` + shader.fragmentShader.replace('#include <map_fragment>', `
      vec2 p=onField.xz;float far=smoothstep(10.,90.,length(vViewPosition));
      float d=length(vec2(max(abs(p.x)-${half.toFixed(1)},0.),p.y));
      float course=smoothstep(${(bank - .4).toFixed(1)},${bank.toFixed(1)},d)*(1.-smoothstep(${(RIM - .6).toFixed(1)},${(RIM + 1.2).toFixed(1)},d+vn(p*.7)*1.2));
      float broad=fbm(p*.11),fine=mix(fbm(p*3.1),.47,far),grit=mix(vn(p*41.),.5,smoothstep(3.,14.,length(vViewPosition)));
      vec3 turf=mix(vec3(.17,.2,.06),vec3(.34,.29,.11),smoothstep(.25,.7,broad+fine*.25-.05));turf*=.65+.75*mix(vn(p*vec2(23.,17.)),.5,far);
      vec3 sand=mix(vec3(.36,.235,.115),vec3(.54,.385,.21),broad*.9+fine*.5);sand*=.82+.36*grit;sand*=.9+.2*mix(vn(p*13.),.5,smoothstep(8.,30.,length(vViewPosition)));
      // Harrow lines follow the course; the inside is trodden darkest.
      float comb=mix(sin(d*21.+fbm(p*.4)*4.),0.,smoothstep(8.,40.,length(vViewPosition)));sand*=1.+.07*comb;sand*=mix(.8,1.,smoothstep(0.,4.,d-${bank.toFixed(1)}));
      float cut=texture2D(ruts,vec2(p.x/${(2 * (half + RIM + 2)).toFixed(2)}+.5,.5-p.y/${(2 * (RIM + 2)).toFixed(2)})).r-.5;sand*=1.+cut*1.5;
      diffuseColor.rgb=mix(turf,sand,course);`)
      .replace('#include <normal_fragment_maps>', `vec3 bump=vec3(vn(p*7.)-.5,0.,vn(p*7.+31.)-.5)*(1.-far)*.22;bump+=vec3(vn(p*37.)-.5,0.,vn(p*37.+11.)-.5)*(1.-smoothstep(2.,12.,length(vViewPosition)))*.42;
      normal=normalize(normal+(viewMatrix*vec4(bump,0.)).xyz);`);
  };
  const ground = new THREE.Mesh(new THREE.CircleGeometry(182, 72).rotateX(-Math.PI / 2), field);
  ground.receiveShadow = true; scene.add(ground, country(place, light));

  // ── The bank, the posts and what stands on it ──
  const outline = new THREE.Shape(), r = bank - .75, b = half + .6;
  outline.moveTo(-b, -r); outline.lineTo(b, -r); outline.absarc(b, 0, r, -Math.PI / 2, Math.PI / 2, false); outline.lineTo(-b, r); outline.absarc(-b, 0, r, Math.PI / 2, 3 * Math.PI / 2, false);
  const earth = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, { depth: .55, bevelEnabled: true, bevelSize: .7, bevelThickness: .55, bevelSegments: 5, curveSegments: 20 }).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#6d6a35', roughness: 1 }));
  earth.material.onBeforeCompile = s => { s.vertexShader = 'varying vec3 e;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ne=position;'); s.fragmentShader = noise + 'varying vec3 e;\n' + s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb=mix(vec3(.36,.25,.13)*(.7+.6*fbm(vec2(e.x*3.,e.y*9.))),mix(vec3(.12,.16,.045),vec3(.3,.27,.09),fbm(e.xz*.8))*(.6+.8*vn(e.xz*13.)),smoothstep(.62,1.02,e.y+fbm(e.xz*2.)*.35));'); };
  earth.castShadow = earth.receiveShadow = true; scene.add(earth);
  const cone = new THREE.LatheGeometry([[0, 0], [.62, 0], [.6, .25], [.54, .3], [.5, 1.4], [.4, 2.8], [.26, 4.1], [.13, 4.7], [.2, 4.8], [.2, 4.95], [.0, 5.25]].map(([x, y]) => new THREE.Vector2(x, y)), 18);
  const posts = [], plinths = [];
  for (const s of [1, -1]) {
    plinths.push([new THREE.CylinderGeometry(2.6, 2.75, 1.5, 28), at(s * (half + .9), .95, 0), '#ffffff']);
    for (const [dx, dz] of [[1.15, 0], [-.35, 1.2], [-.35, -1.2]]) posts.push([at(s * (half + .9 + dx), 1.7, dz)]);
  }
  scene.add(built(stuff.stone, [...plinths, [box(1.5, 1.15, 1.1, 0, 1.6, 0), at(-18, 0, 0)], [box(1.9, .2, 1.5, 0, 2.2, 0), at(-18, 0, 0)], [box(1.9, .24, 1.5, 0, 1.1, 0), at(-18, 0, 0)]]), many(cone, new THREE.MeshStandardMaterial({ color: '#b8893f', roughness: .6, metalness: .05, onBeforeCompile: s => {
    s.vertexShader = 'varying float up;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nup=position.y;');
    s.fragmentShader = 'varying float up;\n' + s.fragmentShader.replace('#include <map_fragment>', 'float ring=smoothstep(.06,.03,abs(fract(up*.72)-.5));diffuseColor.rgb=up>4.7?vec3(.75,.46,.13):mix(vec3(.4,.225,.1)*(.8+.3*sin(up*90.)*.3),vec3(.68,.44,.15),ring);');
  } }), posts));
  // Two columns with a beam: the count of the circuits hangs there, eggs of wood or, before 174, painted boards.
  const counters = [];
  for (const x of [26, -40]) {
    scene.add(built(stuff.timber, [[new THREE.CylinderGeometry(.16, .2, 3.6, 10).translate(0, 2.8, 0), at(x - 2.1, 0, 0)], [new THREE.CylinderGeometry(.16, .2, 3.6, 10).translate(0, 2.8, 0), at(x + 2.1, 0, 0)], [box(5, .2, .5, 0, 4.7, 0), at(x, 0, 0)]]));
    const tokens = Array.from({ length: race.laps }, (_, i) => {
      const m = new THREE.Mesh(eggs ? new THREE.SphereGeometry(.21, 14, 11).scale(1, 1.4, 1).translate(0, .3, 0) : new THREE.CylinderGeometry(.24, .24, .06, 16).rotateX(Math.PI / 2).translate(0, -.42, 0), new THREE.MeshStandardMaterial({ color: eggs ? '#efe6cf' : '#a3271c', roughness: .55 }));
      m.position.set(x + (i - (race.laps - 1) / 2) * .62, 4.8, 0); m.castShadow = true; scene.add(m);
      return m;
    });
    counters.push(tokens);
  }
  // A little shrine and a goddess on a column, as on every picture of a circus.
  scene.add(built(stuff.plaster, [[box(2, 2.2, 1.7, 0, 2.1, 0), at(6, 0, 0), '#ead9b8']]), built(stuff.tile, [[gable(2.1, .55, 1.8, .2), at(6, 3.2, 0), '#ffffff']]), built(stuff.stone, [[new THREE.CylinderGeometry(.24, .3, 4.4, 14).translate(0, 3.2, 0), at(-54, 0, 0)], [box(.8, .25, .8, 0, 5.5, 0), at(-54, 0, 0)]]));

  // ── Benches, tribunal, rope ──
  const planks = [], frames = [], seats = [], tiers = quality ? 6 : 5;
  const stand = (cx, side, length) => {
    const z = side * (RIM + 2.6);
    for (let t = 0; t < tiers; t++) {
      const y = .75 + t * .48, back = z + side * t * .82;
      planks.push([box(length, .07, .5, cx, y, back), null, t % 2 ? '#e8d8c2' : '#ffffff'], [box(length, .06, .32, cx, y - .3, back - side * .42), null, '#cdbba4']);
      for (let x = cx - length / 2 + .45; x < cx + length / 2; x += .66) seats.push([x + (hash(x, t) - .5) * .22, y + .02, back, side > 0 ? Math.PI : 0, t]);
    }
    for (let x = cx - length / 2; x <= cx + length / 2 + .01; x += length / 6) { const h = .75 + tiers * .48; frames.push([box(.12, h, .12, x, h / 2, z + side * tiers * .82)], [box(.12, .12, tiers * .95).rotateX(-side * .53), at(x, h / 2 - .1, z + side * tiers * .4)], [box(.12, h * .5, .12, x, h * .25, z + side * tiers * .42)]); }
    planks.push([box(length, .9, .06, cx, .45, z - side * .75), null, '#b7a48c']);
  };
  for (const cx of [-50, 0, 50]) stand(cx, 1, 40);
  for (const cx of [-46, 46]) stand(cx, -1, 46);
  const tz = -(RIM + 5.4);
  planks.push([box(13, .14, 6, 0, 1.75, tz)], [box(13, 1.7, .08, 0, .85, tz + 3), null, '#d9c7ab']);
  for (const x of [-6.2, 6.2]) for (const z of [-2.8, 2.8]) frames.push([box(.18, 5.2, .18, x, 2.6, tz + z)]);
  scene.add(built(stuff.timber, planks), built(stuff.dark, frames));
  const awning = new THREE.PlaneGeometry(13.4, 6.8, 26, 8).rotateX(-Math.PI / 2), p = awning.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, 5.3 - .42 * Math.cos(p.getX(i) / 13.4 * Math.PI) * Math.cos(p.getZ(i) / 6.8 * Math.PI) - .06 * Math.sin(p.getX(i) * 3));
  awning.translate(0, 0, tz); awning.computeVertexNormals();
  const cloth = new THREE.Mesh(awning, new THREE.MeshStandardMaterial({ color: '#b04a30', roughness: .9, side: THREE.DoubleSide, onBeforeCompile: s => { s.vertexShader = 'varying float ax;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nax=position.x;'); s.fragmentShader = 'varying float ax;\n' + s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb=mix(vec3(.55,.12,.07),vec3(.8,.7,.5),step(.5,fract(ax*.45)));'); } }));
  cloth.castShadow = true; scene.add(cloth);
  const stakes = [], rope = [];
  for (let s = 0; s < LAP + 60; s += 3) {
    // The rope runs just outside the course.
    const u = s / (LAP + 60) * LAP, q = onCourse(u, width + .35);
    stakes.push([at(q.x, .5, q.z, 0)]); rope.push(new THREE.Vector3(q.x, .92, q.z), new THREE.Vector3().lerpVectors(new THREE.Vector3(q.x, .92, q.z), (() => { const n = onCourse(u + 3 * LAP / (LAP + 60), width + .35); return new THREE.Vector3(n.x, .92, n.z); })(), .5).setY(.8));
  }
  scene.add(many(new THREE.CylinderGeometry(.05, .06, 1, 6), stuff.dark, stakes), new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rope, true, 'centripetal'), 700, .022, 4, true), new THREE.MeshStandardMaterial({ color: '#b9a37c', roughness: 1 })));

  // ── Town and trees ──
  const town = new THREE.Group(), rows = [], random = seeded(race.seed + 11);
  town.add(wall(stuff, 190));
  for (let z = -10; z > -52; z -= 11) for (let x = -84; x < 84; x += 10 + random() * 4) if (Math.abs(x - 16) > 11 || z > -18 || z < -46) rows.push([x, z, (random() < .5 ? 0 : Math.PI / 2) + (random() - .5) * .06, 6.5 + random() * 4, 5.5 + random() * 3, 3.4 + (random() < .3 ? 2.7 : 0) + random()]);
  const shrine = temple(stuff); shrine.position.set(16, 1.5, -30); shrine.scale.setScalar(1.15);
  town.add(houses(rows, stuff), shrine); town.position.set(30, 0, -96); town.rotation.y = -.06; scene.add(town);
  const wood = trees(quality ? 1 : 1.5), groves = { pine: [], cypress: [], olive: [] };
  const plant = (kind, x, z, k) => groves[kind].push([at(x, 0, z, random() * TAU, k * (.85 + random() * .4)), ['#ffffff', '#e6e8d2', '#f4ecd6'][Math.floor(random() * 3)]]);
  for (let i = 0; i < 26; i++) { const a = random() * TAU, R = 122 + random() * 48, x = Math.cos(a) * R, z = Math.sin(a) * R * .8; if (z > -62 || Math.abs(x - 30) > 104) plant(random() < .55 ? 'pine' : 'cypress', x, z, 1.15); }
  for (let i = 0; i < 9; i++) plant('cypress', -58 + i * 15 + random() * 4, 47 + random() * 5, 1.1);
  for (const [x, z] of [[-70, -52], [-32, -54], [84, -46], [104, 30], [-112, 22], [66, 56], [-20, 58]]) plant('pine', x, z, 1.25);
  for (let i = 0; i < 70; i++) { const x = -150 + (i % 14) * 9 + random() * 3, z = 66 + Math.floor(i / 14) * 10 + random() * 3; plant('olive', x + 30, z, 1); }
  for (const kind of Object.keys(groves)) scene.add(many(wood[kind], wood.material, groves[kind]));

  // ── People ──
  const moves = choreography(CROWD), poses = new Poses(bodyRig(), moves.rows); moves.fill(poses);
  const cloths = bodyMaterial(poses), shapes = Object.fromEntries(['tunica', 'toga', 'palla'].map(kind => [kind, person(kind, [.115, .09, .066][quality])])), share = [.42, .62, .8][quality], fans = [];
  // Seats and rope are drawn by sector, so that what is behind the eye costs nothing.
  const audience = new Map(), join = (kind, x, y, z, turn, seated) => { const key = kind + (z > 0 ? 's' : 'n') + Math.round(x / 50); if (!audience.has(key)) audience.set(key, { kind, list: [] }); audience.get(key).list.push([x, y, z, turn, seated]); };
  for (const [x, y, z, turn, tier] of seats) if (random() < share) join(tier === 0 && z < 0 ? 'toga' : random() < .3 ? 'palla' : 'tunica', x, y - .52, z, turn + (random() - .5) * .3, true);
  // The rest stand along the rope at the bends.
  for (let i = 0; i < [120, 320, 480][quality]; i++) { const right = i % 2, a = (random() * .92 + .04) * Math.PI, R = RIM + 1.4 + random() ** 2 * 7; join(random() < .25 ? 'palla' : 'tunica', (right ? 1 : -1) * (half + Math.sin(a) * R), 0, Math.cos(a) * R, 0, false); }
  const matrix = new THREE.Matrix4(), toCourse = (x, z) => { const q = project(x, z); return Math.atan2(q.tz, -q.tx); };
  for (const { kind, list } of audience.values()) {
    const mesh = troop(shapes[kind], cloths, list.length, { shadow: quality > 0 });
    list.forEach(([x, y, z, turn, seated], i) => {
      mesh.setMatrixAt(i, at(x, y, z, seated ? turn : toCourse(x, z), .95 + random() * .1));
      mesh.userData.dress(i, pick(TUNIC_COLOURS, random), kind === 'toga' ? pick(TOGA_COLOURS, random) : pick(CLOAK_COLOURS, random), pick(HAIR_COLOURS, random));
      fans.push({ mesh, i, x, z, at: random(), pace: .5 + random() * .5, seated, noble: kind === 'toga', heart: random(), clip: seated ? 'sit' : 'stand' });
    });
    mesh.computeBoundingSphere(); mesh.frustumCulled = true; scene.add(mesh);
  }
  for (const shape of Object.values(shapes)) shape.dispose();
  // The bench of the magistrates.
  const bench = [[0, tz + 1.2, 'toga'], [-2, tz + 1, 'toga'], [2.1, tz + 1, 'toga'], [-4, tz + .8, 'palla'], [4, tz + .9, 'toga'], [-5.2, tz + 2, 'tunica'], [5.2, tz + 2, 'tunica']];
  for (const kind of ['toga', 'palla', 'tunica']) {
    const list = bench.filter(b => b[2] === kind), mesh = troop(person(kind, .034), cloths, list.length);
    list.forEach(([x, z], i) => { mesh.setMatrixAt(i, at(x, 1.82, z)); mesh.userData.dress(i, '#e9e0cd', kind === 'toga' ? '#efe7d4' : '#a65348', pick(HAIR_COLOURS, random)); fans.push({ mesh, i, x, z, at: random(), pace: .6, seated: false, noble: true, heart: .5, clip: 'stand' }); });
    scene.add(mesh);
  }

  // ── The teams ──
  const strides = new Poses(horseRig(), 16), hides = bodyMaterial(strides, { roughness: .5, cloth: false }), horses = troop(horseShape(quality ? .036 : .052), hides, 16);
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
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), wantEye = new THREE.Vector3(), wantLook = new THREE.Vector3();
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
    eye.lerp(wantEye, k); look.lerp(wantLook, k); camera.position.copy(eye);
    shake = Math.max(shake * (1 - dt * 5), c.scrape > 0 ? .5 : 0);
    if (!reduced && race.count <= 0) camera.position.y += (Math.sin(time * 19) * .012 * Math.min(1, c.v / 12) + Math.sin(time * 47) * .09 * shake);
    camera.lookAt(look); stage.follow(look.x, look.z);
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
