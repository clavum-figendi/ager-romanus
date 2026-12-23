// The forum from the speaker's platform. The crowd is the town: households in front, landowners to the right, priests to the left.
// They stand, as Roman assemblies did (Cicero, For Flaccus 15-16). What each group thinks shows in what its people do.
import * as THREE from 'three';
import { openStage, LIGHTS, surfaces, box, many, built, gable, at, trees, country, houses, temple, noise } from './set.js';
import { Poses, bodyMaterial, troop, part } from './sculpt.js';
import { bodyRig, person, choreography, CLIPS, TUNIC_COLOURS, CLOAK_COLOURS, HAIR_COLOURS, TOGA_COLOURS } from './creatures.js';
import { headGeometry, faceMap } from '../portrait-mesh.js';

const MOVES = ['stand', 'listen', 'clap', 'cheer', 'acclaim', 'fist', 'scorn', 'walk', 'sermo', 'contentio', 'amplificatio'];
const seeded = seed => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const pick = (list, random) => list[Math.floor(random() * list.length)];
const UP = 1.45;

export function createContioScene(canvas, { seed = 240, quality = 1, place = {}, reduced = false, play = null } = {}) {
  const light = play ? { ...LIGHTS.forum, sun: [.55, .5, .66] } : LIGHTS.forum, stage = openStage(canvas, light, quality), { scene, camera } = stage, stuff = surfaces(), random = seeded(seed + 5);
  scene.fog.near = 60;
  // ── The square: laid slabs worn along the ways across it ──
  const paving = new THREE.MeshStandardMaterial({ roughness: .86 });
  paving.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 g;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ng=position;');
    s.fragmentShader = noise + `varying vec3 g;
     vec3 slab(vec2 p,out vec2 lean){float row=floor(p.y/.92);vec2 q=vec2(p.x+h21(vec2(row,3.))*2.3,p.y);float w=1.15+.5*h21(vec2(row,9.));vec2 id=vec2(floor(q.x/w),row),f=vec2(fract(q.x/w)*w,fract(p.y/.92)*.92);
      float e=min(min(f.x,w-f.x),min(f.y,.92-f.y))+(vn(p*7.)-.5)*.03;lean=(vec2(h21(id),h21(id+7.))-.5)*.09;return vec3(smoothstep(.004,.034,e),h21(id+1.),e);}\n` +
      s.fragmentShader.replace('#include <map_fragment>', `
      vec2 lean;vec3 k=slab(g.xz,lean);float far=smoothstep(12.,60.,length(vViewPosition)),in_=smoothstep(1.5,-1.5,max(abs(g.x)-21.,abs(g.z-9.)-19.)+(vn(g.xz*.8)-.5)*2.);
      vec3 stone=mix(vec3(.40,.33,.235),vec3(.52,.45,.345),k.y)*(.75+.42*fbm(g.xz*2.3))*(.9+.2*vn(g.xz*31.));stone=mix(vec3(.17,.135,.085),stone,mix(k.x,.88,far));
      vec3 earth=mix(vec3(.33,.235,.13),vec3(.5,.38,.23),fbm(g.xz*.6)*1.1)*(.8+.4*vn(g.xz*9.));
      diffuseColor.rgb=mix(earth,stone,in_);`)
      .replace('#include <normal_fragment_maps>', 'vec3 tip=vec3(lean.x+(vn(g.xz*13.)-.5)*.16,0.,lean.y+(vn(g.xz*13.+5.)-.5)*.16)*(1.-far);tip+=vec3(dFdx(k.x),0.,dFdy(k.x))*(1.-far)*.5*in_;normal=normalize(normal+(viewMatrix*vec4(tip,0.)).xyz);');
  };
  const ground = new THREE.Mesh(new THREE.CircleGeometry(182, 64).rotateX(-Math.PI / 2), paving);
  ground.receiveShadow = true; scene.add(ground, country(place, light, 175));

  // ── Platform, buildings round the square ──
  scene.add(built(stuff.stone, [[box(8, UP - .16, 4.2, 0, (UP - .16) / 2, -2.6)], [box(8.4, .18, 4.6, 0, UP - .09, -2.6)], ...[0, 1, 2, 3, 4].map(i => [box(1.5, UP - i * .29, .34, -4.95, (UP - i * .29) / 2, -4 + i * .34)])]));
  const rail = [];
  if (!play) for (let i = -3; i <= 3; i++) if (Math.abs(i) > 1) rail.push([box(.09, .85, .09, i * 1.24, UP + .42, -.62)]);
  if (!play) for (const s of [1, -1]) rail.push([box(1.5, .08, .1, s * 3.1, UP + .86, -.62)], [box(1.5, .05, .05, s * 3.1, UP + .4, -.62)]);
  // A bronze tablet on its post; the folding chair of office behind the speaker; a table with a basin and a cup.
  rail.push([box(.1, 2.2, .1, -5.6, 1.1, .4)], [box(.1, 2.2, .1, -7.3, 1.1, .4)], [box(.9, .05, .55, 2.9, UP + .72, -2.6)], [box(.06, .72, .06, 2.55, UP + .36, -2.75)], [box(.06, .72, .06, 3.25, UP + .36, -2.75)], [box(.06, .72, .06, 2.55, UP + .36, -2.4)], [box(.06, .72, .06, 3.25, UP + .36, -2.4)]);
  scene.add(built(stuff.timber, rail));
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
  const temple1 = temple(stuff); temple1.position.set(0, 0, 41); temple1.rotation.y = Math.PI; temple1.scale.setScalar(1.25); scene.add(temple1);
  // Porticoes down both sides: wooden architrave on tufa columns, shops behind.
  const column = new THREE.LatheGeometry([[0, 0], [.3, 0], [.3, .1], [.25, .16], [.235, 1.3], [.2, 2.75], [.29, 2.92], [.29, 3.05], [0, 3.05]].map(p => new THREE.Vector2(...p)), 14), columns = [], beams = [], back = [], roof = [], doors = [], awnings = [];
  for (const s of [1, -1]) {
    for (let i = 0; i <= 12; i++) columns.push([at(s * 22.5, .2, -9 + i * 3)]);
    beams.push([box(.4, .36, 37, s * 22.5, 3.42, 9)]); back.push([box(5.5, 5.4, 37, s * 28.7, 2.7, 9), null, '#e9d9ba'], [box(.08, 1.1, 37, s * 25.92, .55, 9), null, '#9b4a37']);
    roof.push([lean(37.6, 4.4, 1.2), at(s * 24.1, 3.62, 9, s > 0 ? -Math.PI / 2 : Math.PI / 2)], [gable(37, 1.5, 5.5).rotateY(Math.PI / 2), at(s * 28.7, 5.4, 9)]);
    for (let i = 0; i < 6; i++) doors.push([box(.12, 2.5, 2.3, s * 25.9, 1.45, -6 + i * 6)], [box(.12, .55, .7, s * 25.9, 4.4, -6 + i * 6 + 1.8)]);
  }
  scene.add(many(column, stuff.plaster, columns.map(([m]) => [m, '#dfccaa'])), built(stuff.dark, [...beams, ...doors]), built(stuff.plaster, back), built(stuff.tile, roof), built(stuff.stone, [[box(5.6, .2, 38, 24.4, .1, 9)], [box(5.6, .2, 38, -24.4, .1, 9)]]));
  const rows = [];
  for (let i = 0; i < 30; i++) { const s = i % 2 ? 1 : -1; rows.push([s * (13 + random() * 62), 46 + Math.floor(i / 6) * 12 + random() * 4, (random() < .5 ? 0 : Math.PI / 2) + (random() - .5) * .08, 7 + random() * 4, 6 + random() * 3, 3.6 + (random() < .4 ? 2.8 : 0) + random()]); }
  for (let i = 0; i < 12; i++) rows.push([(i % 2 ? 1 : -1) * (41 + random() * 26), -16 + i * 5, random() < .5 ? 0 : Math.PI / 2, 8, 7, 4 + (i % 3 ? 0 : 2.6)]);
  // Behind the platform: the council house and the backs of the next street.
  for (let i = 0; i < 9; i++) rows.push([(i - 4) * 11 + random() * 2, -24 - random() * 3, (random() - .5) * .06, 9, 7, 4 + (i % 2 ? 2.6 : 0) + random()]);
  scene.add(houses(rows, stuff), built(stuff.plaster, [[box(12, 7, 9, 0, 3.5, 0), at(-9, 0, -14), '#f2e6cc'], [box(12.1, 1.2, 9.1, 0, .6, 0), at(-9, 0, -14), '#9b4a37']]), built(stuff.tile, [[gable(9, 2, 12, .5).rotateY(Math.PI / 2), at(-9, 7, -14)]]), built(stuff.dark, [[box(2.4, 4, .2, 0, 2, 0), at(-9, 0, -9.5)], [box(1, 1.1, .2, -3.6, 5, 0), at(-9, 0, -9.5)], [box(1, 1.1, .2, 3.6, 5, 0), at(-9, 0, -9.5)]]));
  const wood = trees(quality ? 1 : 1.5), groves = { pine: [[19, 33], [-34, 44], [60, 40], [-62, 30], [36, 74]], cypress: [[-13, 38], [13, 38], [-15, 41], [15, 42], [-46, 58], [48, 62]], olive: [[-18, 30]] };
  for (const [kind, spots] of Object.entries(groves)) scene.add(many(wood[kind], wood.material, spots.map(([x, z]) => [at(x, 0, z, random() * 6, 1 + random() * .25)])));

  // ── The people ──
  const moves = choreography(MOVES), poses = new Poses(bodyRig(), moves.rows + 4); moves.fill(poses);
  const cloth = bodyMaterial(poses), faces = faceMap(), face = bodyMaterial(poses, { map: faces, roughness: .72, cloth: false }), souls = [], spots = [];
  face.material.color.setScalar(1.5);
  const count = [120, 230, 340][quality];
  for (let i = 0, tries = 0; i < count && tries < 9000; tries++) {
    const z = 1.6 + random() ** 1.45 * 27, x = (random() - .5) * Math.min(39, 13 + z * 2.1), gap = .62 + z * .012;
    if ((x - 4.4) ** 2 + (z - 2.3) ** 2 < 2.6 || spots.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < gap * gap)) continue;
    spots.push([x, z]); i++;
  }
  // Those with a name for it stand together: the priests to the speaker's right hand, the council to his left.
  const groupOf = (x, z) => x < -5.5 - z * .22 && z < 17 ? 2 : x > 5 + z * .24 && z < 19 ? 1 : 0;
  const near = 11.5, shapes = {}, batches = new Map();
  for (const [x, z] of spots) {
    const group = groupOf(x, z), woman = group === 0 ? random() < .3 : group === 2 && random() < .25, kind = woman ? 'palla' : group === 1 || group === 2 && random() < .7 || group === 0 && random() < .16 ? 'toga' : 'tunica', close = z < near, key = kind + (close ? '+' : z < 20 ? '' : '-');
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push({ x, z, group, woman, kind, close });
  }
  const headed = Array.from({ length: 6 }, () => []);
  for (const [key, list] of batches) {
    const { kind, close } = list[0], cell = close ? [.042, .034, .026][quality] : key.endsWith('-') ? [.13, .095, .08][quality] : [.085, .058, .046][quality], shape = shapes[key] = person(kind, cell, close), mesh = troop(shape, cloth, list.length);
    list.forEach((m, i) => {
      const size = (m.woman ? .92 : .98) + random() * .07, old = random() < .24, look = (m.woman ? 3 : 0) + (old ? 2 : random() < .5 ? 0 : 1), turn = Math.atan2(-m.x, -2.4 - m.z) + (random() - .5) * .25;
      const where = at(m.x, 0, m.z, turn, size);
      mesh.setMatrixAt(i, where);
      mesh.userData.dress(i, pick(TUNIC_COLOURS, random), kind === 'toga' ? pick(TOGA_COLOURS, random) : pick(CLOAK_COLOURS, random), old ? '#8d8378' : pick(HAIR_COLOURS, random));
      const soul = { mesh, i, x: m.x, z: m.z, group: m.group, at: random(), pace: .28 + random() * .3, heart: random(), clip: 'stand', head: null };
      if (close) { soul.head = [look, headed[look].length]; headed[look].push(where); }
      souls.push(soul);
    });
    scene.add(mesh);
  }
  const portraits = headed.map((list, i) => {
    const g = headGeometry(i, quality > 1), n = g.attributes.position.count, matrix = new THREE.Matrix4().makeTranslation(0, 1.553, .005);
    const uv = g.attributes.uv, body = part(g, 2, ['#ffffff'], matrix); body.setAttribute('uv', uv);
    const mesh = troop(body, face, Math.max(1, list.length)); list.forEach((m, k) => mesh.setMatrixAt(k, m)); mesh.count = list.length; scene.add(mesh);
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
    const panel = (w, h, x, y, z, tint) => [box(w, h, .1, x, y, z), null, tint], front = -4.35;
    scene.add(built(stuff.plaster, [panel(8.6, 4, 0, UP + 2, front, '#c9a066'), panel(8.6, .55, 0, UP + .28, front + .06, '#7d2f24'), panel(8.6, .3, 0, UP + 3.55, front + .07, '#7d2f24')]),
      built(stuff.timber, [-4.15, -1.4, 1.4, 4.15].map(x => [box(.28, 3.5, .2, x, UP + 1.75, front + .1), null, '#e9d6ae'])), built(stuff.dark, [-2.8, 0, 2.8].map((x, i) => [box(1.15, i === 1 ? 2.7 : 2.4, .12, x, UP + (i === 1 ? 1.35 : 1.2), front + .08)])),
      built(stuff.tile, [[lean(9.2, 1.1, .4), at(0, UP + 3.95, front + .35)]]), built(stuff.stone, [[box(.62, .75, .5, 0, UP + .37, -3.1)]]));
  } else {
    // The purple border of the magistrate's toga.
    const stripe = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.13, 1.47, .1], [.02, 1.33, .15], [-.1, 1.16, .16], [-.17, 1.02, .1]].map(p => new THREE.Vector3(...p))), 20, .017, 6), new THREE.MeshStandardMaterial({ color: '#5b1630', roughness: .9 })); stripe.position.set(0, UP, -1.25); scene.add(stripe);
  }

  const state = { mood: [0, 0, 0], heat: .3, voice: null, charge: 0, sway: 0 };
  let time = 0, shot = 'speaker', first = true;
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), toEye = new THREE.Vector3(), toLook = new THREE.Vector3();
  function react(s) {
    const mood = state.mood[s.group], h = s.heart;
    if (state.sway > 0) return mood > .15 ? h < mood * .9 ? (h < .22 && s.group === 0 ? 'cheer' : 'acclaim') : 'clap' : mood < -.1 ? h < -mood * 1.2 ? 'fist' : 'scorn' : h < .3 ? 'clap' : 'listen';
    return mood < -.45 && h < .4 ? 'scorn' : h < .55 + state.heat * .3 ? 'listen' : 'stand';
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
    eye.lerp(toEye, k); look.lerp(toLook, k); camera.position.copy(eye); camera.lookAt(look); stage.follow(0, 9);
  }
  stage.size();
  return {
    state, update, camera, lift: stage.lift, shoot(name) { shot = name; }, draw() { stage.draw(reduced ? 0 : time); }, size: stage.size, ease: stage.ease, close: stage.close, sway(seconds) { state.sway = seconds; }, charge(seconds) { state.charge = seconds; },
    root: scene, stats: () => ({ ...stage.renderer.info.render })
  };
}
/** A lean-to roof falling towards +z. */
function lean(w, d, h) {
  const g = new THREE.BufferGeometry(), x = w / 2, z = d / 2;
  g.setAttribute('position', new THREE.Float32BufferAttribute([-x, 0, z, x, 0, z, x, h, -z, -x, h, -z, -x, -.1, z, x, -.1, z, x, h - .1, -z, -x, h - .1, -z], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, w, 0, w, d, 0, d, 0, 0, w, 0, w, d, 0, d], 2));
  g.setIndex([0, 1, 2, 0, 2, 3, 6, 5, 4, 7, 6, 4, 0, 4, 5, 0, 5, 1]);
  const flat = g.toNonIndexed(); flat.computeVertexNormals(); flat.setIndex(Array.from({ length: flat.attributes.position.count }, (_, i) => i));
  return flat;
}
