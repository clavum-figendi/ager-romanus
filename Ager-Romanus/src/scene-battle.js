// The fight on the town's own ground: every man of combat.js as a body, at the place and about the business the rules give him, with
// the javelins in the air, the ladders on the wall, the leaves of the gates and what is left on the ground for days afterwards.
// The same field is seen from above and from the street. Presentation only.
import * as THREE from 'three';
import { Poses, bodyMaterial, troop } from './stage/sculpt.js';
import { bodyRig, person, choreography } from './stage/creatures.js';
import { Dust } from './stage/set.js';
import { ADULT_HEIGHT } from './scene-scale.js';
import { bodyFor, dressFor, mannersOf } from './local-life.js';
import { wallPieces } from './town-circuit.js';
import { fightOf, placeOf } from './battle.js';
import { cultureOf } from './military-picture.js';

const MOVES = ['stand', 'listen', 'guard', 'march', 'run', 'strike', 'hurl', 'climb', 'haul', 'cheer', 'fallen', 'sit'], WALK_HEIGHT = .58, SHOWN = 4, TELLS = 6, METRE = ADULT_HEIGHT / 1.78, CORPSE = '#5b1712';
const hash = n => { n = Math.imul(n ^ (n >>> 15), 2246822507); return ((n ^ (n >>> 13)) >>> 0) / 4294967296; };
const plank = new THREE.BoxGeometry(1, 1, 1), shaft = new THREE.CylinderGeometry(.5, .5, 1, 5).rotateX(Math.PI / 2);

