// One drawing surface for the maps: the country, the region and the world are never on screen together, so they share a
// single WebGL renderer, its forged surfaces, and a sheet of little pictures of whoever and whatever moves about them.
import * as THREE from 'three';
import { forgeSurfaces } from './forge.js';
import { houseShape, houseSurface } from './domus.js';
import { workShape } from './works.js';
import { cast } from './stage/sculpt.js';
import { bodyRig, person, horseRig, horseShape, oxShape, amble, CLIPS } from './stage/creatures.js';
import { artModelFor } from './scene-art.js';
import { noise } from './scene-model.js';

let studio = null;
/** The maps' shared renderer. Throws where WebGL 2 is wanting; the maps then keep to their drawn sheets. */
export function mapStudio() {
  if (studio) return studio;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  Object.assign(renderer, { toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.06 }); Object.assign(renderer.shadowMap, { enabled: true, type: THREE.PCFShadowMap, autoUpdate: false });
  // A phone draws half the trees over a coarser ground.
  const fine = !globalThis.matchMedia?.('(pointer:coarse)').matches;
  studio = { renderer, fine, forge: { value: forgeSurfaces(renderer, 512).texture }, minis: new Map() };
  renderer.domElement.addEventListener('webglcontextlost', () => { studio = null; });
  return studio;
}
const at = (x, y, z, turn = 0, size = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(size, size, size));
const TUNICS = ['#cfc2a4', '#a58662', '#8f5b43', '#cbc3b2', '#86493a', '#6f7760'], WARS = [['#7a5a3c', '#5c6f58'], ['#5d6a4c', '#7a2f28'], ['#8a7a55', '#40566a']];
/** What each little picture shows, as [shape, place] pairs in metres; all face +x. Works are measured in tens. */
function scenery(name, culture) {
  const body = bodyRig(), beast = horseRig(), out = [], E = Math.PI / 2, add = (shape, matrix, built = false) => out.push([shape, matrix, built]), kinds = new Map(), figure = (kind, clip, p, wear, x, z, y = 0) => { if (!kinds.has(kind)) kinds.set(kind, person(kind, .055)); add(cast(kinds.get(kind), body, CLIPS[clip](p), ...wear), at(x, y, z, E)); };
  const horse = (x, z, colours) => add(cast(horseShape(.06), beast, amble(.18 + x * .07, 1), ...colours), at(x, 0, z, E)), work = (which, x, z, turn = E, size = 10) => add(workShape(which), at(x, 0, z, turn, size), true);
  if (name === 'rider') { horse(0, 0, ['#6b4a33', '#241a16', '#e4d9c8']); figure('tunica', 'ride', .2, ['#8f3a2c', '#8c463a', '#2a1c14'], -.05, 0, .42); }
  else if (name === 'pack') for (const [i, x] of [-1.7, 1.5].entries()) { horse(x, i * .5, [['#8a7a68', '#4a4038', '#5a4e44'], ['#54443a', '#1e1714', '#2a211c']][i]); for (const s of [-1, 1]) add(new THREE.SphereGeometry(1, 10, 8).scale(.42, .34, .2), at(x - .05, 1.12, i * .5 + s * .38)); figure('tunica', 'walk', .3 + i * .4, [TUNICS[i], '#6f5642', '#2a1c14'], x + 1.75, i * .5 + .55); }
  else if (name === 'legion') for (let i = 0; i < 15; i++) figure('miles', 'march', (i * .13) % 1, ['#8f3a2c', '#9a3426', '#3d281a'], 3 - Math.floor(i / 3) * 1.5, (i % 3 - 1) * 1.15 + (noise(i, 2) - .5) * .2);
  else if (name === 'warband' || name === 'pirates') for (let i = 0; i < 13; i++) figure(name === 'pirates' && i % 3 === 0 ? 'tunica' : 'bellator', name === 'pirates' && i % 3 === 0 ? 'walk' : 'march', noise(i, 5), [...(name === 'pirates' ? [['#5f6f72', '#3f5a6a'], ['#7a5a3c', '#6a4236']][i % 2] : WARS[i % 3]), ['#3d281a', '#5a3c24', '#2a1c14'][i % 3]], (noise(i, 7) - .5) * 7.5, (noise(i, 8) - .5) * 3.6);
  else if (name === 'walkers') for (let i = 0; i < 9; i++) figure(['toga', 'toga', 'tunica', 'palla'][i % 4], 'walk', noise(i, 9), [TUNICS[i % 6], ['#cbbfa6', '#d2c7b0', '#8c463a', '#586671'][i % 4], ['#2a1c14', '#8d8378', '#3d281a'][i % 3]], (i % 5 - 2) * 1.35, Math.floor(i / 5) * 1.3 - .6 + (noise(i, 4) - .5) * .5);
  else if (name === 'wagon') { work('wagon', -1.6, 0); for (const z of [-.52, .52]) add(cast(oxShape(.07), beast, amble(.3 + z * .2, 1), '#b8aa94', '#8f826e'), at(2.35, 0, z, E, .92)); figure('tunica', 'walk', .3, [TUNICS[1], '#6f5642', '#2a1c14'], 2.2, 1.7); }
  else if (name === 'merchantman') work('merchantman', 0, 0, E - .35); else if (name === 'galley') work('galley', 0, 0, E - .3); else if (name === 'fleet') for (const [x, z] of [[-7, -9], [7, 0], [-7, 9]]) work('galley', x, z, E - .25);
  else if (name === 'camp') { for (let r = 0; r < 3; r++) for (let k = 0; k < 5; k++) work('tent', -9 + k * 4.4, -5 + r * 4.8, .1 * noise(r, k)); for (let i = 0; i < 6; i++) figure('miles', 'guard', noise(i, 3), ['#8f3a2c', '#9a3426', '#3d281a'], -8 + i * 3.4, 7.4); }
  else if (name === 'village') for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3; add(houseShape(artModelFor('housing', i * 3 + 1, culture) ?? 'roman_house_c'), at(Math.cos(a) * 13, 0, Math.sin(a) * 10, Math.round(noise(i, 12) * 4) * E, 10), true); }
  else if (name.startsWith('city')) {
    // A town in little: its wall and gates, houses in blocks along the streets, the temple on its podium over the forum.
    const size = Number(name.slice(4)), blocks = [0, 2, 3, 4][size], step = 11, half = blocks * step * .5 + 4, terraced = ['punic', 'iberian'].includes(culture), site = (which, x, z, turn = 0, k = 10) => add(workShape(which), at(x, 0, z, turn, k), true);
    for (let j = 0; j < blocks * 2 - 1; j++) for (let i = 0; i < blocks * 2 - 1; i++) { const x = (i - blocks + 1) * step * .78, z = (j - blocks + 1) * step * .74, centre = Math.max(Math.abs(i - blocks + 1), Math.abs(j - blocks + 1)); if (!centre && size < 3 || centre < 2 && size === 3 && j === blocks - 1 || noise(i + 9, j + size) < .06 || Math.hypot(x, z / .86) > half * 1.3) continue; add(houseShape(artModelFor(noise(i, j + 40) > .92 ? 'granary' : 'housing', Math.floor(noise(i, j + 7) * 97), culture) ?? 'roman_house_c').userData.plain, at(x + (noise(i, j) - .5) * 1.6, 0, z, Math.floor(noise(j, i) * 4) * E, 9.4), true); }
    site('temple', 0, size === 3 ? -2 : 0, 0, size === 3 ? 19 : 13); if (size === 3) { site('hall', -13, 1, 0, 11); site('temple', 15, 2, 0, 12); site('hall', 27, 1, 0, 11); }
    if (size > 1 || !terraced) { const r = half * 1.42, sides = size === 1 ? 8 : 12; for (let i = 0; i < sides; i++) { const a = i / sides * Math.PI * 2, b = (i + 1) / sides * Math.PI * 2, p = [Math.cos(a) * r, Math.sin(a) * r * .86], q = [Math.cos(b) * r, Math.sin(b) * r * .86], long = Math.hypot(q[0] - p[0], q[1] - p[1]), turn = Math.atan2(q[0] - p[0], q[1] - p[1]), m = at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, turn, 10); m.scale(new THREE.Vector3(1, 1, long / 10)); add(workShape(i % (sides / 4) === 1 ? 'gatehouse' : 'curtain').userData.plain, i % (sides / 4) === 1 ? at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, turn, Math.min(10, long * .78)) : m, true); if (i % (sides / 4) === 1) for (const [x, z] of [[p[0], p[1]], [q[0], q[1]]]) { const g = at(x + ((p[0] + q[0]) / 2 - x) * .2, 0, z + ((p[1] + q[1]) / 2 - z) * .2, turn, 10); g.scale(new THREE.Vector3(1, 1, long / 24)); add(workShape('curtain').userData.plain, g, true); } site('bastion', p[0], p[1], 0, 9); } }
  }
  return out;
}
/** Light, ground and paints of all the little pictures. They last: paints thrown away after each would have their shaders made anew for the next. */
function stage(forge) {
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight('#ffe6bd', 3.6), floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .34, color: '#1c1a10' }));
  sun.castShadow = floor.receiveShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = .02; scene.add(floor, sun, sun.target, new THREE.HemisphereLight('#d7e4f0', '#7d7048', 1.9));
  return { scene, sun, floor, cloth: new THREE.MeshLambertMaterial({ vertexColors: true }), sacks: new THREE.MeshLambertMaterial({ color: '#c9b48a' }), built: houseSurface(forge) };
}
/** A picture of `name`, `high` pixels tall a metre-fitting box, with where its feet stand: { canvas, x, y, metre }. */
export function miniature(name, culture = 'italic') {
  const { renderer, forge, minis } = mapStudio(), key = `${name}/${culture}`; if (minis.has(key)) return minis.get(key);
  const { scene, cloth, sacks, built, floor, sun } = mapStudio().stage ??= stage(forge), box = new THREE.Box3(), made = scenery(name, culture), pieces = [];
  for (const [shape, matrix, work] of made) { const m = new THREE.Mesh(shape, work ? built : shape.attributes.color ? cloth : sacks); m.applyMatrix4(matrix); m.updateMatrixWorld(); m.castShadow = m.receiveShadow = true; scene.add(m); pieces.push(m); box.expandByObject(m); }
  const span = box.getSize(new THREE.Vector3()), reach = Math.max(span.x * 1.16, span.z * .72 + span.y * .69) * .56, middle = box.getCenter(new THREE.Vector3()); sun.position.set(-6, 7, 3.2).multiplyScalar(reach).add(middle); sun.target.position.copy(middle); Object.assign(sun.shadow.camera, { left: -reach * 1.4, right: reach * 1.4, top: reach * 1.4, bottom: -reach * 1.4, near: .1, far: reach * 20 }); sun.shadow.camera.updateProjectionMatrix();
  floor.scale.setScalar(reach); floor.visible = !['merchantman', 'galley', 'fleet'].includes(name);
  // The same slant as the country's own view, so that a cart stands on its road.
  const size = name.startsWith('city') ? 720 : 480, camera = new THREE.OrthographicCamera(-reach, reach, reach, -reach, .1, reach * 40); camera.position.copy(middle).add(new THREE.Vector3(0, .72, Math.sqrt(1 - .72 * .72)).multiplyScalar(reach * 15)); camera.lookAt(middle); camera.updateMatrixWorld();
  // It is drawn in a corner of the maps' own canvas: to give that another size makes a browser wait for all its drawing.
  const old = renderer.getSize(new THREE.Vector2()), side = size / renderer.getPixelRatio(); if (old.x < side || old.y < side) { old.set(Math.max(old.x, side), Math.max(old.y, side)); renderer.setSize(old.x, old.y, false); }
  renderer.setViewport(0, 0, side, side); renderer.setClearColor(0, 0); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera);
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = size; canvas.getContext('2d').drawImage(renderer.domElement, 0, renderer.domElement.height - size, size, size, 0, 0, size, size); renderer.setViewport(0, 0, old.x, old.y); renderer.shadowMap.needsUpdate = true;
  const foot = new THREE.Vector3(middle.x, 0, middle.z).project(camera), mini = { canvas, x: (foot.x + 1) / 2, y: (1 - foot.y) / 2, metre: size / (2 * reach), size };
  scene.remove(...pieces); for (const [shape] of made) shape.dispose(); minis.set(key, mini); return mini;
}
/** Draws a miniature with its feet at (x, y), `metre` units of the drawing to a metre, turned the other way if `left`. */
export function drawMiniature(c, mini, x, y, metre, left = false) {
  const k = metre / mini.metre, s = mini.size * k; c.save(); c.translate(x, y); if (left) c.scale(-1, 1); c.imageSmoothingQuality = 'high'; c.drawImage(mini.canvas, -mini.x * s, -mini.y * s, s, s); c.restore();
}
