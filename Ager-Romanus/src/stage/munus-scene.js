// A show of gladiators in a forum of the Republic: sand on the paving, a rope, plank benches put up for the day (Livy 1.35; Vitruvius 5.1.1–2), and
// on the platform the heirs in dark wool among men who wear the faces of the dead (Polybius 6.53). Who strikes whom is decided in
// pastimes/duel.js; here two bodies are made to do it.
import * as THREE from 'three';
import { paintedSquare } from './contio-scene.js';
import { at, Dust, noise, plies, lay } from './set.js';
import { benches, tribunal, awning } from './furnishings.js';
import { createFighters, BLADES } from './fighters.js';
import { createCrowd } from './crowd.js';
import { Poses, bodyMaterial, troop, part, placed, weld } from './sculpt.js';
import { bodyRig, person, CLIPS } from './creatures.js';
import { madeOf } from '../domus.js';
import { CLOTHS } from '../local-life.js';
import { RING, gap, phase, windOf } from '../pastimes/duel.js';

const { min, max, sin, cos, exp, hypot, atan2, sqrt, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => max(a, min(b, v)), smooth = t => t * t * (3 - 2 * t), CZ = 11, ROPE = RING + 1.05;

// ── How they stand and what they do ──
/** A stance: `sa`, `sw` where the shield is and which way it faces; `ba`, `bw` the same of the blade; `p`, `c` the turns of hips and chest; `h` how the head hangs; `d` how deep he stands, `l` how far he has lunged. */
const stance = (o, base) => ({ ...base, ...o });
const READY = { sa: [.13, 1.13, .4], sw: [.06, .02, 1], ba: [-.31, 1.03, .05], bw: [.1, .2, 1], p: [.05, -.5, 0], c: [.08, -.15, 0], h: [.04, 0, 0], d: [.055], l: [0] };
const SHARED = {
  ready: READY, guard: stance({ sa: [.05, 1.22, .47], sw: [0, .12, 1], ba: [-.36, 1.02, -.06], p: [.1, -.55, 0], c: [.16, -.1, 0], h: [.12, 0, 0], d: [.12] }, READY),
  brace: stance({ sa: [.2, 1.1, .2], sw: [0, .05, 1], p: [-.04, -.8, 0], c: [.02, -.15, 0], d: [.12] }, READY), shove: stance({ sa: [.03, 1.22, .66], sw: [-.05, .06, 1], ba: [-.42, 1.0, -.12], p: [.2, -.75, 0], c: [.24, -.2, 0], d: [.15], l: [.3] }, READY),
  reel: stance({ sa: [.5, 1.06, .16], sw: [.85, .2, .5], ba: [-.56, 1.2, -.02], bw: [-.5, .5, .6], p: [-.14, -.3, .04], c: [-.24, .15, -.06], h: [-.1, .2, 0], d: [.09], l: [-.1] }, READY),
  mend: stance({ sa: [.44, .95, .08], sw: [.95, .05, .3], ba: [-.16, .56, .34], bw: [.12, -.5, .85], p: [.3, -.2, 0], c: [.5, .1, 0], h: [.62, 0, 0], d: [.24] }, READY),
  yield: stance({ sa: [.32, 1.32, .12], sw: [0, 0, 1], ba: [-.4, .5, .2], bw: [.12, -.34, 1], p: [.08, -.1, 0], c: [.2, .05, .04], h: [.38, 0, 0], d: [.44] }, READY),
  won: stance({ sa: [.44, 1.0, .1], sw: [.8, 0, .6], ba: [-.3, 1.9, .06], bw: [.02, 1, .12], p: [0, -.15, 0], c: [-.08, 0, 0], h: [-.16, .15, 0], d: [.02] }, READY),
  salute: stance({ sa: [.4, 1.0, .16], sw: [.75, 0, .65], ba: [-.16, 1.46, .3], bw: [0, 1, .06], p: [0, -.1, 0], c: [0, 0, 0], h: [0, 0, 0], d: [.015] }, READY)
};
const HITS = { p: [.14, .02, 0], c: [.18, .42, 0], h: [.1, -.1, 0], sa: [.36, 1.08, .24], sw: [.55, 0, .85], d: [.12], l: [.3] }, BACK = { p: [0, -.72, 0], c: [-.02, -.38, 0], d: [.08] };
/** For every kind the blow and the heavy blow, as stances to pass through: drawn back, on the way, arrived. */
const BLOWS = {
  samnis: [[{ ba: [-.38, 1.16, -.28], bw: [.08, -.02, 1] }, null, { ba: [-.02, 1.22, .74], bw: [.05, -.04, 1] }], [{ ba: [-.3, 1.72, -.2], bw: [.06, -.22, 1] }, { ba: [-.2, 1.66, .3], bw: [.05, -.25, 1] }, { ba: [.0, 1.38, .76], bw: [0, -.3, 1] }]],
  gallus: [[{ ba: [-.42, 1.66, -.16], bw: [-.4, .9, -.42] }, { ba: [-.24, 1.6, .44], bw: [0, .55, .85] }, { ba: [.14, 1.04, .62], bw: [.62, -.42, .75] }], [{ ba: [-.16, 1.92, -.18], bw: [0, .35, -1] }, { ba: [-.1, 1.86, .4], bw: [.02, .7, .7] }, { ba: [.02, 1.02, .68], bw: [.05, -.5, .88] }]],
  thraex: [[{ ba: [-.52, 1.34, -.08], bw: [-.78, .45, .3] }, { ba: [-.32, 1.32, .46], bw: [-.2, .2, 1] }, { ba: [.1, 1.2, .62], bw: [.85, -.05, .5] }], [{ ba: [-.34, 1.8, -.1], bw: [-.3, .85, -.35] }, { ba: [-.22, 1.72, .42], bw: [0, .4, .9] }, { ba: [.06, 1.22, .7], bw: [.3, -.6, .8] }]]
};
for (const pair of Object.values(BLOWS)) for (const [i, [a, b, c]] of pair.entries()) { const drawn = stance({ ...BACK, ...a }, READY), done = stance({ ...HITS, ...c, ...i ? { l: [.36], d: [.15] } : {} }, READY); pair[i] = [drawn, b ? stance({ ...HITS, ...b, c: [.06, .1, 0], l: [.2] }, READY) : null, done]; }
const mix = (a, b, t) => { const o = {}; for (const k in a) o[k] = a[k].map((v, i) => v + (b[k][i] - v) * t); return o; };
/** What he is doing at this moment. The blow is on its way in the last third of the drawing back, and arrives when it counts. */
function doing(f, d) {
  const now = phase(f), u = now === 'wind' ? clamp(f.t / windOf(f)) : 1;
  if (f.act === 'strike') {
    const [a, b, c] = BLOWS[f.arms][+f.heavy]; if (now === 'wind') { if (u < .64) return mix(READY, a, smooth(u / .64)); const w = ((u - .64) / .36) ** 1.4; return b ? w < .5 ? mix(a, b, w * 2) : mix(b, c, w * 2 - 1) : mix(a, c, w); }
    return now === 'hit' ? c : mix(c, READY, smooth(clamp((f.t - windOf(f) - .16) / .32)));
  }
  if (f.act === 'shove') return now === 'wind' ? mix(SHARED.brace, SHARED.shove, clamp((u - .6) / .4)) : now === 'hit' ? SHARED.shove : mix(SHARED.shove, READY, smooth(clamp((f.t - windOf(f) - .15) / .3)));
  if (f.act === 'reel') return mix(SHARED.reel, READY, smooth(clamp(f.t / f.stun * 1.6 - .8))); if (f.act === 'mend') return SHARED.mend; if (f.act === 'yield') return SHARED.yield; if (f.act === 'won') return f.t < .7 ? READY : SHARED.won;
  return d.count > 0 ? d.count > .7 ? SHARED.salute : READY : f.shield ? SHARED.guard : READY;
}
const LEG = .835, UPRIGHT = V(0, 1, 0);

export function createMunusScene(canvas, { seed = 240, quality = 1, place = {}, reduced = false }) {
  const stage = paintedSquare(canvas, { seed, quality, place }), { scene, camera, manner } = stage, cloths = CLOTHS[manner.culture], hues = cloths.flat(), random = (s => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; })(seed + 5);
  // ── The sand, and what feet leave in it ──
  const SPAN = 2 * (ROPE + .9), sheet = document.createElement('canvas'), pen = sheet.getContext('2d'); sheet.width = sheet.height = 1024; pen.fillStyle = '#808080'; pen.fillRect(0, 0, 1024, 1024); const marks = new THREE.CanvasTexture(sheet); let marked = 0, dirty = false;
  const sand = new THREE.MeshStandardMaterial({ roughness: .96, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
  sand.onBeforeCompile = s => {
    s.uniforms.marks = { value: marks }; s.uniforms.forge = stage.forge; s.vertexShader = 'varying vec3 on;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\non=position;');
    s.fragmentShader = `${noise}${plies}varying vec3 on;uniform sampler2D marks;\n` + s.fragmentShader.replace('#include <map_fragment>', `vec2 p=on.xz;float r=length(p),near=1.-smoothstep(3.,12.,length(vViewPosition));Ply a=${lay('earth', 'p*2.6')};float cut=texture2D(marks,p/${SPAN.toFixed(2)}+.5).r-.5;
      vec3 tone=mix(vec3(.60,.455,.275),vec3(.74,.585,.37),fbm(p*.7)*.9+vn(p*5.)*.3);tone*=mix(vec3(1.),a.tone,.28);tone*=1.+cut*1.3;tone*=1.+.2*near*(vn(p*90.)-.5)+.1*near*(vn(p*31.)-.5);diffuseColor.rgb=tone;
      diffuseColor.a=1.-smoothstep(${(ROPE + .05).toFixed(2)},${(ROPE + .75).toFixed(2)},r+vn(p*2.3)*.5+vn(p*11.)*.18);`)
      .replace('#include <normal_fragment_maps>', 'vec3 bump=vec3(vn(p*17.)-.5,0.,vn(p*17.+9.)-.5)*.35+vec3(vn(p*70.)-.5,0.,vn(p*70.+5.)-.5)*.5*near;normal=normalize(normal+(viewMatrix*vec4(bump-vec3(a.slope.x,0.,a.slope.y)*.22,0.)).xyz);');
  };
  const ground = new THREE.Mesh(new THREE.CircleGeometry(ROPE + .9, 64).rotateX(-PI / 2), sand); ground.position.set(0, .015, CZ); ground.receiveShadow = true; scene.add(ground);
  // ── Rope, benches, platform ──
  const stakes = Array.from({ length: 18 }, (_, i) => i / 18 * 2 * PI), rope = stakes.flatMap(a => [[a, .88], [a + PI / 18, .78]]).map(([a, y]) => V(sin(a) * ROPE, y, CZ + cos(a) * ROPE));
  stage.raise(madeOf(b => { b.post(0, 0, 0, .045, .98); if (b.fine) b.turned(0, .84, 0, [[.05, 0], [.072, .03], [.05, .07]], 'thatch', 'straw', 8); }), stakes.map(a => [at(sin(a) * ROPE, 0, CZ + cos(a) * ROPE, a)]));
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rope, true, 'centripetal'), 180, .019, 5, true), new THREE.MeshStandardMaterial({ color: '#b9a37c', roughness: 1 })));
  const tiers = quality ? 6 : 5, rows = [[0, CZ + 9.1, PI, 17], [9.1, CZ + .8, -PI / 2, 15], [-9.1, CZ + .8, PI / 2, 15]], seats = []; for (const [x, z, turn, length] of rows) { stage.make(benches(length, tiers, hues), x, 0, z, turn); for (let t = 0; t < tiers; t++) for (let u = -length / 2 + .45; u < length / 2; u += .64) { const v = -t * .82, side = u + (random() - .5) * .2; seats.push([x + side * cos(turn) + v * sin(turn), .25 + t * .48, z - side * sin(turn) + v * cos(turn), turn, t]); } }
  const TZ = CZ - 11.6; stage.make(tribunal(hues), 0, 0, TZ); stage.make(awning(13.4, 6.8, 5.3, hues), 0, 0, TZ);
  // ── People ──
  const crowd = createCrowd(stage, { quality, random, cell: [.1, .062, .05][quality] }), share = [.55, .8, .92][quality], sector = (x, z) => ({ part: x > 8 ? 'e' : x < -8 ? 'w' : z > CZ ? 'n' : 's' });
  for (const [x, y, z, turn, tier] of seats) if (random() < share) crowd.add(tier < 1 ? 'citizen' : random() < .28 ? 'woman' : 'man', x, y, z, turn + (random() - .5) * .3, { seated: true, ...sector(x, z) });
  for (let i = 0, n = [46, 110, 170][quality]; i < n; i++) { const a = [.25, .75, .87, .13][i % 4] * 2 * PI + (i % 4 < 2 ? PI / 4 * (i % 4 ? -1 : 1) : 0) + (random() - .5) * .5, r = ROPE + .75 + random() ** 1.6 * 4.6, x = sin(a) * r, z = CZ + cos(a) * r; if (z < TZ + 3.6) continue; crowd.add(random() < .3 ? 'woman' : 'man', x, 0, z, atan2(-x, CZ - z), sector(x, z)); }
  crowd.raise(); const PULLA = '#453b33', DARK = '#352d28', WAX = '#fff0cf';
  crowd.honour([[-.8, TZ + 1.7, 'toga', PULLA, DARK], [.7, TZ + 1.6, 'toga', PULLA, DARK], [2.1, TZ + 1.3, 'palla', PULLA, DARK], [-2.2, TZ + 1.3, 'tunica', PULLA, DARK]], 1.82);
  // The dead of the house, or men in their masks, in the togas of the offices they held.
  crowd.honour([-5.4, -4.4, -3.4, 3.4, 4.4, 5.4].map((x, i) => [x, TZ + .5, 'toga', '#7a2f3a', i % 3 ? '#efe6d2' : '#8a3340', false, WAX]), 1.82);
  // The trainer with his rod keeps behind them and out of the way.
  const beat = new Poses(bodyRig(), 1), wear = bodyMaterial(beat), rod = troop(weld(person('tunica', [.055, .03, .022][quality]), part(new THREE.CylinderGeometry(.011, .015, 1.7, 7), 6, ['#8a6a44'], placed(-.5, 1.02, .18, .5))), wear, 1), judge = { x: 1.2, z: CZ + 3.6, turn: PI, p: 0, v: 0 }; rod.userData.dress(0, '#e6dcc4', '#ffffff', '#2a1c14', '#ffffff'); scene.add(rod);

  // ── The two ──
  const fighters = createFighters(scene, quality), dust = new Dust([60, 130, 220][quality], '#d8b98a'); scene.add(dust.mesh);
  const flash = document.createElement('canvas'); flash.width = flash.height = 64; { const g = flash.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.18, 'rgba(255,240,200,.8)'); r.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, l = i % 2 ? 3 : 31; g.lineTo(32 + cos(a) * l, 32 + sin(a) * l); } g.fill(); }
  const glow = new THREE.CanvasTexture(flash), spark = () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.visible = false; scene.add(s); return s; }, glints = [spark(), spark()], burst = { sprite: spark(), life: 0 };
  /** The way a blade has just come, as a fading band. */
  const TRAIL = 12, bands = [0, 1].map(() => { const g = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(TRAIL * 6), 3).setUsage(THREE.DynamicDrawUsage), hue = new THREE.BufferAttribute(new Float32Array(TRAIL * 8), 4).setUsage(THREE.DynamicDrawUsage), index = []; for (let i = 0; i < TRAIL - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', pos); g.setAttribute('color', hue); g.setIndex(index); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); m.frustumCulled = false; scene.add(m); return { m, pos, hue, list: [] }; });
  let duel = null, men = [], roots = [], own = -1, view = 'fight', time = 0, shake = 0, first = true, azimuth = 0;
  /** From the plan of the fight to the square: turned about, so that the temple stands behind them. */
  const spot = f => [-f.x, CZ - f.z];
  function place_(m, f, foe, dt) {
    const [x, z] = spot(f), [u, w] = spot(foe), turn = atan2(u - x, w - z), was = m.at ?? [x, z], vx = dt ? (x - was[0]) / dt : 0, vz = dt ? (z - was[1]) / dt : 0; m.at = [x, z]; m.v = [(m.v?.[0] ?? 0) + (vx - (m.v?.[0] ?? 0)) * min(1, dt * 12), (m.v?.[1] ?? 0) + (vz - (m.v?.[1] ?? 0)) * min(1, dt * 12)];
    m.turn = m.turn === undefined ? turn : m.turn + atan2(sin(turn - m.turn), cos(turn - m.turn)) * min(1, dt * 14);
    const goal = doing(f, duel), quick = f.act === 'strike' || f.act === 'shove' ? 34 : f.act === 'reel' ? 20 : f.act === 'yield' ? 7 : 13; m.now = m.now ? mix(m.now, goal, reduced ? 1 : 1 - exp(-dt * quick)) : mix(goal, goal, 0); const s = m.now, c = cos(m.turn), n = sin(m.turn), down = f.act === 'yield';
    m.jolt = max(0, (m.jolt ?? 0) - dt * 5); m.flinch = f.hurt / .35;
    // ── Feet: each stays where it is until the body has gone too far from it, then takes a step. ──
    const wanted = [[.13, .22 + max(0, s.l[0]) * 1.05, -.1], [-.14, down ? -.44 : f.act === 'mend' ? .5 : -.25 - max(0, s.l[0]) * .25 + min(0, s.l[0]), -.85]].map(([a, b, yaw]) => [x + a * c + b * n + m.v[0] * .13, z - a * n + b * c + m.v[1] * .13, m.turn + yaw]);
    m.feet ??= wanted.map(([fx, fz, yaw]) => ({ x: fx, z: fz, yaw, t: 1 }));
    m.feet.forEach((foot, i) => {
      const [fx, fz, yaw] = wanted[i], off = hypot(fx - foot.x, fz - foot.z), other = m.feet[1 - i], rushed = f.act === 'strike' || f.act === 'shove' || f.act === 'reel';
      if (foot.t >= 1 && (off > (rushed ? .1 : .15) || off > .045 && m.calm > .5 || Math.abs(atan2(sin(yaw - foot.yaw), cos(yaw - foot.yaw))) > .5) && (other.t >= .7 || off > .42)) Object.assign(foot, { t: 0, fx: foot.x, fz: foot.z, fy: foot.yaw, long: rushed ? .11 : .19 });
      if (foot.t < 1) { foot.t = min(1, foot.t + dt / foot.long); const e = smooth(foot.t); foot.x = foot.fx + (fx - foot.fx) * e; foot.z = foot.fz + (fz - foot.fz) * e; foot.yaw = foot.fy + atan2(sin(yaw - foot.fy), cos(yaw - foot.fy)) * e; if (foot.t === 1) { scuff(foot.x, foot.z, foot.yaw); dust.puff(foot.x, .05, foot.z, m.v[0] * .3, .25, m.v[1] * .3, .12 + min(.3, hypot(...m.v) * .1)); } }
    });
    m.calm = hypot(...m.v) < .1 && f.act === 'ready' ? (m.calm ?? 0) + dt : 0;
    const local = (wx, y, wz) => { const dx = wx - x, dz = wz - z; return V(dx * c - dz * n, y, dx * n + dz * c); }, feet = m.feet.map((foot, i) => ({ at: local(foot.x, .085 + (foot.t < 1 ? sin(foot.t * PI) * .07 : 0) + (down && i ? .05 : 0), foot.z), turn: atan2(sin(foot.yaw - m.turn), cos(foot.yaw - m.turn)), pitch: down && i ? .95 : i ? max(0, s.l[0]) * 1.1 : 0 }));
    // ── The body between them: over the feet, and as low as they are far apart. Breath shows. ──
    const heave = (1 - f.breath / 100), puffing = sin(time * (2.6 + heave * 4.4) + m.phase) * (.012 + heave * .03), hipZ = (feet[0].at.z + feet[1].at.z) * .5 + (down ? .12 : max(0, s.l[0]) * .1) - m.jolt * .06, hipX = (feet[0].at.x + feet[1].at.x) * .5; let low = s.d[0]; for (const { at: a } of feet) { const h = hypot(a.x - hipX, a.z - hipZ) - .06; low = max(low, .92 - a.y - sqrt(max(.04, LEG * LEG - h * h))); }
    const fixed = down && m.shed > .35 ? { 12: laidDown(m, local) } : null; if (down) m.shed = (m.shed ?? 0) + dt; else m.shed = 0;
    fighters.pose(m.row, {
      hip: [hipX, -low, hipZ], pelvis: s.p, chest: [s.c[0] + puffing - m.flinch * .22, s.c[1] + m.flinch * .16, s.c[2]], head: [s.h[0] + puffing * .5, s.h[1], 0],
      sword: { at: V(s.ba[0] + hipX, s.ba[1] - low * .75 + puffing * .4, s.ba[2] + hipZ), way: V(...s.bw), up: V(0, 1, .02).applyAxisAngle(V(0, 0, 1), f.arms === 'samnis' ? 1.3 : f.act === 'strike' && f.arms === 'thraex' ? 1.1 : .1) },
      shield: { at: V(s.sa[0] + hipX, s.sa[1] - low * .8, s.sa[2] + hipZ - m.jolt * .12), way: V(...s.sw).add(V(0, m.jolt * .15, 0)), up: UPRIGHT }, feet, bend: f.bent ? .62 : 0, finger: down, fixed
    });
    roots[m.row].position.set(x, 0, z); roots[m.row].rotation.y = m.turn; trail(m, f);
  }
  /** The shield of a man who has given up lies beside him, face up. */
  function laidDown(m, local) { m.board ??= [m.at[0] + cos(m.turn) * .62 + sin(m.turn) * .3, m.at[1] - sin(m.turn) * .62 + cos(m.turn) * .3]; const p = local(m.board[0], .06, m.board[1]), pivot = fighters.poses.rig.bones[12][1]; return new THREE.Matrix4().makeTranslation(p).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-PI / 2, 0, .5))).multiply(new THREE.Matrix4().makeTranslation(-pivot[0], -pivot[1], -pivot[2])); }
  function scuff(x, z, yaw) { const u = (x / SPAN + .5) * 1024, v = ((z - CZ) / SPAN + .5) * 1024; pen.save(); pen.translate(u, v); pen.rotate(-yaw); for (const [tone, w, h, dy] of [['rgba(60,60,60,.32)', 5, 13, 0], ['rgba(190,190,190,.22)', 7, 5, -11]]) { pen.fillStyle = tone; pen.beginPath(); pen.ellipse(0, dy, w, h, 0, 0, 7); pen.fill(); } pen.restore(); dirty = true; }
  function trail(m, f) {
    const b = bands[m.row], long = BLADES[f.arms], going = f.act === 'strike' && (phase(f) !== 'wind' || f.t > windOf(f) * .7) && f.t < windOf(f) + .2, root = roots[m.row]; root.updateMatrixWorld(); if (going) b.list.unshift([.35, 1].map(t => fighters.blade(m.row, t, long).applyMatrix4(root.matrixWorld))); else b.list.pop(); b.list.length = min(TRAIL, b.list.length); b.m.visible = b.list.length > 1; if (!b.m.visible) return;
    for (let i = 0; i < TRAIL; i++) { const pair = b.list[min(i, b.list.length - 1)], a = max(0, 1 - i / b.list.length) ** 1.5 * (f.heavy ? .34 : .2); pair.forEach((p, k) => { b.pos.setXYZ(i * 2 + k, p.x, p.y, p.z); b.hue.setXYZW(i * 2 + k, 1, f.heavy ? .82 : .95, f.heavy ? .55 : .85, k ? a : a * .15); }); } b.pos.needsUpdate = b.hue.needsUpdate = true;
  }
  /** A gleam on the blade tells that a blow is coming; a heavy one gleams longer and redder. */
  function gleam(m, f) { const s = glints[m.row], u = f.t / windOf(f); s.visible = f.act === 'strike' && phase(f) === 'wind' && u < .62; if (!s.visible) return; s.position.copy(fighters.blade(m.row, .8, BLADES[f.arms]).applyMatrix4(roots[m.row].matrixWorld)); const k = sin(min(1, u / .62) * PI); s.scale.setScalar((f.heavy ? .62 : .4) * k + .01); s.material.color.set(f.heavy ? '#ffb27a' : '#fff6dd'); s.material.opacity = .9 * k; }

  // ── The eye ──
  const eye = V(0, 2.4, CZ - 8), aim = V(0, 1.1, CZ), wantEye = V(), wantAim = V();
  function film(dt) {
    const tall = camera.aspect < .82, [a, b] = duel.men.map(spot), [p, q] = own === 1 ? [b, a] : [a, b], g = max(.8, gap(duel)), mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, want = atan2(q[1] - p[1], q[0] - p[0]); azimuth = first ? want : azimuth + atan2(sin(want - azimuth), cos(want - azimuth)) * min(1, dt * 2.2);
    const ux = cos(azimuth), uz = sin(azimuth), fx = uz, fz = -ux; // to the right of the picture, and into it
    if (view === 'fight') { const back = tall ? 2.2 + g * .5 : .8 + g * .2, off = tall ? 1.95 : 2.75 + g * .62, high = tall ? 1.95 : 1.62, on = tall ? -.12 * g : .1; wantEye.set(mx - fx * off - ux * back, high, mz - fz * off - uz * back); wantAim.set(mx + ux * on, tall ? .95 : 1.02, mz + uz * on); }
    else if (view === 'giver') { wantEye.set(1.4, 1.9, CZ - 4.6); wantAim.set(0, 2.7, TZ + 1.4); }
    else if (view === 'beaten' && duel.over && duel.over.loser >= 0) { const [x, z] = spot(duel.men[duel.over.loser]), t = men[duel.over.loser].turn ?? 0; wantEye.set(x + sin(t + 1.05) * 2.9, 1.3, z + cos(t + 1.05) * 2.9); wantAim.set(x, .85, z); }
    else { const t = time * .12; wantEye.set(sin(t) * 5.4, 2.6, CZ - cos(t) * 5.4); wantAim.set(0, 1.0, CZ); }
    // Nobody wants to look through a post or from under the benches.
    const r = hypot(wantEye.x, wantEye.z - CZ); if (r > ROPE - .5) { wantEye.x *= (ROPE - .5) / r; wantEye.z = CZ + (wantEye.z - CZ) * (ROPE - .5) / r; }
    const k = first ? 1 : 1 - exp(-dt * (view === 'fight' ? 4.5 : 2.4)); first = false; eye.lerp(wantEye, k); aim.lerp(wantAim, k); camera.position.copy(eye); shake = max(0, shake - dt * 3.2); if (!reduced && shake) { camera.position.x += sin(time * 61) * .035 * shake; camera.position.y += sin(time * 47) * .045 * shake; } camera.lookAt(aim);
  }
  function referee(dt) {
    const [a, b] = duel.men.map(spot), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, side = duel.over ? 1.25 : 2.7, fx = sin(azimuth), fz = -cos(azimuth), gx = mx + fx * side + cos(azimuth) * .7, gz = mz + fz * side + sin(azimuth) * .7, far = hypot(gx - judge.x, gz - judge.z), v = far > .35 || judge.v > .1 && far > .08 ? min(1.7, far * 2.2) : 0; judge.v += (v - judge.v) * min(1, dt * 6);
    if (far > .01) { judge.x += (gx - judge.x) / far * min(far, judge.v * dt); judge.z += (gz - judge.z) / far * min(far, judge.v * dt); } judge.p += dt * (judge.v > .15 ? judge.v * .75 : .14); const turn = atan2(mx - judge.x, mz - judge.z); judge.turn += atan2(sin(turn - judge.turn), cos(turn - judge.turn)) * min(1, dt * 5); beat.set(0, judge.v > .15 ? CLIPS.walk(judge.p % 1) : CLIPS.stand(judge.p % 1)); rod.setMatrixAt(0, at(judge.x, 0, judge.z, judge.turn)); rod.instanceMatrix.needsUpdate = true;
  }
  const fit = () => { stage.lift(innerWidth < 700 ? .1 : 0); };
  fit(); stage.cover(9.5); stage.sun.shadow.normalBias = .012; stage.sun.shadow.bias = -.0003;
  return {
    camera, get view() { return view; }, set view(v) { view = v; }, get roar() { return crowd.roar; }, cheer: crowd.cheer, size: fit, ease: stage.ease, stats: () => stage.renderer.info.render,
    /** Two men step onto the sand: `looks` { cloth, shield, skin, head } for each; `own_` is which of them the player is, or −1. */
    bring(d, looks, own_ = -1) { duel = d; own = own_; roots = fighters.bring(d.men.map((f, i) => ({ arms: f.arms, ...looks[i] }))); men = d.men.map((f, row) => ({ row, phase: row * 2.4 })); for (const b of bands) b.list.length = 0; view = 'fight'; first = true; },
    /** Something has happened that can be seen. */
    hear(e) {
      const at_ = i => { const [x, z] = spot(duel.men[i]), t = men[i].turn ?? 0; return [x + sin(t) * .45, 1.2, z + cos(t) * .45]; }, struck = (i, size, hue) => { burst.sprite.position.set(...at_(i)); burst.sprite.material.color.set(hue); burst.life = 1; burst.size = size; };
      if (e.kind === 'block' || e.kind === 'parry') { men[e.who].jolt = e.kind === 'parry' ? .5 : .5 + (e.power ?? .5); struck(e.who, e.kind === 'parry' ? 1.25 : .6, e.kind === 'parry' ? '#fff3c4' : '#ffd9a0'); shake = max(shake, e.kind === 'parry' ? .35 : .25); crowd.cheer(e.kind === 'parry' ? .4 : .08); }
      if (e.kind === 'blow') { shake = max(shake, e.heavy ? 1 : .5); crowd.cheer(e.heavy ? .55 : .25); const [x, , z] = at_(1 - e.who); for (let i = 0; i < 5; i++) dust.puff(x + (Math.random() - .5) * .3, .9 + Math.random() * .4, z + (Math.random() - .5) * .3, Math.random() - .5, .3, Math.random() - .5, .14); }
      if (e.kind === 'shove') { shake = max(shake, .5); men[1 - e.who].jolt = 1; crowd.cheer(.2); } if (e.kind === 'yield') { crowd.cheer(1.1); const [x, z] = spot(duel.men[e.who]); for (let i = 0; i < 14; i++) dust.puff(x + (Math.random() - .5) * .6, .08, z + (Math.random() - .5) * .6, (Math.random() - .5) * 1.4, .5, (Math.random() - .5) * 1.4, .3); }
    },
    update(dt) {
      time += dt; const [a, b] = duel.men; men.forEach((m, i) => { place_(m, duel.men[i], duel.men[1 - i], dt); gleam(m, duel.men[i]); }); film(dt); referee(dt); dust.update(dt);
      burst.life = max(0, burst.life - dt * 6); burst.sprite.visible = burst.life > 0; if (burst.life) { burst.sprite.scale.setScalar(burst.size * (1.3 - burst.life * .5)); burst.sprite.material.opacity = burst.life; }
      const near = clamp(1.6 - gap(duel) * .35) * .22 + (100 - min(a.health, b.health)) / 500; crowd.update(dt, () => duel.count > 0 ? 0 : near, !reduced); if (dirty && time - marked > .4) { marked = time; dirty = false; marks.needsUpdate = true; }
    },
    draw() { stage.follow(0, CZ); stage.draw(reduced ? 0 : time); },
    close() { fighters.close(); marks.dispose(); glow.dispose(); stage.close(); }
  };
}
