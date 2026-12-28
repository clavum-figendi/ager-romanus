// Three at a table with four knucklebones and a heap of coins. The coins are the as of the later Republic, Janus on one side and a ship's prow
// on the other, struck smaller, and silver among them. What falls and who pays is decided in pastimes/tali.js.
import * as THREE from 'three';
import { openTable, TOP, V, clamp, smooth } from './table.js';
import { tumble, fly, boneShape, BONE } from './dice.js';

const { min, max, sin, cos, abs, sqrt, floor, PI } = Math, TAU = PI * 2, UP = V(0, 1, 0), COIN = .0165, THICK = .0031, SIZE = .0255;
const WIDE = 1.06, DEEP = .84, NUMERALS = { 1: 'I', 3: 'III', 4: 'IV', 6: 'VI' };
/** For every seat: where its coins lie, which way their rows run, where its bones fall and its cup stands; on a wide window and on a tall one. The first is the player. */
const SEATS = Object.freeze([false, true].map(tall => [
  { coins: tall ? [-.11, .335] : [-.27, .27], turn: 0, bones: [.04, .2], cup: tall ? [.17, .33] : [.29, .24] },
  { coins: tall ? [-.17, -.27] : [-.34, -.23], turn: PI, bones: [tall ? -.07 : -.15, -.1], cup: tall ? [-.2, -.12] : [-.4, -.08] },
  { coins: tall ? [.17, -.27] : [.34, -.23], turn: PI, bones: [tall ? .07 : .15, -.1], cup: tall ? [.2, -.12] : [.4, -.08] }
]));

/** Both faces of the coin as heights: a head with a wreath and two faces, and the ram and stem of a ship, each in a ring of dots. */
function mint(keep) {
  const S = 256, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = S * 2; c.height = S; g.fillStyle = '#6a6a6a'; g.fillRect(0, 0, S * 2, S); g.lineCap = g.lineJoin = 'round';
  const side = (x, draw) => { g.save(); g.translate(x + S / 2, S / 2); for (let i = 0; i < 44; i++) { const a = i / 44 * TAU; g.fillStyle = '#d8d8d8'; g.beginPath(); g.arc(cos(a) * 108, sin(a) * 108, 4.4, 0, 7); g.fill(); } g.fillStyle = g.strokeStyle = '#e6e6e6'; draw(); g.restore(); };
  side(0, () => {
    for (const e of [-1, 1]) { g.save(); g.scale(e, 1); g.beginPath(); g.moveTo(0, -66); g.quadraticCurveTo(44, -66, 50, -26); g.lineTo(66, 2); g.lineTo(52, 8); g.lineTo(56, 24); g.quadraticCurveTo(52, 52, 24, 48); g.lineTo(26, 76); g.lineTo(0, 78); g.fill(); g.strokeStyle = '#7a7a7a'; g.lineWidth = 5; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(6 + i * 8, -58 + i * i * 1.3, 9, 0, 7); g.stroke(); } g.fillStyle = '#7a7a7a'; g.beginPath(); g.arc(42, -8, 5, 0, 7); g.fill(); g.restore(); }
  });
  side(S, () => { g.beginPath(); g.moveTo(-74, -10); g.lineTo(44, -22); g.quadraticCurveTo(74, -58, 52, -74); g.lineTo(40, -62); g.quadraticCurveTo(52, -44, 26, -34); g.lineTo(-70, -28); g.closePath(); g.fill(); g.beginPath(); g.moveTo(-74, 0); g.lineTo(46, -10); g.lineTo(84, 26); g.lineTo(60, 34); g.lineTo(38, 40); g.lineTo(-74, 36); g.fill(); g.strokeStyle = '#777'; g.lineWidth = 4; for (const y of [10, 22]) { g.beginPath(); g.moveTo(-74, y); g.lineTo(50, y - 7); g.stroke(); } g.lineWidth = 9; g.strokeStyle = '#e6e6e6'; g.beginPath(); g.moveTo(-40, 66); g.lineTo(-10, 66); g.moveTo(8, 66); g.lineTo(38, 66); g.stroke(); });
  return keep(new THREE.CanvasTexture(c));
}
function coinShape(fine) {
  const g = new THREE.CylinderGeometry(1, 1, THICK / COIN, fine ? 34 : 18), { uv, normal } = g.attributes; for (let i = 0; i < uv.count; i++) { const top = normal.getY(i); if (abs(top) > .5) uv.setX(i, uv.getX(i) / 2 + (top < 0 ? .5 : 0)); else uv.setXY(i, .02, .02); } return g;
}

