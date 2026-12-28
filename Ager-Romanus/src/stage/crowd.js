// The people round a show, on benches and on their feet: each has his own temper, watches in his own rhythm, and changes what he does when a
// movement has come to its end. Shared by the races and the gladiators.
import * as THREE from 'three';
import { at } from './set.js';
import { Poses, bodyMaterial, troop } from './sculpt.js';
import { bodyRig, person, choreography, HAIR_COLOURS } from './creatures.js';
import { bodyFor, dressFor } from '../local-life.js';

const MOVES = ['sit', 'cheer', 'acclaim', 'clap', 'fist', 'stand'];
/** `random` is the show's own chance; `cell` how finely the many are modelled. */
export function createCrowd(stage, { quality, random, cell = [.115, .09, .066][quality] }) {
  const moves = choreography(MOVES), poses = new Poses(bodyRig(), moves.rows), wear = bodyMaterial(poses), lots = new Map(), fans = []; moves.fill(poses); let roar = 0, count = 0;
  const enrol = (mesh, i, x, z, more) => fans.push({ mesh, i, x, z, at: random(), pace: .5 + random() * .5, heart: random(), noble: false, seated: false, clip: more.seated ? 'sit' : 'stand', ...more });
  return {
    fans, get roar() { return roar; }, cheer(n) { roar = Math.min(1.2, roar + n); },
    /** Somebody at a place. Those who share a `part` of the ground are drawn together, so that what lies behind the eye costs nothing. */
    add(role, x, y, z, turn, { seated = false, part = '' } = {}) { const seed = Math.round(x * 97) + ++count * 7 + Math.floor(random() * 4096), kind = bodyFor(stage.manner, role, seed), key = kind + part; if (!lots.has(key)) lots.set(key, { kind, list: [] }); lots.get(key).list.push([x, y, z, turn, seated, seed]); },
    /** Brings them all on. */
    raise() {
      for (const { kind, list } of lots.values()) {
        const mesh = troop(person(kind, cell), wear, list.length, { shadow: quality > 0 });
        list.forEach(([x, y, z, turn, seated, seed], i) => { mesh.setMatrixAt(i, at(x, y, z, turn, .95 + random() * .1)); mesh.userData.dress(i, ...dressFor(stage.manner, kind, seed)); enrol(mesh, i, x, z, { seated, noble: kind === 'toga' || kind === 'himation' }); });
        mesh.computeBoundingSphere(); mesh.frustumCulled = true; stage.scene.add(mesh);
      } lots.clear();
    },
    /** Those with places of honour, modelled closely: [x, z, kind, tunic, cloak, seated, skin] at the height `y`; they never forget themselves. */
    honour(list, y, turn = 0, fine = .034) {
      for (const kind of new Set(list.map(b => b[2]))) { const mine = list.filter(b => b[2] === kind), mesh = troop(person(kind, fine), wear, mine.length); mine.forEach(([x, z, , tunic, cloak, seated = false, skin = '#ffffff'], i) => { mesh.setMatrixAt(i, at(x, y - (seated ? .02 : 0), z, turn)); mesh.userData.dress(i, tunic, cloak, HAIR_COLOURS[Math.floor(random() * HAIR_COLOURS.length)], skin); enrol(mesh, i, x, z, { pace: .6, noble: true, heart: .5, seated }); }); stage.scene.add(mesh); }
    },
    /** `heat(fan)` is how much what happens near him moves him, 0 to 1; without `lively` everybody sits still. */
    update(dt, heat, lively = true) {
      roar = Math.max(0, roar - dt * .22); const touched = new Set();
      for (const f of fans) {
        f.at += dt * f.pace; if (f.at >= 1) { const warm = roar + heat(f); f.at %= 1; f.clip = warm > .35 + f.heart * .5 ? f.noble ? 'acclaim' : f.heart < .3 ? 'clap' : f.heart < .42 ? 'fist' : f.heart < .7 ? 'acclaim' : 'cheer' : f.seated ? 'sit' : 'stand'; }
        f.mesh.userData.rows.setX(f.i, moves.row(f.clip, lively ? f.at : .1)); touched.add(f.mesh);
      } for (const m of touched) m.userData.rows.needsUpdate = true;
    }
  };
}
