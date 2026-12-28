// The people within doors, drawn. interior-plan.js says who is in a room at an hour and what they are doing;
// this gives each of them a body and keeps it alive: they breathe, turn their heads to whoever comes in, work the
// loom, stir the pot, write, pray, throw dice, and walk out by the door when they have been answered.
//
// The bodies are those of the street (stage/creatures.js) with portrait heads, dressed after the custom of the place:
//  - the toga or the Greek mantle on citizens who come on business; tunics on men at work, undyed wool on whoever works, free or not;
//  - women in a long dress, with a mantle over the head when they pray;
//  - clean-shaven faces follow an urban fashion, not a universal rule (Varro, Rust. 2.11.10).
// Presentation only. The figures read a plan and never touch the world.
import * as THREE from 'three';
import { headGeometry, faceMap, blink } from './portrait-mesh.js';
import { Poses, bodyMaterial, troop, part, without } from './stage/sculpt.js';
import { HEADS, PAINTED_HAIR, tress } from './stage/heads.js';
import { bodyRig, person, CLIPS } from './stage/creatures.js';
import { mannersOf, dressFor, headFor } from './local-life.js';

// Wool as it came: greys and browns for those who work; the rest is dressed from the palette of the place.
const WORK = ['#6e5a44', '#5b5347', '#75644e', '#4f4a40'], ROOM = 24, SEAT = CLIPS.sit(0);
const MEN = { punic: 'punicus', gallic: 'bracatus', iberian: 'sagatus' };
const hash = text => { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const ease = (from, to, k) => from + (to - from) * k, { sin, cos, max, PI } = Math;
/** The middle of the right hand and the way the arm points, on the body as it is modelled. */
const HAND = new THREE.Vector3(-.547, .979, .015), ALONG = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(sin(.67), cos(.67), 0));
/** What the hands do, as poses at time `u`: 1 chest, 2 head, 3-4 left arm, 5-6 right arm. */
const ACTS = {
  weave: u => { const pass = sin(u * .9); return { 1: [0, .1 * pass, 0], 2: [-.12, 0, 0], 3: [-1.15 + .1 * pass, 0, .06], 4: [-.55, 0, 0], 5: [-1.42 + .1 * sin(u * 1.8), 0, .3 * pass], 6: [-.35, 0, 0] }; },
  stir: u => ({ 1: [.2, 0, 0], 2: [.22, 0, 0], 3: [-.12, 0, .1], 4: [-.35, 0, 0], 5: [-.82 + .09 * sin(u * 2.1), 0, .13 * cos(u * 2.1)], 6: [-.62 + .1 * cos(u * 2.1), 0, 0] }),
  write: u => ({ 1: [.14, 0, 0], 2: [.3, 0, 0], 3: [-.5, 0, -.12], 4: [-1.3, .3, 0], 5: [-.58, 0, .12 + .03 * sin(u * 1.3)], 6: [-1.2 + .04 * sin(u * 6), -.2, 0] }),
  work: u => { const blow = max(0, sin(u * 3.2)); return { 1: [.22, 0, 0], 2: [.24, 0, 0], 3: [-.75, 0, -.08], 4: [-.95, .2, 0], 5: [-.85 - .55 * blow, 0, .05], 6: [-.85 - .3 * blow, 0, 0] }; },
  pray: u => ({ 1: [-.05, 0, 0], 2: [-.26, 0, 0], 3: [-1.75 + .03 * sin(u * .8), 0, .5], 4: [-.75, 0, 0], 5: [-1.75 + .03 * sin(u * .8), 0, -.5], 6: [-.75, 0, 0] }),
  // On his heels over the nuts, one hand on a knee, the other rolling.
  play: u => { const roll = max(0, sin(u * 1.4)) ** 3; return { move: [0, -.6, -.06], 0: [.12, 0, 0], 1: [.42, .05 * sin(u * .7), 0], 2: [.12, 0, 0], 3: [-.75, 0, -.1], 4: [-.7, 0, 0], 5: [-1.0 - .3 * roll, 0, .05], 6: [-.25 - .25 * roll, 0, 0], 7: [-2.05, 0, .28], 8: [2.35, 0, 0], 9: [-2.05, 0, -.28], 10: [2.35, 0, 0] }; },
  // Over a board: the chin on a hand, a hand stretched out to a stone, and hands thrown up when it is over.
  ponder: u => ({ 1: [.14 + .02 * sin(u * .7), .05, 0], 2: [.24 + .05 * sin(u * .5), -.06, 0], 3: [-.42, 0, .06], 4: [-1.2, .5, 0], 5: [-.78, .62, .12], 6: [-2.2 + .02 * sin(u * .7), 0, 0] }),
  reach: u => ({ 1: [.34, .16, 0], 2: [.2, -.1, 0], 3: [-.72, 0, -.12], 4: [-1.0, .3, 0], 5: [-1.32 + .03 * sin(u * 2), 0, .06], 6: [-.22, 0, 0] }),
  rejoice: u => ({ 1: [-.06, .06 * sin(u * 2), 0], 2: [-.16, 0, 0], 3: [-1.5 + .12 * sin(u * 3), 0, .25], 4: [-1.1, 0, 0], 5: [-1.5 - .12 * sin(u * 3), 0, -.25], 6: [-1.1, 0, 0] }),
  dice: u => { const shake = max(0, sin(u * 1.1)) ** 6; return { 1: [.14, 0, 0], 2: [.2, 0, 0], 3: [-.45, 0, .1], 4: [-1.2, 0, 0], 5: [-.85 - .25 * shake, 0, 0], 6: [-.95 + .3 * sin(u * 22) * shake, 0, 0] }; }
};
/** What the right hand holds: length, radius, colour, and whether it is an extension of the arm or lies across the palm. */
const TOOLS = { stir: [.5, .012, '#8a6a44', true], write: [.13, .004, '#a8823a', false], work: [.34, .014, '#7d5c3a', false] };

