// Two hands over a table, by day or in the dark. The other man's forearm and your own are of a finer make than the rest of a body (hands.js).
import * as THREE from 'three';
import { openTable, TOP, V, LIGHT, smooth } from './table.js';
import { handShape, handRig, handPose, showing, FOREARM } from './hands.js';
import { Poses, bodyMaterial, troop, cast, limb, sculpt } from './sculpt.js';

const { min, max, sin, cos, exp, PI } = Math, WIDE = .86, DEEP = .62, BEAT = .34, FIST = [0, 0, 0, 0, 0], TONE = '#f2dfd2';
/** Under the moon, with a lamp that has to be sent for. */
const NIGHT = Object.freeze({ ...LIGHT, colour: '#86a8f2', power: 1.7, sky: '#1a2f66', low: '#25355f', ground: '#0a0d18', haze: '#101830', fill: .3 });
/** Where the elbow of the plain body is, and how the finer arm lies along it: hanging, with the palm to the back. */
const PIVOT = V(-.352, 1.227, 0), HANG = new THREE.Matrix4().makeTranslation(PIVOT).multiply(new THREE.Matrix4().makeRotationZ(-.62)).multiply(new THREE.Matrix4().makeBasis(V(1, 0, 0), V(0, 0, 1), V(0, -1, 0))).multiply(new THREE.Matrix4().makeTranslation(0, 0, FOREARM));