/** `sitters` are the two opposite, as interior-figures.js wants their looks; `purse` is how many coins each brings. */
export function createTaliScene(canvas, { quality = 1, place = {}, seed = 240, looks, faces, world, purse = 30, reduced = false }) {
  const sitters = looks.map((guise, i) => ({ ...guise, pose: 'sit', act: 'idle', x: i ? .33 : -.33, z: -DEEP / 2 - .3, turn: i ? -.34 : .34, label: '', text: '' }));
  const table = openTable(canvas, { quality, place, seed, wide: WIDE, deep: DEEP, sitters, faces, world, reduced, things: { cup: [.02, -.33], bowl: [-.02, -.2], dice: true } }), { scene, camera, random, fine, keep, cup, views, animate, wait } = table;
  let seats = SEATS[0];
  // ── Coins ──
  const count = purse * 3, relief = mint(keep), metal = new THREE.MeshStandardMaterial({ metalness: .82, roughness: .4, bumpMap: relief, bumpScale: 2.2, roughnessMap: null }), coins = new THREE.InstancedMesh(coinShape(fine), metal, count); coins.castShadow = coins.receiveShadow = true; coins.frustumCulled = false; scene.add(coins);
  const SILVER = new THREE.Color('#cfc8b8'), BRONZE = new THREE.Color('#a56a34'), list = Array.from({ length: count }, (_, i) => { coins.setColorAt(i, (random() < .34 ? BRONZE : SILVER).clone().multiplyScalar(.72 + .38 * random())); return { id: i, at: V(0, 0, 0), turn: random() * TAU, tilt: 0, lean: random() * TAU, over: random() < .5, owner: floor(i / purse) }; });
  /** The k-th coin of a seat stands in a pile of five, the piles in rows; the k-th of the heap lies where it rolled to. */
  const home = (owner, k) => {
    if (owner < 0) { const layer = floor(sqrt(k / 9)), a = k * 2.4 + layer, r = COIN * (.4 + 1.12 * sqrt(k - layer * layer * 9 + .3)) * (1 - layer * .1); return { p: V(cos(a) * r, THICK * (.55 + layer * 1.25), sin(a) * r * .86 + .035), tilt: layer ? .16 : .02 }; }
    const { coins: [x, z], turn } = seats[owner], pile = floor(k / 5), broad = seats === SEATS[1] ? 4 : 6, col = pile % broad, row = floor(pile / broad), u = (col - (broad - 1) / 2) * .0365 + (row % 2) * .014, v = row * .035; return { p: V(x + u * cos(turn), THICK * (.5 + k % 5), z + v * cos(turn)), tilt: 0 };
  };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), lean = new THREE.Quaternion(), S = V(COIN, COIN, COIN), axis = V(0, 0, 0);
  function lay() { for (const c of list) { q.setFromAxisAngle(UP, c.turn); lean.setFromAxisAngle(axis.set(cos(c.lean), 0, sin(c.lean)), c.tilt + (c.over ? PI : 0)); m4.compose(c.at, q.premultiply(lean), S); m4.elements[13] += TOP; coins.setMatrixAt(c.id, m4); } coins.instanceMatrix.needsUpdate = true; }
  let owned = [], struck = () => {};
  const arrange = () => { for (const pile of owned) pile.list.forEach((c, k) => { const { p, tilt } = home(pile.owner, k); c.at.copy(p); c.tilt = tilt; }); lay(); };
  /** Coins go over from one pile to another, one after the other. */
  async function hand(from, to, n) {
    const a = owned.find(p => p.owner === from).list, b = owned.find(p => p.owner === to).list, all = []; for (let i = 0; i < n && a.length; i++) {
      const c = a.pop(); b.push(c); const start = c.at.clone(), { p, tilt } = home(to, b.length - 1), begun = c.tilt, high = .05 + start.distanceTo(p) * .22;
      all.push((async () => { if (i) await wait(min(.09, 1.1 / n) * i); await animate(.42, t => { const e = smooth(t); c.at.lerpVectors(start, p, e); c.at.y += sin(t * PI) * high; c.tilt = begun + (tilt - begun) * e + sin(t * PI) * 2.6; }); c.at.copy(p); c.tilt = tilt; struck('coin', .5); })());
    } await Promise.all(all); lay();
  }
  // ── Bones ──
  const skin = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .4, clearcoat: .4, clearcoatRoughness: .35 }), shape = boneShape(fine ? .042 : .07), bones = Array.from({ length: 4 }, () => { const o = new THREE.Mesh(shape, skin); o.scale.setScalar(SIZE); o.castShadow = o.receiveShadow = true; o.visible = false; scene.add(o); return o; }), labels = new THREE.Group(); scene.add(labels);
  const restAt = seat => V(seats[seat].cup[0], TOP, seats[seat].cup[1]); cup.scale.setScalar(1.45);

  // ── The eye ──
  let clear = [.08, .2], focus = null; cup.position.copy(restAt(0));
  table.onFrame = tall => {
    camera.fov = tall ? 44 : 36; if (seats !== SEATS[+tall]) { seats = SEATS[+tall]; arrange(); cup.position.copy(restAt(0)); }
    const x = tall ? .245 : .4, corners = [[-x, .37], [x, .37], [-x, -.3], [x, -.3]].map(([u, v]) => V(u, TOP, v)); corners.push(V(0, TOP + (tall ? .32 : .54), -.74));
    views.board = table.fit(corners, tall ? .82 : .5, clear); views.rival = { eye: V(0, TOP + .5, tall ? 1.5 : 1), aim: V(0, TOP + .26, -.5) };
    views.bones = focus && { eye: views.board.eye.clone().lerp(V(focus.x, TOP + .42, focus.z + .3), .55), aim: views.board.aim.clone().lerp(focus, .8) };
  };
  return {
    camera, wait, get view() { return table.view === 'rival' ? 'rival' : 'board'; }, lookAt: table.lookAt, enter: table.enter, draw: table.draw, size: table.size, ease: table.ease, close: table.close, stats: table.stats, bones,
    set onStrike(fn) { struck = fn; },
    /** Lays the coins at once: `purses` by seat, and what lies in the middle. */
    set(purses, pot = 0) { let at = 0; const take = n => list.slice(at, at += n); owned = [...purses.map((n, owner) => ({ owner, list: take(n) })), { owner: -1, list: take(pot) }]; arrange(); },
    /** From a seat into the middle, or everything from the middle to a seat. */
    pay: (seat, n) => hand(seat, -1, n), take: seat => hand(-1, seat, 1e3), give: (seat, n) => hand(-1, seat, n),
    /** Whoever sits at `seat` shakes the cup and throws. */
    async throw(shown, seat) {
      const { bones: [x, z] } = seats[seat], goal = V(x, 0, z), rest = restAt(seat), from = V(goal.x + (seat === 1 ? -.17 : .17), .1, goal.z + (seat ? -.05 : .07)), base = V(0, TOP, 0), man = sitters[seat - 1]; labels.clear(); for (const b of bones) b.visible = false; if (man) man.act = 'dice';
      if (cup.position.distanceTo(rest) > .02) { const was = cup.position.clone(); await animate(.45, t => { cup.position.lerpVectors(was, rest, smooth(t)); cup.position.y += sin(t * PI) * .05; }); }
      await animate(.62, t => { const k = min(1, t * 2.4); cup.position.lerpVectors(rest, from.clone().add(base), smooth(k)); if (k === 1) { cup.position.x += sin(t * 70) * .007; cup.position.y += abs(sin(t * 58)) * .011; if (random() < .22) struck('cup', .6); } });
      focus = goal.clone().setY(TOP); table.size(); if (!reduced && table.view === 'board') table.lookAt('bones'); const lie = seat === 1 ? -1 : 1;
      await fly(tumble({ kind: BONE, from, to: goal, reach: [.1, .055], size: SIZE, shown, random }), bones, base, animate, struck, t => { cup.rotation.z = lie * min(1, t * 6) * (1 - smooth(clamp(t * 2 - 1, 0, 1))) * 1.9; }); cup.rotation.z = 0;
      shown.forEach((n, i) => { const s = new THREE.Sprite(table.sign(NUMERALS[n], n === 1 || n === 6 ? '#ffb199' : '#fff2cc')); s.position.copy(bones[i].position).add(V(0, .04, 0)); s.scale.set(.076, .038, 1); s.renderOrder = 5; labels.add(s); });
      const back = cup.position.clone(); animate(.4, t => cup.position.lerpVectors(back, rest, smooth(t))); if (man) man.act = 'idle';
    },
    /** The eye goes back from the bones to the whole table. */
    leave() { if (table.view === 'bones') table.lookAt('board'); },
    /** The bones vanish into a sleeve. */
    async hide() { labels.clear(); await animate(.25, t => { for (const b of bones) b.scale.setScalar(SIZE * (1 - t)); }); for (const b of bones) { b.visible = false; b.scale.setScalar(SIZE); } },
    act(seat, what) { if (seat) sitters[seat - 1].act = what; },
    clear(top, bottom) { clear = [top, bottom]; table.size(); },
    update(dt) { if (table.update(dt)) lay(); },
    start() { table.start(fine ? 1.7 : 1.25); }
  };
}