/** Builds and animates the people of one interior. `scene` receives them; everything made is released by dispose. */
export function createFigures(scene, seed = 0, world = null, fine = true) {
  const owned = [], figures = new Map(), shapes = new Map(), manner = mannersOf(world), keep = x => { owned.push(x); return x; };
  const poses = new Poses(bodyRig(), ROOM), cloth = bodyMaterial(poses), face = bodyMaterial(poses, { map: faceMap(), roughness: .74, cloth: false }), free = Array.from({ length: ROOM }, (_, i) => i);
  face.material.color.setScalar(1.4); keep(poses.texture); keep(face.material.map); for (const { material, depth } of [cloth, face]) { keep(material); keep(depth); }
  const shapeOf = (key, make) => { if (!shapes.has(key)) shapes.set(key, keep(make())); return shapes.get(key); }, silent = o => { o.raycast = () => {}; return o; };

  function build(p) {
    const h = hash(`${seed}/${p.id}`), woman = p.role === 'woman' || p.dress === 'palla' || p.dress === 'workwoman', seated = p.pose === 'sit', young = p.role === 'child';
    const kind = young ? 'tunica' : woman ? p.act === 'pray' || p.dress === 'palla' && h % 3 ? 'palla' : 'chiton' : p.dress === 'toga' ? manner.culture === 'hellenic' && h % 2 ? 'himation' : 'toga' : MEN[manner.culture] ?? 'tunica';
    const [tunic, mantle, , skin] = dressFor(manner, kind, h % 8192), root = new THREE.Group(), whole = () => person(kind, fine ? .024 : .042, true), body = silent(troop(p.arm ? shapeOf(kind + '/arm', () => without(whole(), 6)) : shapeOf(kind, whole), cloth, 1));
    const name = young ? p.girl ? 'girl' : 'boy' : headFor(manner, kind, woman ? 'woman' : 'man', h % 8192, p.grey ?? (h >>> 13) % 5 === 0), { look, build: bones, size = 1, stands } = HEADS[name];
    const g = headGeometry(look, fine, bones), worn = keep(part(g, 2, ['#ffffff', 4], new THREE.Matrix4().makeTranslation(0, 1.53 + .023 * size, .005).scale(new THREE.Vector3(size, size, size)))), hair = stands.length && kind !== 'palla' && kind !== 'punicus' ? silent(troop(tress(name, fine ? .008 : .014), cloth, 1)) : null; worn.setAttribute('uv', g.attributes.uv); worn.userData.eyelids = g.userData.eyelids; g.dispose();
    const head = silent(troop(worn, face, 1)), row = free.pop() ?? 0, still = new THREE.Matrix4();
    for (const o of hair ? [body, head, hair] : [body, head]) { keep(o.geometry); o.setMatrixAt(0, still); o.userData.rows.setX(0, row); root.add(o); }
    body.userData.dress(0, p.dress === 'work' || p.dress === 'workwoman' ? WORK[(h >>> 5) % 4] : tunic, mantle, PAINTED_HAIR[look], skin); hair?.userData.dress(0, tunic, mantle, PAINTED_HAIR[look], skin); head.userData.dress(0, '#ffffff', '#ffffff', '#ffffff', skin);
    // A plain post stands for the figure where the pointer looks for it.
    const mark = new THREE.Mesh(shapeOf('mark' + seated, () => new THREE.CylinderGeometry(.24, .27, seated ? 1.3 : 1.72, 8).translate(0, seated ? .65 : .86, 0)), cloth.material); mark.visible = false; root.add(mark);
    // `arm` makes a finer right forearm and hand to put in the place of the plain one; `moves` are poses of the figure's own.
    let tool = null; if (p.arm) { tool = silent(p.arm(skin)); tool.matrixAutoUpdate = false; root.add(tool); }
    if (Object.hasOwn(TOOLS, p.act)) {
      const [long, thick, hue, along] = TOOLS[p.act]; tool = new THREE.Mesh(keep(new THREE.CylinderGeometry(thick, thick * .8, long, 7)), keep(new THREE.MeshStandardMaterial({ color: hue, roughness: .8 }))); tool.matrixAutoUpdate = false; tool.castShadow = true;
      if (p.act === 'work') { const block = new THREE.Mesh(keep(new THREE.CylinderGeometry(.035, .035, .1, 9).rotateZ(PI / 2)), tool.material); block.position.y = .16; tool.add(block); }
      if (along) tool.geometry.applyQuaternion(ALONG).translate(HAND.x - sin(.67) * long * .42, HAND.y - cos(.67) * long * .42, HAND.z); else { tool.geometry.rotateX(PI / 2.3).translate(HAND.x, HAND.y, HAND.z + long * .28); for (const o of tool.children) { o.geometry.rotateX(PI / 2.3); o.position.set(HAND.x, HAND.y + .06, HAND.z + long * .72); } }
      root.add(tool);
    }
    root.scale.setScalar(young ? .47 + p.age * .034 : (woman ? .92 : .98) + (h >>> 9) % 7 / 100); root.position.set(p.x, 0, p.z); root.rotation.y = p.turn; root.userData = { label: p.label, text: p.text, person: p };
    return { person: p, root, head, tool, row, phase: h % 628 / 100, seated, leaving: null, look: 0, tilt: 0 };
  }

  function pose(f, t, eye) {
    const p = f.person, u = t + f.phase, walking = !!f.leaving, act = p.moves ?? (Object.hasOwn(ACTS, p.act) ? ACTS[p.act] : null), idle = walking || !act;
    blink(f.head.geometry, max(0, 1 - Math.abs(u % 4.7 - 2.3) / .1));
    const drawn = walking ? CLIPS.walk(u * 1.18 % 1) : { ...CLIPS[f.seated ? 'sit' : p.dress === 'toga' ? 'listen' : 'stand'](u * .11 % 1), ...(idle ? {} : act(u)) };
    if (f.seated && !walking) for (const k of ['move', 7, 8, 9, 10]) drawn[k] = SEAT[k];
    // The head: to the visitor when one is near and can be seen without turning round, else to the work.
    let want = .25 * sin(u * .31) * (idle ? 1 : .3), tilt = drawn[2]?.[0] ?? 0;
    if (eye && !walking) {
      const dx = eye.x - f.root.position.x, dz = eye.z - f.root.position.z, d = Math.hypot(dx, dz);
      let a = Math.atan2(dx, dz) - f.root.rotation.y; a = Math.atan2(sin(a), cos(a));
      if (d < 4.5 && Math.abs(a) < 1.35 && (d < 2.4 || idle)) { want = a * .85; tilt *= .3; }
    }
    f.look = ease(f.look, want, .08); f.tilt = ease(f.tilt, tilt, .08); drawn[2] = [f.tilt, f.look, 0]; poses.set(f.row, drawn);
    if (f.tool) { f.tool.visible = !walking; f.tool.matrix.copy(poses.rig.at[6]); f.tool.matrixWorldNeedsUpdate = true; }
  }
  const drop = (id, f) => { scene.remove(f.root); free.push(f.row); figures.delete(id); };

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
        if (old) drop(p.id, old);
        const f = build(p); figures.set(p.id, f); scene.add(f.root);
      }
    },
    update(t, dt, eye) {
      for (const [id, f] of figures) {
        if (f.leaving) {
          // Consume elapsed distance across corners even on a slow software renderer.
          // An infinite step skips the walk when motion is disabled.
          let remaining = 1.25 * dt;
          const path = f.leaving.path;
          while (f.leaving.at < path.length) {
            const [x,z] = path[f.leaving.at];
            const dx = x - f.root.position.x, dz = z - f.root.position.z, d = Math.hypot(dx,dz);
            if (d <= remaining) {
              f.root.position.set(x,0,z);
              remaining -= d;
              f.leaving.at++;
              continue;
            }
            f.root.position.x += dx / d * remaining;
            f.root.position.z += dz / d * remaining;
            const a = Math.atan2(dx,dz) - f.root.rotation.y;
            f.root.rotation.y += Math.atan2(Math.sin(a),Math.cos(a)) * Math.min(1,dt*6);
            break;
          }
          if (f.leaving.at === path.length) { drop(id, f); continue; }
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
    dispose() { for (const f of figures.values()) scene.remove(f.root); figures.clear(); for (const x of owned) x.dispose(); owned.length = 0; shapes.clear(); }
  };
}
