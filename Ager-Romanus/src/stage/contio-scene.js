// The forum from the speaker's platform. The crowd is the town: households in front, landowners to the right, priests to the left.
// They stand, as Roman assemblies did (Cicero, For Flaccus 15-16). What each group thinks shows in what its people do.
import * as THREE from 'three';
import { realForum } from './real-forum.js';
import { openStage, LIGHTS, box, at, country, statue, soils, vec, plies, lay, noise } from './set.js';
import { portico, curia, platform, front, puteal, album, pedestal, altar, booth } from './furnishings.js';
import { madeOf } from '../domus.js';
import { workShape } from '../works.js';
import { temple, life } from '../building-ways.js';
import { CLOTHS, bodyFor, dressFor } from '../local-life.js';
import { Poses, bodyMaterial, troop, part } from './sculpt.js';
import { bodyRig, person, choreography, CLIPS } from './creatures.js';
import { headGeometry, faceMap } from '../portrait-mesh.js';

const MOVES = ['stand', 'listen', 'clap', 'cheer', 'acclaim', 'fist', 'scorn', 'walk', 'sermo', 'contentio', 'amplificatio'];
const seeded = seed => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const UP = 1.45;

/** A square with its temple, colonnades and streets, for a town that has none to lend. */
function paintedSquare(canvas, { seed, quality, place, play }) {
  const light = play ? { ...LIGHTS.forum, sun: [.55, .5, .66] } : LIGHTS.forum, stage = openStage(canvas, light, quality, place), { scene, ways, look, manner } = stage, { soil } = soils(look), cloths = CLOTHS[manner.culture], random = seeded(seed + 11);
  scene.fog.near = 60;
  // ── The square: laid slabs worn along the ways across it ──
  // Squared slabs where there is stone to cut; where the rivers bring the only stone, cobbles.
  const paving = new THREE.MeshStandardMaterial({ roughness: .86 }), cobbled = ways.rock === 'cobble', cut = look.tints.stone.map((v, i) => v * ({ schist: [.74, .8, .88], karst: [1.12, 1.14, 1.16], tuff: [1.04, .99, .9] }[ways.rock]?.[i] ?? 1));
  paving.onBeforeCompile = s => {
    s.uniforms.forge = stage.forge;
    s.vertexShader = 'varying vec3 g;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ng=position;');
    s.fragmentShader = noise + plies + `varying vec3 g;
     vec3 slab(vec2 p,out vec2 lean){float row=floor(p.y/.92);vec2 q=vec2(p.x+h21(vec2(row,3.))*2.3,p.y);float w=1.15+.5*h21(vec2(row,9.));vec2 id=vec2(floor(q.x/w),row),f=vec2(fract(q.x/w)*w,fract(p.y/.92)*.92);
      float e=min(min(f.x,w-f.x),min(f.y,.92-f.y))+(vn(p*7.)-.5)*.03;lean=(vec2(h21(id),h21(id+7.))-.5)*.09;return vec3(smoothstep(.004,.034,e),h21(id+1.),e);}\n` +
      s.fragmentShader.replace('#include <map_fragment>', `
      vec2 lean;vec3 k=slab(g.xz,lean);float far=smoothstep(12.,60.,length(vViewPosition)),in_=smoothstep(1.5,-1.5,max(abs(g.x)-21.,abs(g.z-9.)-19.)+(vn(g.xz*.8)-.5)*2.);
      vec3 stone=mix(vec3(.40,.33,.235),vec3(.52,.45,.345),k.y)*(.75+.42*fbm(g.xz*2.3))*(.9+.2*vn(g.xz*31.));Ply dressed=${lay('hewn', 'g.xz+k.y*7.')},pebbles=${lay('cobble', 'g.xz')},trod=${lay('earth', 'g.xz*.9')};
      stone=stone*${vec(cut)}*dressed.tone;stone=mix(vec3(.17,.135,.085)*${vec(soil)}*trod.tone,stone,mix(k.x,.88,far));vec2 lie=mix(trod.slope,dressed.slope*.8,k.x);${cobbled ? 'stone=vec3(.36,.33,.28)*pebbles.tone;lie=pebbles.slope;k=vec3(1.);lean=vec2(0.);' : ''}
      vec3 earth=mix(vec3(.33,.235,.13),vec3(.5,.38,.23),fbm(g.xz*.6)*1.1)*(.8+.4*vn(g.xz*9.))*${vec(soil)}*trod.tone;lie=mix(trod.slope,lie,in_);
      diffuseColor.rgb=mix(earth,stone,in_);`)
      .replace('#include <normal_fragment_maps>', 'vec3 tip=vec3(lean.x+(vn(g.xz*13.)-.5)*.16,0.,lean.y+(vn(g.xz*13.+5.)-.5)*.16)*(1.-far);tip+=vec3(dFdx(k.x),0.,dFdy(k.x))*(1.-far)*.5*in_-vec3(lie.x,0.,lie.y)*.8;normal=normalize(normal+(viewMatrix*vec4(tip,0.)).xyz);');
  };
  const ground = new THREE.Mesh(new THREE.CircleGeometry(182, 64).rotateX(-Math.PI / 2), paving);
  ground.receiveShadow = true; scene.add(ground); country(stage, place, light, quality, 175);

  // The temple faces the platform across the square; covered walks with shops run down both sides, in the manner of the place.
  const { culture } = manner, flat = culture === 'punic' || ways.cover.flat > 5, shafts = { hellenic: 'doric', punic: 'pier', gallic: 'post' }[culture] ?? (ways.core === 'daub' ? 'post' : 'tuscan'), god = temple(ways, culture, seed % 97);
  stage.raise(workShape(god.name, god.style), [[at(0, 0, 41, Math.PI, 1.5)]]);
  for (const s of [1, -1]) stage.make(portico, s * 22.5, 0, 9, -s * Math.PI / 2, { shafts, flat, storeys: culture === 'gallic' ? 1 : 2, dado: ways.dados.some(Boolean) ? 'red' : null, seed: 5 + s }, { life: life(seed % 50 + s, 2, 100, .6) });
  stage.make(curia, -9, 0, -14, 0, { flat }, { life: life(seed % 60 + 9, 1, 100, 1) });
  // Rows of [x, z, turn, level]: the streets behind, and the backs of the houses behind the platform.
  const blocks = [], quarter = () => Math.floor(random() * 4) * Math.PI / 2 + (random() - .5) * .08, level = () => random() < .25 ? 3 : random() < .4 ? 1 : 2;
  for (let i = 0; i < 40; i++) blocks.push([(i % 2 ? 1 : -1) * (15 + Math.floor(i % 10 / 2) * 11.5 + random()), 52 + Math.floor(i / 10) * 11.5 + random() * 2, quarter(), level()]);
  for (let i = 0; i < 16; i++) blocks.push([(i % 2 ? 1 : -1) * (40 + (i % 4 > 1 ? 11.5 : 0) + random()), -14 + Math.floor(i / 4) * 12 + random(), quarter(), level()]);
  for (let i = 0; i < 9; i++) if (Math.abs((i - 4) * 11 + 9) > 7) blocks.push([(i - 4) * 11 + random(), -20 - random() * 3, (random() - .5) * .06, level()]); else blocks.push([(i - 4) * 11, -31, 0, 2]);
  stage.houses(blocks);
  // What fills a square on any day: honours in bronze, a covered mouth, whitened boards, an altar, stalls against the columns.
  const honours = [[-20.4, -6, .6], [20.4, -4, -.5], [20.4, 15, -1.6], [-20.4, 21, 1.6]]; stage.raise(madeOf(pedestal), honours.map(([x, z, turn]) => [at(x, 0, z, turn)])); scene.add(statue(honours.map(([x, z, turn], i) => [['toga', 'himation', 'legionary', 'toga'][i], ['sermo', 'contentio', 'stand', 'acclaim'][i], x, 1.55, 1.12, z, turn]), quality));
  stage.make(puteal, -11.5, 0, -5.4); stage.make(album, -15, 0, -4.6, .35); stage.make(altar, 0, 0, 32.6);
  for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1; stage.make(booth(cloths[i % cloths.length], i % 3), s * 20.6, 0, 1.5 + i * 4.6, -s * Math.PI / 2); }
  const warm = look.trees.cypress > .05 || look.trees.olive > .05, tall = warm ? 'cypress' : 'poplar', grove = [[null, 19, 33], [null, -34, 48], [null, 60, 40], [null, -62, 30], [null, 36, 74], [tall, -14, 38], [tall, 14, 38], [tall, -16, 41], [tall, 16, 42], [tall, -46, 58], [tall, 48, 62], [warm ? 'olive' : 'oak', -18, 30.5], ['bush', 9, 36], ['bush', -9, 36]];
  stage.plant(grove.map(([kind, x, z]) => [kind, x, 0, z, kind === 'bush' ? 1.4 : kind === tall ? 10 : kind ? 5.5 : 9]));
  Object.assign(stage, { rise: () => 0, free: () => true, view(eye, aim) { stage.camera.position.copy(eye); stage.camera.lookAt(aim); stage.follow(0, 9); }, stats: () => ({ ...stage.renderer.info.render }) });
  return stage;
}

