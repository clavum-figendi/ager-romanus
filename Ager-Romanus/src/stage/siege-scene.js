// The wall on the day of an attack, from the wall-walk behind the parapet: the field below with the raiders coming over it, two places
// where their ladders go up, and the gate they mean to break. What happens is decided in siege-model.js.
import * as THREE from 'three';
import { openStage, LIGHTS, at, country, many, paved, Dust } from './set.js';
import { spar } from '../works.js';
import { bodyFor, dressFor } from '../local-life.js';
import { Poses, bodyMaterial, troop } from './sculpt.js';
import { bodyRig, person, choreography } from './creatures.js';
import { raiseTown } from './town-seen.js';
import { LANES as ALONG, GATE } from '../siege-model.js';

/** Seen from inside the wall, the right hand lies towards -x. */
const LANES = ALONG.map(x => -x);

const WALK = 5.1, EDGE = .55, HALF = 38, MOVES = ['stand', 'listen', 'guard', 'march', 'strike', 'haul', 'cheer', 'walk', 'contentio', 'fist'];
/** The wall between two towers, with its walk, its battlements and the gate in the middle; the field lies at +z. */
const curtain = stuff => b => {
  for (const e of [-1, 1]) b.box(e * (HALF / 2 + 1.05), 0, -.9, HALF - 2.1, WALK, 2.9, stuff, 'tufa');
  // The gate: a barrel of cut stone and two leaves of oak with iron on them.
  b.box(0, 3.35, -.9, 4.4, WALK - 3.35, 3.1, 'hewn', 'tufa'); for (const e of [-1, 1]) b.box(e * 1.95, 0, .3, .55, 3.6, .75, 'hewn', 'white'); b.box(0, 3.2, .45, 4.6, .55, .6, 'hewn', 'white');
  for (const e of [-1, 1]) { b.box(e * .82, 0, -.1, 1.6, 3.25, .16, 'wood', 'oak', { grain: 1 }); for (const y of [.5, 1.6, 2.7]) b.box(e * .82, y, 0, 1.55, .14, .04, 'marble', 'soot'); }
  // The walk of planks behind, and the merlons.
  b.box(0, WALK, -1.35, HALF * 2, .12, 2.1, 'wood', 'pale', { grain: 1 }); b.box(0, WALK, .22, HALF * 2, .62, .55, 'hewn', 'tufa');
  for (let x = -HALF + .8; x < HALF; x += 2.35) { b.box(x, WALK + .62, .22, 1.15, 1.02, .55, 'hewn', 'white'); b.box(x, WALK + 1.64, .22, 1.25, .1, .68, 'hewn', 'tufa'); }
  for (let x = -HALF + 4; x < HALF; x += 7.8) { b.box(x, 0, -3.2, .3, WALK, .3, 'wood', 'oak'); spar(b, [x, WALK - 1.2, -3.2], [x, WALK, -2.2], .07); }
};
const tower = stuff => b => { b.box(0, 0, -.6, 7, 8.6, 6.4, stuff, 'tufa'); b.box(0, 8.6, -.6, 7.4, .3, 6.8, 'hewn', 'white'); for (let i = 0; i < 4; i++) for (const [x, z] of [[-3 + i * 2, 2.6], [-3 + i * 2, -3.8]]) b.box(x, 8.9, z, 1.1, 1, .5, 'hewn', 'tufa'); for (const x of [-1.6, 1.6]) b.box(x, 5.6, 2.62, .3, 1.2, .05, 'wood', 'soot'); };
const ladder = b => { for (const x of [-.32, .32]) spar(b, [x, 0, 0], [x, 6.6, 0], .06, 'pale'); for (let i = 1; i < 15; i++) spar(b, [-.32, i * .44, 0], [.32, i * .44, 0], .03, 'oak'); };
const beam = b => { spar(b, [0, 0, 0], [0, 0, 6.4], .27, 'oak'); b.within(0, 0, 0, 0, w => w.box(0, -.3, -.15, .62, .62, .5, 'marble', 'soot')); };
/** Stones heaped along the walk, jars of water, a rack of javelins. */
const stores = b => { for (let i = 0; i < 16; i++) b.within(-1 + (i % 5) * .42 + (i > 9 ? .2 : 0), WALK + .12 + (i > 9 ? .3 : 0), -1.7 + Math.floor(i % 10 / 5) * .36, i * 1.3, w => w.box(0, 0, 0, .34, .3, .3, 'rubble', i % 3 ? 'tufa' : 'white')); b.jar(1.6, WALK + .12, -1.8, .8); b.jar(2, WALK + .12, -1.6, .7); for (let i = 0; i < 7; i++) spar(b, [2.7 + i * .13, WALK + .12, -1.9], [2.75 + i * .13, WALK + 1.75, -1.55], .018, 'pale'); };

