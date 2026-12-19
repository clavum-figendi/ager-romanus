// The people within doors, drawn. interior-plan.js says who is in a room at an hour and what they are doing;
// this gives each of them a body and keeps it alive: they breathe, turn their heads to whoever comes in, work the
// loom, stir the pot, write, pray, throw dice, and walk out by the door when they have been answered.
//
// The figures are plain on purpose: a draped body, a head, arms that move, and a face of the fewest marks that
// say which way it looks (a nose, two eyes, a mouth), as on a clay figurine. What is said by dress is history as
// far as it goes:
//  - the toga, a great curved cloth of undyed wool worn over the left shoulder and under the right arm, on citizens
//    who come on business; a belted tunic to the knee on men at work; darker, shorter stuff on slaves and the poor;
//  - women in a long tunic with a mantle (palla) over the shoulders, and over the head when they pray;
//  - no beards: by these generations Roman men shaved (Varro, Res rusticae 2.11.10, dates the first barbers in
//    Italy to about 300 BCE).
// Presentation only. The figures read a plan and never touch the world.
import * as THREE from 'three';

const SKIN = ['#c68e6a', '#b97f5c', '#d2a07c', '#a8734f', '#c4936f'], HAIR = ['#2a1d14', '#1b1410', '#3a2a1c', '#4a3a2a', '#6f6a64'];
// Wool as it came: undyed creams, greys and browns; a few colours from madder, weld and woad for those who could pay.
const TUNIC = ['#b9a888', '#a08a66', '#c9bca0', '#96866a', '#b29a74'], WORK = ['#6e5a44', '#5b5347', '#75644e', '#4f4a40'], DYED = ['#9a5a48', '#b8964e', '#6f8091', '#7a8a5e', '#a06a52'], MANTLE = ['#d8cdb4', '#8a6f52', '#b7a98c', '#74624c'];
const TOGA = '#e9e2d0';
const hash = text => { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const ease = (from, to, k) => from + (to - from) * k;

/** Builds and animates the people of one interior. `scene` receives them; everything made is released by dispose. */
export function createFigures(scene, seed = 0) {
  const owned = [], materials = new Map(), figures = new Map();
  const keep = x => { owned.push(x); return x; };
  const mat = (color, more = {}) => { const key = color + JSON.stringify(more); if (!materials.has(key)) materials.set(key, keep(new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0, ...more }))); return materials.get(key); };
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(keep(g), m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
  const lathe = (pts, m, start = 0, length = Math.PI * 2, depth = .62) => { const o = mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 20, start, length), m); o.scale.z = depth; return o; };
  const limb = (r0, r1, length, m) => { const o = mesh(new THREE.CylinderGeometry(r0, r1, length, 8), m); o.position.y = -length / 2; return o; };

  function build(p) {
    const h = hash(`${seed}/${p.id}`), pick = (list, salt = 0) => list[(h >>> salt) % list.length];
    const woman = p.role === 'woman' || p.dress === 'palla' || p.dress === 'workwoman', seated = p.pose === 'sit', long = woman || p.dress === 'toga';
    const skin = mat(pick(SKIN)), hair = mat(pick(HAIR, 3)), leather = mat('#5a4030');
    const cloth = mat(p.dress === 'work' || p.dress === 'workwoman' ? pick(WORK, 5) : woman ? pick(DYED, 5) : p.dress === 'toga' ? '#cfc4a8' : pick(TUNIC, 5), { side: THREE.DoubleSide });
    const root = new THREE.Group(), body = new THREE.Group(), upper = new THREE.Group(); root.add(body); body.add(upper);
    const size = (woman ? 1.56 : 1.66) / 1.66 * (.97 + (h >>> 9) % 7 / 100); root.scale.setScalar(size);
    // Seated, the upper body comes down to the seat and the thighs run forward from it.
    const drop = seated ? .42 : 0; upper.position.y = -drop;
    const hem = seated ? .86 : long ? .08 : .5;
    const profile = long
      ? [[.245, .08], [.232, .4], [.2, .8], [.165, 1.0], [.185, 1.2], [.205, 1.34], [.13, 1.43], [.07, 1.46]]
      : [[.21, .5], [.195, .72], [.168, .98], [.18, 1.04], [.2, 1.22], [.212, 1.35], [.13, 1.43], [.07, 1.46]];
    upper.add(lathe(profile.filter(q => q[1] >= hem - .001).length > 2 ? [[profile.find(q => q[1] >= hem)[0] + .01, hem], ...profile.filter(q => q[1] > hem)] : profile, cloth));
    if (!long || seated) { const belt = mesh(new THREE.CylinderGeometry(.172, .172, .035, 16), mat(p.dress === 'work' ? '#3a2c20' : '#6a4a30'), 0, 1.0, 0); belt.scale.z = .62; upper.add(belt); }
    // Legs: bare below a short tunic; under a long garment only the feet show.
    const legs = [];
    for (const s of [-1, 1]) {
      const hip = new THREE.Group(); hip.position.set(s * .085, seated ? .5 : .52, 0); body.add(hip);
      if (seated) {
        const thigh = mesh(new THREE.CylinderGeometry(.078, .07, .42, 8), cloth, 0, 0, .2); thigh.rotation.x = Math.PI / 2; hip.add(thigh);
        const shin = mesh(new THREE.CylinderGeometry(long ? .085 : .05, long ? .1 : .042, .46, 8), long ? cloth : skin, 0, -.24, .41); hip.add(shin);
        hip.add(mesh(new THREE.BoxGeometry(.085, .055, .23), leather, 0, -.47, .46));
      } else {
        if (!long) hip.add(limb(.058, .042, .47, skin));
        hip.add(mesh(new THREE.BoxGeometry(.085, .055, .23), leather, 0, -.49, .045));
      }
      legs.push(hip);
    }
    // The toga: a second skin of heavy cloth, open at the right arm, with the roll that crosses the chest.
    if (p.dress === 'toga') {
      const wool = mat(TOGA, { side: THREE.DoubleSide }), gap = 1.5, from = seated ? .86 : .2;
      upper.add(lathe([[seated ? .22 : .27, from], [.255, .6], [.23, 1.0], [.235, 1.24], [.24, 1.38], [.15, 1.455]].filter((q, i) => i === 0 || q[1] > from), wool, Math.PI * 1.5 + gap / 2, Math.PI * 2 - gap, .66));
      // The roll of folds runs from the left shoulder down across the chest to the right hip and up the back.
      const sling = new THREE.Group(); sling.position.set(.01, 1.14, 0); sling.rotation.z = -.72; sling.scale.z = .74; const roll = mesh(new THREE.TorusGeometry(.222, .04, 6, 18), wool); roll.rotation.x = Math.PI / 2; sling.add(roll); upper.add(sling);
      if (seated) { const lap = mesh(new THREE.BoxGeometry(.4, .09, .44), wool, 0, .92, .2); upper.add(lap); }
    }
    if (woman && p.dress !== 'workwoman') {
      const mantle = mat(pick(MANTLE, 7), { side: THREE.DoubleSide });
      upper.add(lathe([[.24, .72], [.215, 1.0], [.215, 1.22], [.225, 1.36], [.14, 1.45]], mantle, Math.PI * .25, Math.PI * 1.45, .68));
      if (p.act === 'pray' || p.id === 'domina') { const veil = mesh(new THREE.SphereGeometry(.123, 12, 9, 0, Math.PI * 2, 0, Math.PI * .62), mantle, 0, 1.585, -.018); veil.rotation.x = -.5; veil.userData.head = true; upper.add(veil); }
    }
    // Head and hair.
    const head = new THREE.Group(); head.position.set(0, 1.5, 0); upper.add(head);
    upper.add(mesh(new THREE.CylinderGeometry(.045, .052, .1, 8), skin, 0, 1.47, 0));
    const skull = mesh(new THREE.SphereGeometry(.1, 14, 10), skin, 0, .085, .005); skull.scale.set(.94, 1.12, 1.04); head.add(skull);
    const cap = mesh(new THREE.SphereGeometry(.106, 14, 8, 0, Math.PI * 2, 0, Math.PI * .5), hair, 0, .092, -.012); cap.rotation.x = -.42; cap.scale.set(.95, 1.08, 1.05); head.add(cap);
    if (woman) head.add(mesh(new THREE.SphereGeometry(.052, 8, 6), hair, 0, .07, -.105));
    const shade = mat('#3a2a20'), nose = mesh(new THREE.ConeGeometry(.016, .042, 5), skin, 0, .072, .104); nose.rotation.x = .5; head.add(nose);
    for (const s of [-1, 1]) { head.add(mesh(new THREE.SphereGeometry(.0095, 6, 5), shade, s * .034, .1, .092)); const ear = mesh(new THREE.SphereGeometry(.02, 6, 5), skin, s * .094, .08, 0); ear.scale.set(.5, 1, .8); head.add(ear); const brow = mesh(new THREE.BoxGeometry(.03, .006, .01), hair, s * .034, .118, .09); head.add(brow); }
    head.add(mesh(new THREE.BoxGeometry(.034, .005, .008), mat('#7a4a3a'), 0, .038, .094));
    for (const o of [...upper.children]) if (o.userData.head) { upper.remove(o); o.position.y -= 1.5; head.add(o); }
    // Arms: a sleeve to the elbow, a bare forearm.
    const arms = [];
    for (const s of [-1, 1]) {
      const shoulder = new THREE.Group(); shoulder.position.set(s * .205, 1.345, 0); upper.add(shoulder);
      shoulder.add(limb(.046, .038, .27, p.dress === 'toga' && s > 0 ? mat(TOGA) : cloth));
      const elbow = new THREE.Group(); elbow.position.y = -.27; shoulder.add(elbow); elbow.add(limb(.033, .027, .24, skin), mesh(new THREE.SphereGeometry(.034, 8, 6), skin, 0, -.26, 0));
      arms.push({ shoulder, elbow });
    }
    const [right, left] = arms;   // facing +z, the right hand is on the -x side
    // What the hands are busy with.
    if (p.act === 'stir') { const spoon = limb(.012, .012, .5, mat('#8a6a44')); spoon.position.y = -.5; right.elbow.add(spoon); }
    if (p.act === 'write') right.elbow.add(mesh(new THREE.CylinderGeometry(.005, .003, .12, 5), mat('#8a6a2c', { metalness: .6, roughness: .5 }), 0, -.3, .02));
    if (p.act === 'work') { const haft = limb(.014, .014, .3, mat('#8a6a44')); haft.position.set(0, -.36, .05); haft.rotation.x = -1.2; right.elbow.add(haft); }
    root.position.set(p.x, 0, p.z); root.rotation.y = p.turn; root.userData = { label: p.label, text: p.text, person: p };
    return { person: p, root, body, upper, head, legs, right, left, phase: (h % 628) / 100, seated, turn: p.turn, leaving: null, gone: false, look: 0 };
  }

  // The rest of each trade: where the arms come back to, as [shoulder x, shoulder z, elbow x] for right and left.
  const REST = {
    wait: [[.05, .06, -.12], [.05, -.06, -.12]], toga: [[.04, .08, -.1], [-.42, -.12, -1.45]], sit: [[-.42, .1, -1.25], [-.42, -.1, -1.25]],
    weave: [[-1.3, 0, -.35], [-1.05, 0, -.6]], stir: [[-.78, 0, -.7], [.05, -.08, -.2]], write: [[-.55, .12, -1.25], [-.5, -.15, -1.3]],
    work: [[-.9, 0, -.9], [-.75, -.1, -1.0]], pray: [[-2.15, .42, -.45], [-2.15, -.42, -.45]], dice: [[-.9, .1, -1.0], [-.45, -.1, -1.25]]
  };
  function pose(f, t, eye) {
    const p = f.person, u = t + f.phase, walking = !!f.leaving;
    const key = walking ? 'wait' : p.act !== 'wait' ? p.act : f.seated ? 'sit' : p.dress === 'toga' ? 'toga' : 'wait', rest = REST[key] ?? REST.wait;
    const set = (arm, r) => { arm.shoulder.rotation.x = r[0]; arm.shoulder.rotation.z = -r[1]; arm.elbow.rotation.x = r[2]; };
    set(f.right, rest[0]); set(f.left, rest[1]);
    f.upper.scale.y = 1 + .007 * Math.sin(u * 1.4); f.body.rotation.z = .012 * Math.sin(u * .45); f.body.rotation.x = 0; f.body.position.y = 0;
    let nod = 0;
    if (walking) {
      const swing = Math.sin(u * 7.4); f.legs[0].rotation.x = swing * .5; f.legs[1].rotation.x = -swing * .5; f.right.shoulder.rotation.x += swing * .3; f.left.shoulder.rotation.x -= p.dress === 'toga' ? 0 : swing * .3; f.body.position.y = Math.abs(Math.cos(u * 7.4)) * .022;
    } else {
      for (const leg of f.legs) leg.rotation.x = 0;
      if (key === 'weave') { const pass = Math.sin(u * .9); f.right.shoulder.rotation.z = .34 * pass; f.right.shoulder.rotation.x += .1 * Math.sin(u * 1.8); f.left.shoulder.rotation.z = -.2 + .1 * pass; f.body.rotation.y = .08 * pass; nod = -.12; }
      else if (key === 'stir') { f.right.shoulder.rotation.x += .09 * Math.sin(u * 2.1); f.right.shoulder.rotation.z = .13 * Math.cos(u * 2.1); f.right.elbow.rotation.x += .1 * Math.cos(u * 2.1); f.body.rotation.x = .13; nod = .3; }
      else if (key === 'write') { f.right.elbow.rotation.x += .04 * Math.sin(u * 6); f.right.shoulder.rotation.z += .03 * Math.sin(u * 1.3); f.body.rotation.x = .1; nod = .34; }
      else if (key === 'work') { const blow = Math.max(0, Math.sin(u * 3.2)); f.right.shoulder.rotation.x -= .5 * blow; f.right.elbow.rotation.x -= .3 * blow; f.body.rotation.x = .16; nod = .3; }
      else if (key === 'pray') { f.right.shoulder.rotation.x += .03 * Math.sin(u * .8); f.left.shoulder.rotation.x += .03 * Math.sin(u * .8); nod = -.28; }
      else if (key === 'dice') { const shake = Math.max(0, Math.sin(u * 1.1)) ** 6; f.right.shoulder.rotation.x -= .25 * shake; f.right.elbow.rotation.x += .3 * Math.sin(u * 22) * shake; nod = .22; }
      else if (!f.seated) f.body.rotation.z += .02 * Math.sin(u * .23);   // shifting from foot to foot
    }
    // The head: to the visitor when one is near and can be seen without turning round, else to the work.
    let want = .25 * Math.sin(u * .31) * (key === 'wait' || key === 'toga' || key === 'sit' ? 1 : .3), tilt = nod;
    if (eye && !walking) {
      const dx = eye.x - f.root.position.x, dz = eye.z - f.root.position.z, d = Math.hypot(dx, dz);
      let a = Math.atan2(dx, dz) - f.root.rotation.y - f.body.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a));
      if (d < 4.5 && Math.abs(a) < 1.35 && (d < 2.4 || key === 'wait' || key === 'toga' || key === 'sit')) { want = a * .85; tilt = nod * .3; }
    }
    f.look = ease(f.look, want, .08); f.head.rotation.y = f.look; f.head.rotation.x = ease(f.head.rotation.x, tilt, .08);
  }

  return {
    /** The groups a pointer can rest on. */
    get marks() { return [...figures.values()].filter(f => !f.leaving).map(f => f.root); },
    get count() { return figures.size; },
    has: id => figures.has(id),
    /**
     * Brings the room up to a list of people (interior-plan.js). New ones appear; those no longer listed walk out
     * along `wayOut` (points in metres ending at the door) and are removed when they reach it.
     */
    set(people, wayOut = [[0, .2]]) {
      const wanted = new Set(people.map(p => p.id));
      for (const [id, f] of figures) if (!wanted.has(id) && !f.leaving) f.leaving = { path: wayOut.map(q => [...q]), at: 0 };
      for (const p of people) {
        const old = figures.get(p.id);
        if (old && !old.leaving && old.person.x === p.x && old.person.z === p.z && old.person.pose === p.pose && old.person.act === p.act) { old.person = p; old.root.userData = { label: p.label, text: p.text, person: p }; continue; }
        if (old) { scene.remove(old.root); figures.delete(p.id); }
        const f = build(p); figures.set(p.id, f); scene.add(f.root);
      }
    },
    update(t, dt, eye) {
      for (const [id, f] of figures) {
        if (f.leaving) {
          const goal = f.leaving.path[f.leaving.at];
          if (!goal) { scene.remove(f.root); figures.delete(id); continue; }
          const dx = goal[0] - f.root.position.x, dz = goal[1] - f.root.position.z, d = Math.hypot(dx, dz), step = 1.25 * dt;
          if (d <= step) { f.root.position.x = goal[0]; f.root.position.z = goal[1]; f.leaving.at++; }
          else { f.root.position.x += dx / d * step; f.root.position.z += dz / d * step; let a = Math.atan2(dx, dz) - f.root.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); f.root.rotation.y += a * Math.min(1, dt * 6); }
        }
        pose(f, t, eye);
      }
    },
    /** The person nearest a point and within reach, who is not on the way out. */
    near(x, z, reach = 2) {
      let best = null, bd = reach;
      for (const f of figures.values()) { if (f.leaving) continue; const d = Math.hypot(f.root.position.x - x, f.root.position.z - z); if (d < bd) { bd = d; best = f.person; } }
      return best;
    },
    dispose() { for (const f of figures.values()) scene.remove(f.root); figures.clear(); for (const x of owned) x.dispose?.(); owned.length = 0; materials.clear(); }
  };
}