/**
 * `host` is the town's renderer: with it the scene is played in the player's own forum. Without it, or where there is no forum
 * yet, a square of the same country is built for the occasion. `turnout` is the crowd as a share of an ordinary one and
 * `mood` what households, council and priests already think, from -1 to 1.
 */
export function createContioScene(canvas, { seed = 240, quality = 1, place = {}, reduced = false, play = null, host = null, turnout = 1, mood = [0, 0, 0] } = {}) {
  const real = host && realForum(host), stage = real || paintedSquare(canvas, { seed, quality, place, play }), { scene, camera, ways, manner } = stage, cloths = CLOTHS[manner.culture], random = seeded(seed + 5);
  // ── The platform ──
  stage.make(platform(UP, !play));
  // A bronze tablet on its post; the folding chair of office behind the speaker; a table with a basin and a cup.
  const bronze = new THREE.MeshStandardMaterial({ color: '#a8782f', roughness: .38, metalness: .75 }), cup = new THREE.MeshStandardMaterial({ color: '#8f4a2e', roughness: .7 });
  const add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  const law = document.createElement('canvas'); law.width = 256; law.height = 192;
  const pen = law.getContext('2d'); pen.fillStyle = '#b98a45'; pen.fillRect(0, 0, 256, 192); pen.fillStyle = '#3d2712'; pen.font = '17px "Ager Serif",serif';
  ['LEX · COLONIAE', 'IIVIR · QVI · ERIT', 'LVDOS · FACITO', 'IOVI · IVNONI · MINERVAE', 'DE · SVA · PEQVNIA', 'NE · MINVS', 'HS · ∞ ∞'].forEach((t, i) => pen.fillText(t, 12, 27 + i * 24));
  const text = new THREE.CanvasTexture(law); text.colorSpace = THREE.SRGBColorSpace;
  const tablet = add(new THREE.BoxGeometry(1.6, 1.15, .05), new THREE.MeshStandardMaterial({ map: text, roughness: .42, metalness: .55 }), -6.45, 1.6, .42); tablet.rotation.x = -.05;
  const legs = [1, -1].flatMap(s => [-.2, .2].map(z => { const g = new THREE.TorusGeometry(.34, .022, 6, 14, 1.9).rotateZ(s > 0 ? -.95 : Math.PI - .95 + .0).translate(0, .3, z); return [g]; }));
  const chair = new THREE.Group(); for (const [g] of legs) chair.add(new THREE.Mesh(g, bronze)); chair.add(new THREE.Mesh(box(.62, .07, .5, 0, .5, 0), new THREE.MeshStandardMaterial({ color: '#7a2018', roughness: .9 }))); chair.position.set(-1.5, UP, -3.3); chair.traverse(o => { o.castShadow = true; }); if (!play) scene.add(chair);
  add(new THREE.LatheGeometry([[0, 0], [.05, 0], [.07, .05], [.055, .1], [0, .1]].map(p => new THREE.Vector2(...p)), 14), cup, 2.7, UP + .75, -2.6); add(new THREE.LatheGeometry([[0, .01], [.1, .01], [.19, .1], [.2, .12], [.18, .11], [.09, .03], [0, .03]].map(p => new THREE.Vector2(...p)), 20), bronze, 3.1, UP + .75, -2.55);
  // ── The people ──
  const moves = choreography(MOVES), poses = new Poses(bodyRig(), moves.rows + 4); moves.fill(poses);
  const cloth = bodyMaterial(poses), faces = faceMap(), face = bodyMaterial(poses, { map: faces, roughness: .72, cloth: false }), souls = [], spots = [];
  if (!real) face.material.color.setScalar(1.5);
  // The walker's own pass draws the shadows from depth alone: the bodies keep their poses in it.
  if (real) for (const skin of [cloth, face]) skin.material.allowOverride = false;
  const count = Math.round([120, 230, 340][quality] * turnout);
  for (let i = 0, tries = 0; i < count && tries < 9000; tries++) {
    const z = 1.6 + random() ** 1.45 * 27, x = (random() - .5) * Math.min(39, 13 + z * 2.1), gap = .62 + z * .012;
    if ((x - 4.4) ** 2 + (z - 2.3) ** 2 < 2.6 || spots.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < gap * gap) || !stage.free(x, z)) continue;
    spots.push([x, z]); i++;
  }
  // Those with a name for it stand together: the priests to the speaker's right hand, the council to his left.
  const groupOf = (x, z) => x < -5.5 - z * .22 && z < 17 ? 2 : x > 5 + z * .24 && z < 19 ? 1 : 0;
  const near = 11.5, shapes = {}, batches = new Map();
  for (const [x, z] of spots) {
    const group = groupOf(x, z), woman = group === 0 ? random() < .3 : group === 2 && random() < .25, seed = Math.floor(random() * 8192), kind = bodyFor(manner, woman ? 'woman' : group === 1 || group === 2 && random() < .7 || group === 0 && random() < .16 ? 'citizen' : 'man', seed), close = z < near, key = kind + (close ? '+' : z < 20 ? '' : '-');
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push({ x, z, group, woman, kind, close, seed });
  }
  const headed = Array.from({ length: 6 }, () => []);
  for (const [key, list] of batches) {
    const { kind, close } = list[0], cell = close ? [.042, .034, .026][quality] : key.endsWith('-') ? [.13, .095, .08][quality] : [.085, .058, .046][quality], shape = shapes[key] = person(kind, cell, close), mesh = troop(shape, cloth, list.length);
    list.forEach((m, i) => {
      const size = (m.woman ? .92 : .98) + random() * .07, old = random() < .24, look = (m.woman ? 3 : 0) + (old ? 2 : random() < .5 ? 0 : 1), turn = Math.atan2(-m.x, -2.4 - m.z) + (random() - .5) * .25;
      const where = at(m.x, stage.rise(m.x, m.z), m.z, turn, size);
      mesh.setMatrixAt(i, where);
      const [tunic, mantle, hair, skin] = dressFor(manner, kind, m.seed); mesh.userData.dress(i, tunic, mantle, old ? '#8d8378' : hair, skin);
      const soul = { mesh, i, x: m.x, z: m.z, group: m.group, at: random(), pace: .28 + random() * .3, heart: random(), clip: 'stand', head: null };
      if (close) { soul.head = [look, headed[look].length]; headed[look].push([where, skin]); }
      souls.push(soul);
    });
    scene.add(mesh);
  }
  const portraits = headed.map((list, i) => {
    const g = headGeometry(i, quality > 1), n = g.attributes.position.count, matrix = new THREE.Matrix4().makeTranslation(0, 1.553, .005);
    const uv = g.attributes.uv, body = part(g, 2, ['#ffffff', 4], matrix); body.setAttribute('uv', uv);
    const mesh = troop(body, face, Math.max(1, list.length)); list.forEach(([m, skin], k) => { mesh.setMatrixAt(k, m); mesh.userData.dress(k, '#ffffff', '#ffffff', '#ffffff', skin); }); mesh.count = list.length; scene.add(mesh);
    return mesh;
  });
  // The rival and his friends, close under the platform on the council's side; the lictors' place is taken by two town servants.
  let extra = 0;
  const manAt = (kind, clip, x, y, z, turn, look, dress) => {
    const row = moves.rows + extra++, body = troop(person(kind, [.03, .024, .019][quality], true), cloth, 1), g = headGeometry(look, quality > 0), uv = g.attributes.uv, shaped = part(g, 2, ['#ffffff'], new THREE.Matrix4().makeTranslation(0, 1.553, .005)); shaped.setAttribute('uv', uv);
    const head = troop(shaped, face, 1), m = at(x, y, z, turn);
    for (const o of [body, head]) { o.setMatrixAt(0, m); o.userData.rows.setX(0, row); scene.add(o); } body.userData.dress(0, ...dress);
    return { row, body, head, clip, at: 0, move(nx, nz, nt) { const k = at(nx, y, nz, nt); for (const o of [body, head]) { o.setMatrixAt(0, k); o.instanceMatrix.needsUpdate = true; } } };
  };
  // At a play the platform carries a painted front with three doors and the players in their masks; at a speech, the
  // magistrate in his bordered toga and the herald, with his rival below.
  const cast = play ? [
    manAt(play === 'comedy' ? 'tunica' : 'toga', 'contentio', -1.9, UP, -1.5, .3, 2, play === 'comedy' ? ['#b08a3a', '#ffffff', '#b0431f'] : ['#5d2430', '#6b2a3a', '#c9c2b4']),
    manAt('toga', 'listen', .5, UP, -1.9, -.2, 0, play === 'comedy' ? ['#cbbf9f', '#a65f3e', '#8d8378'] : ['#3c4a5c', '#495a70', '#1c1512']),
    manAt(play === 'comedy' ? 'palla' : 'tunica', 'stand', 2.4, UP, -1.6, -.45, 4, play === 'comedy' ? ['#d2b05a', '#7a3f5c', '#1c1512'] : ['#8a7d66', '#ffffff', '#3d281a'])
  ] : [
    manAt('toga', 'stand', 0, UP, -1.25, 0, 1, ['#c9bc9e', '#d6cab1', '#1c1512']),
    manAt('toga', 'listen', 4.4, 0, 2.3, Math.PI + .75, 0, ['#9b8a66', '#b3a688', '#3d281a']),
    manAt('tunica', 'stand', -3.2, UP, -2.6, .35, 2, ['#8b4a35', '#ffffff', '#8d8378'])
  ];
  if (play) {
    stage.make(front(UP, cloths[0].concat(cloths[1])));
  } else {
    // The purple border of the magistrate's toga.
    const stripe = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.13, 1.47, .1], [.02, 1.33, .15], [-.1, 1.16, .16], [-.17, 1.02, .1]].map(p => new THREE.Vector3(...p))), 20, .017, 6), new THREE.MeshStandardMaterial({ color: '#5b1630', roughness: .9 })); stripe.position.set(0, UP, -1.25); scene.add(stripe);
  }

  const state = { mood: [...mood], heat: .3, voice: null, charge: 0, sway: 0 };
  let time = 0, shot = 'speaker', first = true;
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), toEye = new THREE.Vector3(), toLook = new THREE.Vector3();
  function react(s) {
    const mood = state.mood[s.group], h = s.heart;
    if (state.sway > 0) return mood > .15 ? h < mood * .9 ? (h < .22 && s.group === 0 ? 'cheer' : 'acclaim') : 'clap' : mood < -.1 ? h < -mood * 1.2 ? 'fist' : 'scorn' : h < .3 ? 'clap' : 'listen';
    return mood < -.3 && h < -mood * .8 ? h < -mood * .25 ? 'fist' : 'scorn' : mood > .4 && h < mood * .2 ? 'clap' : h < .55 + state.heat * .3 ? 'listen' : 'stand';
  }
  function update(dt) {
    time += dt; state.sway = Math.max(0, state.sway - dt); state.charge = Math.max(0, state.charge - dt);
    for (const s of souls) {
      s.at += dt * s.pace * (state.sway > 0 ? 2.4 : 1);
      if (s.at >= 1) { s.at %= 1; s.clip = react(s); }
      const row = moves.row(s.clip, reduced ? .1 : s.at);
      s.mesh.userData.rows.setX(s.i, row); s.mesh.userData.rows.needsUpdate = true;
      if (s.head) { const { rows } = portraits[s.head[0]].userData; rows.setX(s.head[1], row); rows.needsUpdate = true; }
    }
    if (play) cast.forEach((m, i) => { m.clip = state.acts?.[i] ?? 'stand'; });
    else { cast[0].clip = state.voice ?? (state.sway > 0 ? 'stand' : 'listen'); cast[1].clip = state.charge > 0 ? 'fist' : state.voice ? 'listen' : 'stand'; }
    for (const m of cast) { m.at = (m.at + dt * (m.clip === 'fist' ? .7 : .4)) % 1; poses.set(m.row, CLIPS[m.clip](m.at)); }
    // Over the speaker's shoulder; at the crowd; at the man who interrupts.
    const slow = reduced ? 0 : time, tall = Math.max(0, 1 - camera.aspect);
    if (shot === 'stage') { toEye.set(3.4 - Math.sin(slow * .13) * .8, 2.5, 7.4 + tall * 3); toLook.set(-.1, 2.5, -2.4); }
    else if (shot === 'players') { toEye.set(-2.2 + Math.sin(slow * .15) * .5, 2.75, 3 + tall * 2); toLook.set(.1, 2.6, -2); }
    else if (shot === 'crowd') { toEye.set(-2.6 + Math.sin(slow * .1) * .5, 2.9, -.9); toLook.set(1.5, .9 - tall * .4, 9); }
    else if (shot === 'rival') { toEye.set(1.7, 2.5, -.7); toLook.set(4.4, .95 - tall * .2, 2.5); }
    else if (shot === 'face') { toEye.set(2.2, 1.95 + tall * .3, 5.2); toLook.set(-.2, 2.2 - tall * .35, -1.3); }
    else { toEye.set(1.5 - tall * .5 + Math.sin(slow * .16) * .14, 3.75 + tall * .3, -4.3 - tall * 1.2); toLook.set(-.3 + Math.sin(slow * .09) * .5, 1.35 - tall * .6, 6); }
    const k = first ? 1 : 1 - Math.exp(-dt * 2.6); first = false;
    eye.lerp(toEye, k); aim.lerp(toLook, k); stage.view(eye, aim);
  }
  stage.size();
  return {
    state, update, camera, lift: stage.lift, shoot(name) { shot = name; }, draw() { stage.draw(reduced ? 0 : time); }, size: stage.size, ease: stage.ease, close: stage.close, sway(seconds) { state.sway = seconds; }, charge(seconds) { state.charge = seconds; },
    root: scene, real: !!real, crowd: souls.length, stats: stage.stats
  };
}