export function createBattlefield(host) {
  const group = new THREE.Group(); group.name = 'battlefield'; host.scene.add(group);
  const moves = choreography(MOVES), poses = new Poses(bodyRig(), moves.rows); moves.fill(poses);
  const skin = bodyMaterial(poses); skin.material.allowOverride = false;
  const timber = new THREE.MeshStandardMaterial({ color: '#6d5030', roughness: .95 }), char = new THREE.MeshStandardMaterial({ color: '#2b241f', roughness: 1 }), linen = new THREE.MeshStandardMaterial({ color: '#c9b892', roughness: .95, side: THREE.DoubleSide }), gore = new THREE.MeshStandardMaterial({ color: CORPSE, roughness: .55, transparent: true, opacity: .72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const boxes = (material, count, shape = plank) => { const mesh = new THREE.InstancedMesh(shape, material, count); mesh.count = 0; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(mesh); return mesh; };
  const wood = boxes(timber, 900), burnt = boxes(char, 200), darts = boxes(timber, 160, shaft), tents = boxes(linen, 24, new THREE.ConeGeometry(.5, 1, 4, 1, true).rotateY(Math.PI / 4)), stains = boxes(gore, 120, new THREE.CircleGeometry(.5, 14).rotateX(-Math.PI / 2)); stains.castShadow = false;
  const dust = new Dust(260, '#a99572', .07); group.add(dust.mesh);
  const shapes = new Map(), batches = new Map(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), local = new THREE.Matrix4();
  let world = null, manner = null, live = null, cast = [], seen = new WeakMap(), gates = [], still = '', time = 0, flights = [], camp = null, wasTick = -1;
  const ground = (x, z) => host.ground(x, z), lay = (mesh, x, y, z, turn, sx, sy, sz, pitch = 0, roll = 0) => { if (mesh.count >= mesh.instanceMatrix.count) return; mesh.setMatrixAt(mesh.count++, m.compose(v.set(x, y, z), q.setFromEuler(e.set(pitch, turn, roll, 'YXZ')), s.set(sx, sy, sz))); mesh.instanceMatrix.needsUpdate = true; };

  /** One batch for each kind of body and closeness, made when first needed. */
  const batchOf = (kind, fine) => { const key = `${kind}/${fine}`; let mesh = batches.get(key); if (!mesh) { const low = host.budget === 'economy', cell = fine ? low ? .06 : .034 : low ? .12 : .085; shapes.set(key, person(kind, cell)); mesh = troop(shapes.get(key), skin, fine ? 36 : 260); mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(mesh); batches.set(key, mesh); } return mesh; };
  const looksOf = a => { let it = seen.get(a); if (!it) { const n = a.id * 13 + 7, warrior = a.side === 'foe', militia = a.arms === 'militia', kind = bodyFor(manner, warrior ? 'warrior' : militia && a.id % 5 < 2 ? 'man' : 'soldier', n, a.culture); seen.set(a, it = { kind, wear: dressFor(manner, kind, n), at: hash(n), size: .95 + .1 * hash(n + 3), x: a.x, y: a.y, turn: Math.atan2(a.fx, a.fy), h: 0, down: 0 }); } return it; };
  const show = (a, look, x, y, z, turn, clip, phase, near, size, lie = 0) => {
    const mesh = batchOf(look.kind, near && batchOf(look.kind, true).count < 36), i = mesh.count; if (i >= mesh.instanceMatrix.count) return;
    m.compose(v.set(x, y, z), q.setFromEuler(e.set(-lie * 1.52, turn, 0, 'YXZ')), s.setScalar(METRE * look.size * size)); mesh.setMatrixAt(i, m); mesh.userData.rows.setX(i, moves.row(clip, phase)); mesh.userData.dress(i, ...look.wear); mesh.count++;
  };
  /** The world as it stands between fights: the enemy gathering, his camp, the dead and the broken gates. */
  function setWorld(w) {
    world = w; if (!w?.battles || !w.map) { group.visible = !!live; cast = []; still = ''; return; }
    const b = w.battles, t = w.settlement.world.threats[0], left = t ? t.arrives - w.day : 99, key = `${w.map.width}/${left <= SHOWN ? `${t.id}:${t.prepared}:${left <= 1}` : ''}/${b.camp?.day}:${b.camp?.men}:${b.camp?.captives}/${b.last && w.day - b.last.day < TELLS ? b.last.day : ''}/${b.gates.map(g => g.gate)}/${w.geography?.placeId}`;
    if (key === still) return; still = key; manner = mannersOf(w); seen = new WeakMap(); camp = null; if (live) return;
    gates = wallPieces(w.map, { towers: false, place: placeOf(w) }).filter(p => p.kind === 'gate').map(p => ({ x: p.x, z: p.y, turn: p.turn })); cast = [];
    const idle = (id, x, y, side, arms, culture, clip) => cast.push({ id, x, y, fx: Math.round(hash(id) * 200 - 100), fy: Math.round(hash(id + 9) * 200 - 100), side, arms, culture, state: clip, still: true });
    if (t && left <= SHOWN && t.prepared !== 'tribute') { const f = fightOf(w, t), culture = cultureOf(w, t); for (const a of f.men) if (a.side === 'foe') cast.push({ ...a, culture, still: true, state: a.id % 4 ? 'guard' : 'sit' }); else if (left <= 1 || a.group === 'sally') cast.push({ ...a, still: true, state: 'guard' }); }
    if (b.camp) {
      const c = b.camp, culture = c.kind === 'raiders' ? cultureOf(w, c) : 'brigand'; camp = { x: c.x / 100, z: c.y / 100, tents: Math.max(2, Math.ceil(c.men / 8)) };
      for (let i = 0; i < c.men; i++) { const r = 45 + hash(i + 40) * 90, a = hash(i + 80) * 6.283; idle(i + 1, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, 'foe', c.kind, culture, i % 3 ? 'sit' : 'guard'); }
      for (let i = 0; i < c.captives; i++) idle(700 + i, c.x + (i % 4) * 8 - 12, c.y + Math.floor(i / 4) * 8, 'bound', 'militia', null, 'sit');
    }
    const l = b.last; if (l && w.day - l.day < TELLS) for (const [i, [x, y, foe]] of l.fallen.entries()) cast.push({ id: 900 + i, x, y, fx: Math.round(hash(i) * 200 - 100), fy: Math.round(hash(i + 5) * 200 - 100), side: foe ? 'foe' : 'town', arms: foe ? l.kind : 'militia', culture: 'brigand', state: 'dead', still: true });
    group.visible = cast.length > 0 || gates.length > 0 || !!camp;
  }
  /** Takes up a fight that is being played; null puts the standing picture back. */
  function play(session) { live = session; seen = new WeakMap(); flights = []; wasTick = -1; dust.life.fill(0); if (session) { manner = mannersOf(world); group.visible = true; } else { still = ''; setWorld(world); } }

  function react(f) {
    for (const ev of f.events.splice(0)) {
      if (ev.kind === 'throw') { const a = f.men[ev.id], up = a.up ? WALL() : 0; flights.push({ x: a.x / 100, z: a.y / 100, y: ground(a.x / 100, a.y / 100) + up + .16, tx: ev.x / 100 + hash(f.tick * 31 + a.id) * .12 - .06, tz: ev.y / 100 + hash(f.tick * 17 + a.id) * .12 - .06, t: 0, stuck: 0 }); if (flights.length > 150) flights.shift(); }
      else if (ev.kind === 'gate') for (let i = 0; i < 26; i++) dust.puff(ev.x / 100 + (Math.random() - .5) * .8, ground(ev.x / 100, ev.y / 100) + Math.random() * .5, ev.y / 100 + (Math.random() - .5) * .8, (Math.random() - .5) * .3, .12, (Math.random() - .5) * .3, .35);
      else if (ev.kind === 'hack' || ev.kind === 'thrown' || ev.kind === 'dead') { const p = ev.kind === 'hack' ? f.ground.gates[ev.gate] : ev.kind === 'dead' ? f.men[ev.id] : ev; for (let i = 0; i < 3; i++) dust.puff(p.x / 100 + (Math.random() - .5) * .15, ground(p.x / 100, p.y / 100) + .06, p.y / 100 + (Math.random() - .5) * .15, 0, .05, 0, .12); }
      live.hear?.(ev);
    }
  }
  const WALL = () => world.geography?.placeId === 'placentia' ? .24 : WALK_HEIGHT;
  function update(dt, eye, above) {
    if (!group.visible || !world?.map) return; time += dt;
    for (const mesh of batches.values()) mesh.count = 0; for (const mesh of [wood, burnt, darts, tents, stains]) mesh.count = 0;
    const f = live?.fight, k = f ? live.between : 1, people = f ? f.men : cast, size = above ? Math.min(2.1, Math.max(1, above / 7)) : 1;
    if (f) { react(f); if (f.tick !== wasTick) { wasTick = f.tick; for (const a of f.men) { const it = looksOf(a); it.px = it.nx ?? a.x; it.py = it.ny ?? a.y; it.nx = a.x; it.ny = a.y; } } }
    for (const a of people) {
      if (a.state === 'gone') continue; const it = looksOf(a), x = (f ? it.px + (it.nx - it.px) * k : a.x) / 100, z = (f ? it.py + (it.ny - it.py) * k : a.y) / 100;
      const lying = a.state === 'dead' || a.state === 'hurt'; it.down = lying ? Math.min(1, a.still ? 1 : it.down + dt * 2.6) : 0;
      const climbing = a.state === 'ladder' && a.wait > 0, high = lying ? 0 : climbing ? WALL() * Math.min(1, a.wait / 17) : a.up ? WALL() : 0; it.h += (high - it.h) * Math.min(1, dt * 9);
      if (a.still) it.h = high;
      const want = Math.atan2(a.fx, a.fy); let d = want - it.turn; d -= Math.round(d / 6.2832) * 6.2832; it.turn += a.still ? d : d * Math.min(1, dt * 8);
      const fast = a.moved && f && Math.hypot(it.nx - it.px, it.ny - it.py) > 9.5, clip = lying ? 'fallen' : climbing ? 'climb' : a.still ? a.state === 'sleep' ? 'sit' : a.state : a.state === 'sleep' ? 'sit' : a.state === 'hack' ? 'strike' : a.state === 'loot' ? 'haul' : a.hit && !a.moved ? a.rest > 6 ? 'hurl' : 'strike' : a.moved ? fast ? 'run' : 'march' : f?.over && a.side === 'town' && f.rout.foe ? 'cheer' : 'guard';
      it.at += dt * (clip === 'run' ? 1.7 : clip === 'march' ? 1.15 : clip === 'strike' ? 1.5 : clip === 'hurl' ? 1.9 : .42);
      const near = Math.hypot(x - eye.x, z - eye.z, (above ? 0 : ground(x, z) + it.h) - (above ? 0 : eye.y)) < (above ? 2.2 : 1.7), y = ground(x, z) + it.h + (lying ? .02 * it.down : 0);
      show(a, it, x, y, z, it.turn, clip, it.at, near, size, it.down);
      if (it.down > .95 && a.state === 'dead') lay(stains, x, ground(x, z) + .006, z, it.turn, .13 * size, 1, .1 * size);
      if (a.load && !lying) lay(a.load[0] === 'captives' ? wood : tents, x - Math.sin(it.turn) * .03, y + .115 * size, z - Math.cos(it.turn) * .03, it.turn, .04 * size, .05 * size, .035 * size);
      if (fast && Math.random() < dt * .4) dust.puff(x, y + .01, z, 0, .015, 0, .04 * size);
    }
    // Leaves of the gates: barred while the enemy is about, wide open on other days, splintered on the ground once they are broken.
    const broken = new Set(f ? f.breaches : world.battles?.gates.map(g => g.gate) ?? []);
    if (world.battles) for (const [i, g] of gates.entries()) {
      const y = ground(g.x, g.z), c = Math.cos(g.turn), n = Math.sin(g.turn), at = f?.ground.gates[i], along = (d, o) => [g.x + n * d + c * o, g.z + c * d - n * o];
      if (broken.has(i)) { for (let j = 0; j < 9; j++) { const [x, z] = along((hash(i * 9 + j) - .5) * .7, (hash(i * 5 + j) - .5) * .55); lay(j % 3 ? wood : burnt, x, y + .02 + hash(j) * .03, z, hash(i + j * 7) * 6, .035, .02, .2 + hash(j + 3) * .16, (hash(j + 11) - .5) * .5); } continue; }
      const shut = at ? !at.open : cast.some(a => a.side === 'foe' && a.state !== 'dead' && a.still) && !camp, jolt = at && at.hold > 0 && f.men.some(a => a.state === 'hack' && a.goal === i) ? Math.sin(time * 31) * .012 : 0;
      for (const e of [-1, 1]) if (shut) { const [x, z] = along(e * .125, jolt); lay(wood, x, y + .2, z, g.turn, .03, .4, .245); } else { const [x, z] = along(e * .25, -.13); lay(wood, x, y + .2, z, g.turn + Math.PI / 2, .03, .4, .24); }
    }
    if (f) for (const l of f.ladders) { const x0 = l.fx / 100, z0 = l.fy / 100, dx = l.x / 100 - x0, dz = l.y / 100 - z0, len = Math.hypot(dx, dz) || .1, rise = l.up ? WALL() + .06 : .05, long = l.up ? Math.hypot(len, rise) : .62, turn = Math.atan2(dx, dz), y = ground(x0, z0), tilt = -Math.atan2(rise, len); for (const o of [-.03, .03]) lay(wood, x0 + dx / 2 + Math.cos(turn) * o, y + rise / 2, z0 + dz / 2 - Math.sin(turn) * o, turn, .009, .009, long, tilt); for (let j = 1; j < 10; j++) lay(wood, x0 + dx * j / 10, y + rise * j / 10, z0 + dz * j / 10, turn, .06, .006, .006); }
    if (camp) for (let i = 0; i < camp.tents; i++) { const a = i / camp.tents * 6.283, x = camp.x + Math.cos(a) * .95, z = camp.z + Math.sin(a) * .95; lay(tents, x, ground(x, z) + .1, z, a, .4, .2, .3); }
    for (const p of flights) {
      if (p.t < 1) p.t = Math.min(1, p.t + dt * 2.1); else p.stuck += dt; const x = p.x + (p.tx - p.x) * p.t, z = p.z + (p.tz - p.z) * p.t, end = ground(p.tx, p.tz) + .03, y = p.y + (end - p.y) * p.t + Math.sin(Math.PI * p.t) * .32, slope = Math.cos(Math.PI * p.t) * .9;
      lay(darts, x, y, z, Math.atan2(p.tx - p.x, p.tz - p.z), .0035 * size, .0035 * size, .14 * size, p.t < 1 ? -slope : .95);
    }
    flights = flights.filter(p => p.stuck < 40); dust.update(dt);
    for (const mesh of batches.values()) { mesh.visible = mesh.count > 0; if (mesh.visible) { mesh.instanceMatrix.needsUpdate = mesh.userData.rows.needsUpdate = true; for (const n of ['wearA', 'wearB', 'wearC', 'wearD']) mesh.geometry.attributes[n].needsUpdate = true; } }
    for (const mesh of [wood, burnt, darts, tents, stains]) mesh.visible = mesh.count > 0;
  }
  return { group, setWorld, play, update, get live() { return live; }, get counts() { return { men: cast.length, drawn: [...batches.values()].reduce((n, b) => n + b.count, 0) }; },
    dispose() { host.scene.remove(group); for (const b of batches.values()) { b.geometry.dispose(); b.dispose(); } for (const g of shapes.values()) g.dispose(); for (const mesh of [wood, burnt, darts, tents, stains]) mesh.dispose(); for (const x of [timber, char, linen, gore, skin.material, skin.depth, dust.mesh.material]) x.dispose(); dust.mesh.geometry.dispose(); poses.texture.dispose(); } };
}
