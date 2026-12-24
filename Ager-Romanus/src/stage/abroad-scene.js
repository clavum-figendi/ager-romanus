// A town one has travelled to, on foot: raised from the plan in abroad.js with the builders and the tailors of that place.
import * as THREE from 'three';
import { openStage, LIGHTS, at, country, statue, paved, noise, plies, lay } from './set.js';
import { portico, curia, platform, puteal, album, pedestal, altar, booth, pillar, awning } from './furnishings.js';
import { spar, workShape } from '../works.js';
import { houseOf, madeOf } from '../domus.js';
import { temple, premises, life } from '../building-ways.js';
import { CLOTHS, bodyFor, dressFor } from '../local-life.js';
import { Poses, bodyMaterial, troop, part } from './sculpt.js';
import { headGeometry, faceMap } from '../portrait-mesh.js';
import { bodyRig, person, choreography } from './creatures.js';
import { blocks, freeAt } from '../abroad.js';

const EYE = 1.66, MOVES = ['stand', 'listen', 'sermo', 'clap', 'walk', 'contentio', 'haul'];
const seeded = seed => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const column = (b, x, z, y, r, h) => b.turned(x, y, z, [[r * 1.4, 0], [r * 1.35, .15], [r, .25], [r * .95, h * .4], [r * .8, h - .35], [r * 1.3, h - .18], [r * 1.35, h]], 'marble', 'white', b.fine ? 16 : 7);
/** Things that stand only in the one place. */
const OWN = {
  // Vesta's house: a ring of columns, a wall within, and a hole in the bronze roof for the smoke.
  vesta(b) { b.turned(0, 0, 0, [[4.4, 0], [4.4, .45], [4, .45], [4, .9], [0, .9]], 'hewn', 'tufa', b.fine ? 30 : 12); for (let i = 0; i < 14; i++) column(b, Math.sin(i / 14 * 6.283) * 3.55, Math.cos(i / 14 * 6.283) * 3.55, .9, .21, 3.7); b.turned(0, .9, 0, [[2.4, 0], [2.4, 3.7]], 'plaster', 'white', b.fine ? 26 : 10); b.turned(0, 4.6, 0, [[3.95, 0], [3.95, .4], [2.4, 1.1], [.6, 1.7], [.6, 1.95], [.4, 1.95]], 'marble', 'bronze', b.fine ? 30 : 12); },
  // The front of the record office: a high plain wall of tuff with a row of arches in it (78 BCE).
  tabularium(b) { b.box(0, 0, 0, 62, 11, 7, 'hewn', 'tufa'); for (let i = 0; i < 11; i++) { const x = -27.5 + i * 5.5; b.box(x, 11, 2.6, 1.6, 5.6, 1.8, 'hewn', 'tufa'); b.turned(x, 11, 3.7, [[.42, 0], [.36, .3], [.32, 4.4], [.5, 4.8]], 'hewn', 'white', 10); } b.box(0, 11, -2.6, 62, 6.4, 1.6, 'hewn', 'soot'); b.box(0, 16.6, .3, 63, 1.1, 7.6, 'hewn', 'white'); b.box(0, 17.7, .3, 62, 3.6, 6.4, 'plaster', 'cream'); b.gabled(0, 21.3, .3, 62, 6.4, 1.4); },
  comitium(b) { for (let i = 0; i < 4; i++) for (let k = 0; k < (b.fine ? 22 : 11); k++) { const n = b.fine ? 22 : 11, a = k / n * 6.283; if (Math.cos(a) > .82) continue; b.within(Math.sin(a) * (5.4 + i * .62), 0, Math.cos(a) * (5.4 + i * .62), a, w => w.box(0, 0, 0, 6.6 * (5.4 + i * .62) / 5.4 / n * 5.4, .22 + i * .2, .64, 'hewn', i % 2 ? 'white' : 'tufa')); } },
  column(b) { pillar(6.4)(b); for (let i = 0; i < 3; i++) for (const e of [-1, 1]) spar(b, [e * .3, 2.2 + i * 1.35, 0], [e * 1.15, 2.35 + i * 1.35, .2], .12, 'bronze'); },
  // The arch of Fabius over the Sacred Way, one opening (121 BCE).
  arch(b) { for (const e of [-1, 1]) b.box(e * 3.4, 0, 0, 2, 6, 2.6, 'hewn', 'tufa'); const n = b.fine ? 11 : 6; for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI; b.within(-Math.cos(a) * 2.75, 5.2 + Math.sin(a) * 2.75 - .3, 0, 0, w => w.box(0, 0, 0, 1.1, .9, 2.5, 'hewn', 'white')); } b.box(0, 8.1, 0, 9.4, 1.5, 2.8, 'hewn', 'tufa'); b.box(0, 9.6, 0, 9.9, .3, 3.2, 'hewn', 'white'); },
  quay(b) { b.box(-.4, -2.4, 0, 1.6, 2.42, 220, 'hewn', 'tufa'); for (let i = -9; i < 10; i++) { b.box(-.35, 0, i * 7.2, .5, .75, .5, 'hewn', 'white'); b.box(-2.2, -.7, i * 14.4 + 4, 2.4, .14, 1.4, 'wood', 'pale', { grain: 1, under: true }); } },
  // Two legs, a pulley and a windlass (Vitruvius 10.2).
  crane(b) { for (const x of [-1.5, 1.5]) spar(b, [x, 0, 0], [0, 7.6, 2.6], .14, 'oak'); spar(b, [-1.1, 1.3, .45], [1.1, 1.3, .45], .16, 'pale'); spar(b, [0, 7.4, 2.6], [0, 1.8, 3.2], .025, 'straw'); spar(b, [0, 7.6, 2.6], [0, .2, -4.4], .03, 'straw'); b.box(0, 1, 3.2, 1, .8, 1, 'linen', 'mud'); },
  pharos(b) { b.box(0, 0, 0, 34, 7, 34, 'hewn', 'white'); b.box(0, 7, 0, 17, 58, 17, 'hewn', 'white', { slope: .08 }); b.box(0, 65, 0, 15.5, 1.4, 15.5, 'hewn', 'tufa'); b.turned(0, 66.4, 0, [[5.4, 0], [4.8, 27], [5.4, 27.6]], 'hewn', 'white', 8); b.turned(0, 94, 0, [[3.1, 0], [2.8, 8], [3.4, 8.4], [0, 11]], 'hewn', 'white', 14); },
  wares: load => b => { if (load === 0) for (let i = 0; i < 11; i++) b.jar(-1.5 + (i % 6) * .56, 0, Math.floor(i / 6) * .55 - .2, 1.05, i % 3 ? 'clay' : 'rose'); else if (load === 1) for (let i = 0; i < 9; i++) b.turned(-1.2 + (i % 5) * .62, i > 4 ? .5 : 0, i > 4 ? .15 : -.1 + (i % 2) * .4, [[.26, 0], [.35, .2], [.32, .46], [.12, .6], [.14, .7]], 'linen', ['cream', 'pale', 'mud'][i % 3], 9); else { for (let i = 0; i < 5; i++) b.within(-1.3 + i * .66, 0, (i % 2) * .5, i, w => w.box(0, 0, 0, .8, .6, .6, 'wood', i % 2 ? 'oak' : 'pale', { grain: 1 })); b.box(.1, .6, .2, .9, .5, .6, 'linen', 'ochre'); } }
};