/** `looks` is who sits opposite, as interior-figures.js wants him; `dark` plays at night. */
export function createMicareScene(canvas, { quality = 1, place = {}, seed = 240, looks, faces, world, dark = false, reduced = false }) {
  const poses = new Poses(handRig(), 2), skin = bodyMaterial(poses, { cloth: false, roughness: .62 }), shape = handShape(quality ? .0032 : .0046), arm = (row, tone) => { const m = troop(shape, skin, 1); m.userData.rows.setX(0, row); m.userData.dress(0, '#ffffff', '#ffffff', '#ffffff', tone); return m; };
  // How far each hand is through its swing, and how its fingers stand.
  const his = { up: 0, open: [...FIST] }, mine = { up: 0, open: [...FIST] };
  const sitter = {
    ...looks, pose: 'sit', act: 'idle', x: .04, z: -DEEP / 2 - .27, turn: 0, label: '', text: '',
    arm: tone => { const m = arm(1, tone), hung = new THREE.Group(); m.setMatrixAt(0, HANG); hung.add(m); return hung; },
    // The upper arm comes forward and the forearm stands up, palm to whoever looks; at rest the fist waits before the chest.
    moves: u => { const k = his.up, s = 1 - k; return { 1: [.07 + .05 * k + .015 * sin(u * .9), -.05 * k, 0], 2: [.1 * s + .05, 0, 0], 3: [-.35, 0, .08], 4: [-1.05, .45, 0], 5: [-.28 - .62 * k, 0, .1 + .05 * k], 6: [-2.1 + .62 * k, 0, .12 * s] }; }
  };
  const table = openTable(canvas, { quality, place, seed, wide: WIDE, deep: DEEP, sitters: [sitter], faces, world, reduced, light: dark ? NIGHT : LIGHT, things: { cup: [.31, -.17], bowl: [-.3, -.16], lamp: [.27, .1] } }), { scene, camera, views, animate, wait, keep } = table;
  for (const x of [shape, poses.texture, skin.material, skin.depth]) keep(x);
  const own = arm(0, TONE); own.matrixAutoUpdate = false; scene.add(own);
  // Your upper arm in its sleeve, from the elbow back to a shoulder that is out of the picture.
  const upper = new THREE.Mesh(keep(cast(sculpt([limb([0, 0, 0], [0, 0, .5], .0385, .055, 0, ['#c58f68', 4], { flat: 1.1 }), limb([0, .004, .1], [0, 0, .5], .062, .085, 0, ['#ffffff', 1], { k: .01, fold: (x, y, z) => .004 * sin(Math.atan2(x, y) * 9 + z * 14) + max(0, .085 + .006 * sin(Math.atan2(x, y) * 5) - z) })], quality ? .007 : .011), handRig(), {}, '#b9a98c', '#ffffff', '#ffffff', TONE)), keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }))); upper.castShadow = upper.receiveShadow = true; scene.add(upper);
  // ── The lamp ──
  const flame = new THREE.PointLight('#ffb765', 0, 4, 1.6), tongue = new THREE.Mesh(keep(new THREE.SphereGeometry(.0065, 10, 8).scale(1, 2.1, 1)), keep(new THREE.MeshBasicMaterial({ color: '#ffe2a0', toneMapped: false }))); tongue.visible = false; let lit = 0, wanted = 0; if (dark) { flame.position.set(-.04, TOP + .3, .3); tongue.position.set(.226, TOP + .034, .152); scene.add(flame, tongue); }

  // ── The eye ──
  let clear = [.08, .2], upright = false, struck = () => {}, life = 0;
  table.onFrame = tall => {
    upright = tall; camera.fov = tall ? 48 : 36; const x = tall ? .2 : .3, corners = [V(-x, TOP + .1, .12), V(x, TOP + .1, .12), V(0, TOP + .56, -.55), V(0, TOP + .02, .22)];
    views.board = table.fit(corners, .2, clear, TOP + .26); views.rival = { eye: V(.12, TOP + .5, tall ? 1.35 : .95), aim: V(.02, TOP + .32, -.45) };
  };
  const X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0), elbow = V(0, 0, 0), m4 = new THREE.Matrix4(), aim = V(0, 0, 0);
  /** Your own arm comes in from below on the right, the back of the hand towards you. */
  function reach() {
    const k = mine.up, a = -.35 + 1.4 * k; Z.set(-.16, sin(a), -cos(a)).normalize(); elbow.set(upright ? .17 : .215, TOP + .01 + .05 * k, .4 - .06 * k); X.set(-1, 0, 0); Y.crossVectors(Z, X).normalize(); X.crossVectors(Y, Z); aim.copy(elbow).addScaledVector(Z, FOREARM); m4.makeBasis(X, Y, Z).setPosition(aim); own.matrix.copy(m4); own.matrixWorldNeedsUpdate = true; upper.position.copy(elbow); upper.lookAt(elbow.x + .07, elbow.y - .02, elbow.z + 1);
  }
  const spread = (hand, to, t, from) => { hand.open = from.map((a, i) => a + (to[i] - a) * smooth(min(1, max(0, t * 1.25 - i * .05)))); };
  return {
    camera, wait, get view() { return table.view; }, lookAt: table.lookAt, enter: table.enter, draw: table.draw, size: table.size, ease: table.ease, close: table.close, stats: table.stats,
    set onStrike(fn) { struck = fn; },
    /** Two swings with the fist, and on the third the fingers fly out. In the dark his stay closed to the eye until a lamp comes. */
    async flash(a, b) {
      const beats = reduced ? 1 : 3; let last = -1;
      await animate(BEAT * beats, t => { const at = t * beats, n = min(beats - 1, Math.floor(at)), u = at - n, up = n < beats - 1 ? .5 + .5 * cos(u * 2 * PI) : smooth(min(1, u * 1.6)); his.up = mine.up = n ? up : max(his.up, up * min(1, u * 3)); if (n !== last) { last = n; struck('swing', n === beats - 1 ? 1 : .5); } if (n === beats - 1) { spread(mine, showing(a), u * 1.7 - .35, FIST); if (!dark) spread(his, showing(b), u * 1.7 - .35, FIST); } });
      his.up = mine.up = 1; mine.open = showing(a); if (!dark) his.open = showing(b);
    },
    /** The lamp is brought, and his fingers can be seen. */
    async lamp(b) { wanted = 1; await animate(.5, t => spread(his, showing(b), t, FIST)); },
    /** Both draw back their hands. */
    async rest() { wanted = 0; const a = mine.open, b = his.open, k = his.up; await animate(.3, t => { const e = smooth(t); his.up = mine.up = k * (1 - e); mine.open = a.map(v => v * (1 - min(1, e * 1.6))); his.open = b.map(v => v * (1 - min(1, e * 1.6))); }); },
    act(what) { if (what === 'rejoice') sitter.was ??= sitter.moves; sitter.moves = what === 'rejoice' ? undefined : sitter.was ?? sitter.moves; sitter.act = what; },
    clear(top, bottom) { clear = [top, bottom]; table.size(); },
    update(dt) {
      life += dt; lit += (wanted - lit) * (1 - exp(-dt * 9)); if (dark) { const waver = 1 + .08 * sin(life * 17) + .06 * sin(life * 41); flame.intensity = lit * .8 * waver; tongue.visible = lit > .05; tongue.scale.setScalar(max(.05, lit) * (.9 + .12 * waver)); }
      poses.set(0, handPose(mine.open, life)); poses.set(1, handPose(his.open, life + 2)); reach(); table.update(dt);
    },
    start() { table.start(quality ? 1.5 : 1.05); }
  };
}