export function createSiegeScene(canvas, siege, { quality = 1, place = {}, town = null, foe = 'brigand', reduced = false } = {}) {
  const light = { ...LIGHTS.forum, sun: [.62, .5, -.55], north: 0 }, stage = openStage(canvas, light, quality, place), { scene, camera, manner } = stage, stuff = stage.ways.foot === 'polygon' ? 'polygon' : 'stone';
  scene.fog.near = 70;
  // The road to the gate is trodden; the rest is grass and thorn, cleared a bowshot out.
  const field = new THREE.Mesh(new THREE.CircleGeometry(185, 64).rotateX(-Math.PI / 2), paved(stage, 0, 60, 2.6, 60, true)); field.receiveShadow = true; scene.add(field); country(stage, place, light, quality, 178);
  stage.make(curtain(stuff)); for (const e of [-1, 1]) stage.make(tower(stuff), e * (HALF + 2.6)); for (const x of LANES) stage.make(stores, x - 3.2, 0, 0);
  // Behind: the player's own houses where there are any, else some of the place.
  if (town) raiseTown({ ...stage, raise: (shape, places, o) => stage.raise(shape, places.map(([m, own]) => [at(0, 0, 52).multiply(m), own]), { ...o, far: true }) }, { ...town, pieces: town.pieces.filter(p => !p.wall && p.z < -62) }, manner.culture);
  else stage.houses(Array.from({ length: 24 }, (_, i) => [-44 + (i % 8) * 12.5, -14 - Math.floor(i / 8) * 12, i % 4 * Math.PI / 2, 1 + i % 3]));
  const thorn = Array.from({ length: 46 }, (_, i) => { const a = (i * .618 % 1 - .5) * 2.6, r = 24 + (i * .37 % 1) * 90; return ['bush', Math.sin(a) * r, 0, Math.cos(a) * r, 1.3]; }); stage.plant([...thorn, ...Array.from({ length: 16 }, (_, i) => [null, -90 + i * 12, 0, 74 + (i * .7 % 1) * 40, 8])]);
  // ── Ladders and the ram ──
  const ladders = LANES.map((x, i) => i === GATE ? null : stage.make(ladder, x, 0, 6)), ram = stage.make(beam, 0, 1.05, 12);
  // ── People ──
  const moves = choreography(MOVES), poses = new Poses(bodyRig(), moves.rows); moves.fill(poses);
  const skin = bodyMaterial(poses), kindOf = new Map(), cell = [.075, .052, .036][quality], batch = (list, close) => {
    const by = new Map(); for (const p of list) { if (!by.has(p.kind)) by.set(p.kind, []); by.get(p.kind).push(p); }
    for (const [kind, mine] of by) { const key = kind + close; if (!kindOf.has(key)) kindOf.set(key, person(kind, close ? cell * .8 : cell)); const mesh = troop(kindOf.get(key), skin, mine.length); mine.forEach((p, i) => { p.mesh = mesh; p.i = i; mesh.userData.dress(i, ...dressFor(manner, kind, p.seed)); }); scene.add(mesh); }
    return list;
  };
  const foes = batch(siege.foes.map(f => ({ f, seed: f.id * 13 + 7, kind: bodyFor(manner, 'warrior', f.id * 13 + 7, foe), at: f.id * .37 % 1, fall: 0, turn: Math.PI })), false);
  const watch = batch(LANES.flatMap((x, lane) => Array.from({ length: [6, 8, 9][quality] }, (_, i) => ({ lane, seed: lane * 31 + i * 7, kind: bodyFor(manner, i % 5 === 4 ? 'man' : 'soldier', lane * 31 + i * 7), x: x - 6 + i * (12 / 8) + (i % 2) * .3, z: -.55 - (i % 3 === 2 ? .8 : 0), at: i * .23 % 1 }))), true);
  const [chief] = batch([{ seed: 3, kind: manner.year <= 107 ? 'legionary' : 'miles', at: 0 }], true); chief.mesh.userData.dress(0, '#8f2a20', '#a33323', '#2a1c14');
  // ── What is thrown ──
  const shaft = new THREE.CylinderGeometry(.018, .018, 1.5, 5).rotateX(Math.PI / 2), wood = new THREE.MeshStandardMaterial({ color: '#8a6a42', roughness: .9 }), javelins = many(shaft, wood, Array.from({ length: 40 }, () => [at(0, -50, 0)])), blocks = many(new THREE.DodecahedronGeometry(.24, 0), new THREE.MeshStandardMaterial({ color: '#8d8674', roughness: 1 }), Array.from({ length: 24 }, () => [at(0, -50, 0)]));
  javelins.frustumCulled = blocks.frustumCulled = false; const flights = []; let shot = 0, stone = 0;
  const throwAt = (mesh, n, from, to, time, high) => flights.push({ mesh, n, from: new THREE.Vector3(...from), to: new THREE.Vector3(...to), t: 0, time, high });
  const dust = new Dust([60, 120, 200][quality], '#c9b08a'); scene.add(dust.mesh);

  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), wantEye = new THREE.Vector3(), wantAim = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  let time = 0, first = true, shake = 0; const act = LANES.map(() => ({ clip: null, until: 0 }));
  const put = (p, x, y, z, turn, clip, fall = 0) => { m.compose(v.set(x, y, z), q.setFromEuler(e.set(-fall * 1.5, turn, 0, 'YXZ')), one); p.mesh.setMatrixAt(p.i, m); p.mesh.instanceMatrix.needsUpdate = true; p.mesh.userData.rows.setX(p.i, moves.row(clip, reduced ? .2 : p.at)); p.mesh.userData.rows.needsUpdate = true; };
  /** What the rules report, made visible. */
  function show(ev) {
    const x = LANES[ev.lane] ?? 0;
    if (ev.kind === 'volley') { act[ev.lane] = { clip: 'strike', until: time + 1.1 }; for (let i = 0; i < 9; i++) throwAt(javelins, shot = (shot + 1) % 40, [x - 5 + i * 1.2, WALK + 1.9, .1], [x - 6 + i * 1.5 + Math.sin(i * 7) * 1.5, .3, 5 + (i * 5.3 % 17)], .75 + i * .03, 1.6); }
    else if (ev.kind === 'stones') { act[ev.lane] = { clip: 'haul', until: time + 1 }; for (let i = 0; i < 5; i++) throwAt(blocks, stone = (stone + 1) % 24, [x - 2 + i, WALK + 1.4, .7], [x - 2.4 + i * 1.2, .15, 1.6 + i % 2], .75, .25); }
    else if (ev.kind === 'shove' || ev.kind === 'reserve') act[ev.lane] = { clip: ev.kind === 'shove' ? 'haul' : 'cheer', until: time + 1.6 };
    else if (ev.kind === 'ram') { shake = Math.max(shake, .5 - Math.abs(siege.x) * .015); for (let i = 0; i < 5; i++) dust.puff((Math.random() - .5) * 3, 1 + Math.random() * 2, .9, (Math.random() - .5) * 2, .8, 1.4, .8); }
    else if (ev.kind === 'breach') { shake = 1; for (let i = 0; i < 16; i++) dust.puff(x + (Math.random() - .5) * 5, WALK * Math.random(), .8, (Math.random() - .5) * 3, 1.6, 1, 1.3); }
    else if (ev.kind === 'dead') { const f = foes[ev.foe].f; dust.puff(f.lane === null ? 0 : LANES[f.lane] + f.aside * .4, .3, Math.max(1.5, f.z), 0, .6, .4, .8); }
  }
  function update(dt) {
    time += dt; shake = Math.max(0, shake - dt * 1.4);
    siege.lanes.forEach((lane, i) => {
      if (i === GATE) { const k = lane.ladder, hit = Math.max(0, Math.sin(Math.min(1, Math.max(0, 1.7 - lane.next) / .5) * Math.PI)) * (k >= 1 ? 1 : 0); ram.setMatrixAt(0, at(0, 1.05, 13 - k * 11.6 - hit * .55).multiply(METRE)); ram.instanceMatrix.needsUpdate = true; ram.computeBoundingSphere(); return; }
      // Raised from the ground foot first, then leaning on the parapet; thrown off, it goes over backwards.
      const k = lane.ladder, tilt = Math.PI / 2 - k * (Math.PI / 2 - .3); m.compose(v.set(LANES[i] + .4, .1 + (1 - k) * .9, 2.3 + (1 - k) * 2), q.setFromEuler(e.set(-tilt, Math.PI, 0, 'YXZ')), one); ladders[i].setMatrixAt(0, m.clone().multiply(METRE)); ladders[i].instanceMatrix.needsUpdate = true; ladders[i].computeBoundingSphere();
    });
    for (const p of foes) {
      const { f } = p, lane = LANES[f.lane]; p.at = (p.at + dt * (f.state === 'come' || f.state === 'flee' ? 1.25 : .8)) % 1;
      if (f.state === 'gone' || f.state === 'wait' && f.wave) { put(p, 0, -60, 0, 0, 'stand'); continue; }
      const squeeze = Math.min(1, .35 + f.z / 26), x = lane + f.aside * squeeze + (f.lane === GATE ? 0 : .2);
      if (f.state === 'dead') { p.fall = Math.min(1, p.fall + dt * 2.4); const from = p.last ?? [x, 0, f.z], y = Math.max(.12, from[1] - (f.at * f.at) * 9); put(p, from[0], y, Math.max(from[2], from[1] > 1 ? 1.9 : 0), Math.PI, 'stand', p.fall); continue; }
      let y = 0, z = f.z, turn = Math.PI, clip = f.state === 'come' ? 'march' : 'guard';
      if (f.state === 'climb') { const k = Math.min(1, f.at / 2.4); y = k * WALK; z = 2.2 - k * 1.5; clip = 'haul'; p.last = [lane + .4, y, z]; put(p, lane + .4, y, z, turn, clip); continue; }
      if (f.state === 'top') { y = WALK + .12; z = -.95; turn = f.id % 2 ? Math.PI / 2 : -Math.PI / 2; clip = 'strike'; put(p, lane + .4 + (f.id % 4 - 1.5) * .9, y, z, turn, clip); p.last = [lane + .4, y, z]; continue; }
      if (f.state === 'foot' && f.lane === GATE && siege.lanes[GATE].ladder > .3) { const side = f.id % 2 ? 1 : -1; z = 3.2 + (f.id % 6) * .8; put(p, side * .85, 0, z, turn, 'haul'); p.last = [side * .85, 0, z]; continue; }
      if (f.state === 'foot') clip = f.id % 5 === 0 ? 'fist' : 'guard'; if (f.state === 'flee') { turn = 0; clip = 'walk'; }
      p.last = [x, y, z]; put(p, x, y, z, turn, clip);
    }
    for (const p of watch) {
      const lane = siege.lanes[p.lane], a = act[p.lane], fight = siege.foes.some(f => f.lane === p.lane && f.state === 'top'), clip = siege.fled ? 'cheer' : a.until > time ? a.clip : fight ? 'strike' : p.i % 3 ? 'guard' : 'listen', lost = lane.hold < 100 * (p.i % 8) / 11;
      p.at = (p.at + dt * (clip === 'strike' ? 1.2 : .45)) % 1; put(p, p.x, lost ? -40 : WALK + .12, p.z, fight ? (p.x > LANES[p.lane] ? -Math.PI / 2 : Math.PI / 2) : 0, clip);
    }
    chief.at = (chief.at + dt * (Math.abs(siege.vx) > .6 ? 1.6 : .4)) % 1; put(chief, -siege.x, WALK + .12, -1.75, Math.abs(siege.vx) > .6 ? -Math.sign(siege.vx) * Math.PI / 2 : 0, siege.fled ? 'cheer' : Math.abs(siege.vx) > .6 ? 'walk' : act.some(a => a.until > time) ? 'contentio' : 'stand');
    for (let i = flights.length - 1; i >= 0; i--) {
      const f = flights[i]; f.t += dt / f.time; const k = Math.min(1, f.t), y = f.from.y + (f.to.y - f.from.y) * k * k + f.high * Math.sin(Math.PI * k) * .7; v.set(f.from.x + (f.to.x - f.from.x) * k, y, f.from.z + (f.to.z - f.from.z) * k);
      m.compose(v, q.setFromEuler(e.set(f.mesh === javelins ? -.35 + k * 1.1 : k * 9, Math.atan2(f.to.x - f.from.x, f.to.z - f.from.z), 0, 'YXZ')), one); f.mesh.setMatrixAt(f.n, m); f.mesh.instanceMatrix.needsUpdate = true; if (k >= 1) flights.splice(i, 1);
    }
    dust.update(dt);
    const tall = Math.max(0, 1 - camera.aspect), sway = reduced ? 0 : Math.sin(time * .3) * .1, jolt = reduced ? 0 : shake * .12;
    wantEye.set(-siege.x * .94 + 5 + sway, WALK + 5.4 + tall * 2, -2.9 - tall * 3); wantAim.set(-siege.x * 1.02 - 1.4, 1.2 - tall * .5, 5);
    const k = first ? 1 : 1 - Math.exp(-dt * 4.5); first = false; eye.lerp(wantEye, k); aim.lerp(wantAim, k); camera.position.copy(eye); camera.position.x += Math.sin(time * 71) * jolt; camera.position.y += Math.sin(time * 83) * jolt; camera.lookAt(aim); stage.follow(eye.x, 8);
  }
  stage.size();
  return { update, show, camera, draw: () => stage.draw(reduced ? 0 : time), size: stage.size, ease: stage.ease, close: stage.close, stats: () => ({ ...stage.renderer.info.render }) };
}
const METRE = new THREE.Matrix4().makeScale(10, 10, 10);