export function createAbroadScene(canvas, plan, { quality = 1, place = {}, seed = 240, crowd = 1, reduced = false } = {}) {
  const light = plan.kind === 'rome' ? { ...LIGHTS.forum, sun: [-.6, .55, .42] } : plan.kind === 'port' ? { ...LIGHTS.games, sun: [-.62, .5, .5] } : { ...LIGHTS.forum, sun: [.6, .55, .5] }, stage = openStage(canvas, light, quality, place), { scene, camera, ways, look, manner } = stage, { culture } = manner, cloths = CLOTHS[culture], random = seeded(seed), hues = cloths[0].concat(cloths[1]);
  scene.fog.near = 90;
  const [px, pz, half, deep] = plan.paved, floor = paved(stage, px, pz, half, deep, plan.kind === 'port'), ground = plan.quay === undefined ? new THREE.CircleGeometry(182, 64).rotateX(-Math.PI / 2) : new THREE.PlaneGeometry(200, 400, 8, 16).rotateX(-Math.PI / 2).translate(plan.quay + 100, 0, 0), land = new THREE.Mesh(ground, floor); land.receiveShadow = true; scene.add(land);
  if (plan.quay === undefined) country(stage, place, light, quality, 178);
  else {
    country(stage, { ...place, sea: true }, light, quality, 190);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(420, 700).rotateX(-Math.PI / 2).translate(plan.quay - 210, -1.05, 0), new THREE.MeshStandardMaterial({ color: new THREE.Color('#2f6f8c').multiply(new THREE.Color(...look.sea)), roughness: .16, metalness: .12 })), clock = { value: 0 }; stage.tide = clock;
    water.material.onBeforeCompile = s => { s.uniforms.clock = clock; s.vertexShader = 'varying vec3 off;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\noff=position;'); s.fragmentShader = noise + 'varying vec3 off;uniform float clock;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', 'vec2 o=off.xz;float near=1.-smoothstep(30.,190.,length(vViewPosition));vec3 rip=vec3(fbm(o*.7+clock*.22)-.47,0.,fbm(o.yx*.7-clock*.19+4.)-.47)*.5*near+vec3(vn(o*3.1+clock*.6)-.5,0.,vn(o.yx*3.1-clock*.5)-.5)*.16*near;normal=normalize(normal+(viewMatrix*vec4(rip,0.)).xyz);diffuseColor.rgb*=.8+.4*fbm(o*.05);'); };
    water.receiveShadow = true; scene.add(water);
  }
  // ── Buildings ──
  const flat = culture === 'punic' || ways.cover.flat > 5, shafts = { hellenic: 'doric', punic: 'pier', gallic: 'post' }[culture] ?? (ways.core === 'daub' ? 'post' : 'tuscan'), dado = ways.dados.some(Boolean) ? 'red' : null;
  const lots = new Map(), raise = (key, shape, m, own, far = false) => { key += far; if (!lots.has(key)) lots.set(key, { shape, far, places: [] }); lots.get(key).places.push([m, own]); }, drawn = (key, draw, p, style = {}, own = life(Math.round(p.x * 7 + p.z), 1, 100, .8)) => raise(key, () => madeOf(draw, { arch: ways.arch, seed: 3, ...style }), at(p.x, p.y ?? 0, p.z, p.turn, p.size ?? 1), own);
  const houses = [], honours = [];
  for (const p of plan.pieces) {
    if (p.kind === 'house') houses.push([p.x, p.z, p.turn, p.level]);
    else if (p.kind === 'temple') raise('t' + JSON.stringify(p.style), () => workShape('temple', { arch: ways.arch, ...p.style }), at(p.x, p.y ?? 0, p.z, p.turn, p.size), life(Math.round(p.x), 1, 100, 1));
    else if (p.kind === 'shrine') { const god = temple(ways, culture, p.seed); raise(god.key, () => workShape(god.name, god.style), at(p.x, 0, p.z, p.turn, p.size), life(p.seed, 1, 100, 1)); }
    else if (p.kind === 'store') { const s = premises(ways, 'granary', p.seed); raise(s.key, () => houseOf(s.kind, s.style, s.seed), at(p.x, 0, p.z, p.turn, p.size), life(p.seed, 2)); }
    else if (p.kind === 'hall') raise('hall', () => workShape('hall'), at(p.x, 0, p.z, p.turn, p.size), life(4, 1, 100, 1));
    else if (p.kind === 'gate') { const stuff = { stuff: ways.foot === 'polygon' ? 'polygon' : 'stone' }; raise('gatehouse', () => workShape('gatehouse', stuff), at(p.x, 0, p.z, Math.PI / 2), life(2, 2)); for (const e of [-1, 1]) for (let i = 0; i < 9; i++) raise('curtain', () => workShape('curtain', stuff), at(p.x + e * (11.4 + i * 10), 0, p.z, -Math.PI / 2), life(i + 5, 2)); }
    else if (p.kind === 'portico') drawn('portico' + p.long + p.storeys, portico, p, { shafts, flat, dado, length: p.long, storeys: p.storeys });
    else if (p.kind === 'curia') drawn('curia', curia, p, { flat }); else if (p.kind === 'rostra') drawn('rostra', b => { platform(1.7, true)(b); for (let i = 0; i < 6; i++) { spar(b, [-3 + i * 1.2, .95, -.4], [-3 + i * 1.2, .75, .55], .13, 'bronze'); b.box(-3 + i * 1.2, .5, .35, .1, .62, .4, 'marble', 'bronze'); } }, p);
    else if (p.kind === 'honour') { drawn('pedestal', pedestal, p); honours.push([['toga', 'himation', 'legionary', 'toga', 'palla'][p.who % 5], ['sermo', 'contentio', 'stand', 'acclaim', 'listen'][p.who % 5], p.x, 1.55, 1.15, p.z, p.turn]); }
    else if (p.kind === 'booth') drawn('booth' + p.trade + (Math.round(p.z) % cloths.length), booth(cloths[Math.abs(Math.round(p.z)) % cloths.length], p.trade), p);
    else if (p.kind === 'ship') raise('ship' + p.big + p.sail % 4 + !!p.under, () => workShape(p.big ? 'merchantman' : 'coaster', p.big ? { furled: !p.under } : { furled: !p.under, sheet: ['cream', 'pale', 'red', 'ochre'][p.sail % 4], band: ['red', 'ochre', 'blue', 'green'][p.sail % 4], prow: culture === 'punic' ? 'horse' : culture === 'hellenic' ? 'eyes' : 'plain' }), at(p.x, -1.1, p.z, p.turn, 1), life(p.sail, 2), Math.abs(p.x) > 60);
    else if (p.kind === 'hill') { const g = new THREE.CylinderGeometry(24, 38, 16, 40, 5), v = g.attributes.position; for (let i = 0; i < v.count; i++) { const k = Math.sin(v.getX(i) * .7 + v.getY(i)) * Math.cos(v.getZ(i) * .6) * .9; if (Math.hypot(v.getX(i), v.getZ(i)) > 20) v.setXYZ(i, v.getX(i) * (1 + k * .04), v.getY(i), v.getZ(i) * (1 + k * .04)); } g.computeVertexNormals(); const rock = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#8b7a58', roughness: 1, onBeforeCompile: s => { s.uniforms.forge = stage.forge; s.vertexShader = 'varying vec3 h;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nh=position;'); s.fragmentShader = noise + plies + 'varying vec3 h;\n' + s.fragmentShader.replace('#include <map_fragment>', `vec2 f=vec2(atan(h.x,h.z)*24.,h.y);Ply crag=${lay('tuff', 'f*.45')},sod=${lay('grass', 'h.xz')};float green=smoothstep(.42,.6,fbm(f*.16)+.12*vn(f*1.7));diffuseColor.rgb=mix(vec3(.36,.27,.17)*crag.tone*(.75+.5*fbm(f*.3)),vec3(.16,.19,.06)*sod.tone,green*.85);`); } })); rock.position.set(p.x, 7.7, p.z); rock.castShadow = rock.receiveShadow = true; scene.add(rock); }
    else if (p.kind === 'wares') drawn('wares' + p.load, OWN.wares(p.load), p); else if (p.kind === 'altar') drawn('altar', altar, p); else if (p.kind === 'puteal') drawn('puteal', puteal, p); else if (p.kind === 'album') drawn('album', album, p); else if (OWN[p.kind]) drawn(p.kind, OWN[p.kind], p);
  }
  for (const { shape, far, places } of lots.values()) stage.raise(shape(), places, { far });
  stage.houses(houses); if (honours.length) scene.add(statue(honours, quality)); if (plan.kind === 'port') stage.make(awning(9, 5, 3.4, hues), 24, 0, 9, Math.PI / 2);
  const warm = look.trees.cypress > .05 || look.trees.olive > .05, green = plan.kind === 'rome' ? [['cypress', -34, 60], ['cypress', 34, 64], [null, -48, 42], [null, 46, 40], ['pine', -52, -60], ['pine', 52, -62], [null, -58, -84], [null, 8, -92]] : plan.kind === 'port' ? [[null, 36, 40], [warm ? 'olive' : 'oak', 5, -29], [warm ? 'cypress' : 'poplar', 23, -36], [warm ? 'cypress' : 'poplar', 5, -36], [null, 36, -24]] : [[null, -34, 34], [null, 34, 30], [warm ? 'cypress' : 'poplar', -9, -30], [warm ? 'cypress' : 'poplar', 9, -30], [warm ? 'olive' : 'oak', -13, -24], [null, 32, -26], [null, -33, -24]];
  stage.plant(green.map(([kind, x, z], i) => [kind, x, 0, z, 7 + i % 4 * 1.6]));
  // ── People ──
  const walls = blocks(plan), [x0, x1, z0, z1] = plan.bounds, free = (x, z) => freeAt(plan, walls, x, z), clear = (a, b, c, d) => { const n = Math.ceil(Math.hypot(c - a, d - b) / 1.2); for (let i = 1; i <= n; i++) if (!free(a + (c - a) * i / n, b + (d - b) * i / n)) return false; return true; };
  const spot = () => { for (let i = 0; i < 60; i++) { const x = x0 + random() * (x1 - x0), z = z0 + random() * (z1 - z0); if (free(x, z) && Math.hypot(x - plan.start[0], z - plan.start[1]) > 4) return [x, z]; } return [...plan.start]; };
  const moves = choreography(MOVES), poses = new Poses(bodyRig(), moves.rows); moves.fill(poses); const skin = bodyMaterial(poses), souls = [], by = new Map(), join = (role, rest) => { const seed = Math.floor(random() * 8192), kind = bodyFor(manner, role, seed), s = { kind, seed, woman: role === 'woman', old: role !== 'child' && random() < .2, at: random(), size: (role === 'child' ? .66 : .95) + random() * .08, ...rest }; if (!by.has(kind)) by.set(kind, []); by.get(kind).push(s); souls.push(s); }, role = () => { const r = random(); return r < .3 ? 'woman' : r < (plan.kind === 'rome' ? .62 : .42) ? 'citizen' : r < .5 ? 'child' : 'man'; };
  const heads = Math.round([46, 100, 160][quality] * crowd * (plan.kind === 'rome' ? 1.35 : 1));
  for (let left = heads * .45; left > 0;) { const [x, z] = spot(), n = 2 + Math.floor(random() * 3); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + random() * .5, gx = x + Math.sin(a) * .75, gz = z + Math.cos(a) * .75; join(role(), { x: gx, z: gz, turn: a + Math.PI, clip: ['sermo', 'listen', 'stand', 'contentio'][(i + n) % 4] }); } left -= n; }
  for (const p of plan.pieces) if (p.kind === 'booth') { join('man', { x: p.x - Math.sin(p.turn) * .9, z: p.z - Math.cos(p.turn) * .9, turn: p.turn, clip: 'sermo' }); if (random() < .8) join(role(), { x: p.x + Math.sin(p.turn) * 1.4, z: p.z + Math.cos(p.turn) * 1.4, turn: p.turn + Math.PI, clip: 'listen' }); } else if (p.kind === 'wares' && random() < .7) join('man', { x: p.x + 1.6, z: p.z + .5, turn: -1.8, clip: 'haul' });
  for (let i = 0; i < heads * .55; i++) { const [x, z] = spot(); join(role(), { x, z, turn: 0, clip: 'walk', pace: 1 + random() * .5, goal: null }); }
  const shapeCell = [.057, .044, .034][quality], shapes = [], faces = Array.from({ length: 6 }, () => []);
  for (const [kind, list] of by) { const shape = person(kind, shapeCell, true); shapes.push(shape); const mesh = troop(shape, skin, list.length);
    list.forEach((s, i) => { const wear = dressFor(manner, kind, s.seed), look = (s.woman ? 3 : 0) + (s.old ? 2 : s.seed % 2); s.parts = [[mesh, i], [null, faces[look].length]]; faces[look].push([s, wear[3]]); mesh.userData.dress(i, wear[0], wear[1], s.old ? '#8d8378' : wear[2], wear[3]); }); scene.add(mesh); }
  for (const s of shapes) s.dispose();
  const paint = bodyMaterial(poses, { map: faceMap(), roughness: .72, cloth: false }); paint.material.color.setScalar(1.35);
  faces.forEach((list, look) => { if (!list.length) return; const g = headGeometry(look, quality > 1), uv = g.attributes.uv, head = part(g, 2, ['#ffffff', 4], new THREE.Matrix4().makeTranslation(0, 1.553, .005)); head.setAttribute('uv', uv); const mesh = troop(head, paint, list.length); list.forEach(([s, tone], i) => { s.parts[1][0] = mesh; mesh.userData.dress(i, '#ffffff', '#ffffff', '#ffffff', tone); }); scene.add(mesh); });
  const stand = s => { const m = at(s.x, 0, s.z, s.turn, s.size); for (const [mesh, i] of s.parts) { mesh.setMatrixAt(i, m); mesh.instanceMatrix.needsUpdate = true; } }; souls.forEach(stand);
  // ── The visitor ──
  const me = { x: plan.start[0], z: plan.start[1], heading: plan.kind === 'port' ? .25 : 0, pitch: .02, bob: 0, going: 0 }; let time = 0;
  /** `ahead` and `turn` from the keys, -1 to 1. */
  function walk(dt, ahead, turn, aside = 0) {
    me.heading -= turn * dt * 1.7; me.going += ((ahead || aside ? 1 : 0) - me.going) * Math.min(1, dt * 8); if (!ahead && !aside) return;
    const s = 3.3 * dt / Math.max(1, Math.hypot(ahead, aside)), dx = (-Math.sin(me.heading) * ahead + Math.cos(me.heading) * aside) * s, dz = (-Math.cos(me.heading) * ahead - Math.sin(me.heading) * aside) * s;
    if (free(me.x + dx, me.z + dz)) { me.x += dx; me.z += dz; } else if (free(me.x + dx, me.z)) me.x += dx; else if (free(me.x, me.z + dz)) me.z += dz; me.bob += s;
  }
  function look_(dx, dy) { me.heading -= dx * .0042; me.pitch = Math.max(-.7, Math.min(.9, me.pitch - dy * .0036)); }
  function update(dt) {
    time += dt; if (stage.tide) stage.tide.value = reduced ? 0 : time;
    for (const s of souls) {
      s.at = (s.at + dt * (s.clip === 'walk' ? s.pace * .85 : .3)) % 1;
      if (s.clip === 'walk') {
        if (!s.goal) { for (let i = 0; i < 8 && !s.goal; i++) { const g = spot(); if (clear(s.x, s.z, ...g)) s.goal = g; } if (!s.goal) continue; }
        const dx = s.goal[0] - s.x, dz = s.goal[1] - s.z, far = Math.hypot(dx, dz), mx = s.x - me.x, mz = s.z - me.z, close = Math.hypot(mx, mz); if (far < .5) { s.goal = null; continue; }
        const give = close < 1.5 ? (1.5 - close) / Math.max(.2, close) : 0, step = s.pace * dt; s.x += dx / far * step + mx * give * dt * 2; s.z += dz / far * step + mz * give * dt * 2; const want = Math.atan2(dx, dz); s.turn += Math.atan2(Math.sin(want - s.turn), Math.cos(want - s.turn)) * Math.min(1, dt * 5);
        stand(s);
      }
      const row = moves.row(s.clip, reduced ? .2 : s.at); for (const [mesh, i] of s.parts) { mesh.userData.rows.setX(i, row); mesh.userData.rows.needsUpdate = true; }
    }
    camera.position.set(me.x, EYE + (reduced ? 0 : Math.sin(me.bob * 4.4) * .025 * me.going), me.z); camera.rotation.set(me.pitch, me.heading, 0, 'YXZ'); stage.follow(me.x - Math.sin(me.heading) * 14, me.z - Math.cos(me.heading) * 14);
  }
  stage.size();
  return { me, walk, look: look_, update, camera, draw: () => stage.draw(reduced ? 0 : time), size: stage.size, ease: stage.ease, close: stage.close, folk: souls.length, stats: () => ({ ...stage.renderer.info.render }) };
}
