// The player's own forum as a stage: the same tools the painted set lends (set.js), but standing in the town as it is, before the
// hall of its forum, in its light and among its people. Drawn by the town's renderer through the walker's eyes. Metres; +z runs
// from the platform to the crowd.
import * as THREE from 'three';
import { madeOf } from '../domus.js';
import { life, waysOf } from '../building-ways.js';
import { CLOTHS, mannersOf } from '../local-life.js';
import { lookFor } from '../place-look.js';
import { squareOf } from '../happenings.js';
import { walkGround } from '../walk-path.js';
import { ADULT_HEIGHT } from '../scene-scale.js';

const METRE = ADULT_HEIGHT / 1.78, UNITS = new THREE.Matrix4().makeScale(10, 10, 10);
/** Where the front of the platform stands, in parcels from the middle of the square towards the hall. */
const FRONT = .56;

/** Null where the town has no forum to stand in. `host` is the town's renderer. */
export function realForum(host) {
  const w = host.world, square = w && host.walk !== undefined && !host.destroyed && !host.contextLost ? squareOf(w, host.definitions) : null; if (!square || !host.art?.materials.edifice) return null;
  const { turn } = square, back = [-Math.sin(turn), -Math.cos(turn)], x0 = square.x + back[0] * FRONT, z0 = square.z + back[1] * FRONT, foot = host.ground(x0, z0);
  const walked = host.walk && !host.indoor ? host.walkInfo() : null, hour = host.hourOverride, still = host.paused, pace = host.speed;
  host.leaveInterior(); host.hold(square.tile); if (!host.walk && !host.enterWalk({ x: x0 - back[0], z: z0 - back[1] })) { host.hold(null); return null; }
  // The people are called together towards noon, whatever the hour on the map: they look north at the hall, and want the sun high.
  host.setHour(.49);
  host.setActivity({ paused: false, speed: 1 });
  const scene = new THREE.Group(), fine = host.budget === 'high', walls = walkGround(w.map, host.definitions, { world:w,place:w.geography?.placeId }), fresh = [];
  scene.position.set(x0, foot, z0); scene.rotation.y = turn; scene.scale.setScalar(METRE); scene.updateMatrixWorld(); host.scene.add(scene);
  // What the pale stone of the platform and the hall throws back on the faces turned to it.
  const glow = new THREE.DirectionalLight('#ffe9c8', 1.5); glow.position.set(0, 7, -9); glow.target.position.set(0, 0, 9); scene.add(glow, glow.target);
  const c = Math.cos(turn), s = Math.sin(turn), spot = (x, z) => [x0 + (x * c + z * s) * METRE, z0 + (z * c - x * s) * METRE], eyeAt = new THREE.Vector3(), aimAt = new THREE.Vector3();
  const stage = {
    real: true, scene, camera: host.walker.camera, manner: mannersOf(w), ways: waysOf(w.geography, w), look: lookFor(w.geography), hues: CLOTHS[mannersOf(w).culture],
    /** How far the ground lies above or below the foot of the platform. */
    rise(x, z) { return (host.ground(...spot(x, z)) - foot) / METRE; },
    /** Whether a man can stand there: not in a house or a wall, a stall or a bench of the square. */
    free(x, z) {
      const [u, v] = spot(x, z), t = w.map.tiles[Math.floor(v) * w.map.width + Math.floor(u)]; if (!t || t.terrain === 'water' || walls.blocked(u, v, .05)) return false;
      const a = u % 1 - .5, b = v % 1 - .5; if (t.building || t.road) return true;
      return t.id % 3 === 1 ? !(Math.abs(b) < .24 && Math.abs(Math.abs(a) - .2) < .19) : t.id % 3 ? !(Math.abs(b - .3) < .1 && Math.abs(a) < .33) : !(Math.abs(Math.abs(b) - .26) < .06 && Math.abs(a) < .23);
    },
    raise(shape, places) {
      const mesh = new THREE.InstancedMesh(fine ? shape : shape.userData.plain, host.art.materials.edifice, places.length);
      places.forEach(([m, own = life(1, 1)], i) => { mesh.setMatrixAt(i, m.clone().multiply(UNITS)); if (fine) mesh.setColorAt(i, own); }); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; fresh.push(shape); scene.add(mesh); return mesh;
    },
    make(drawn, x = 0, y = 0, z = 0, turned = 0, style = {}) { return stage.raise(madeOf(drawn, { seed: 3, ...style }), [[new THREE.Matrix4().makeRotationY(turned).setPosition(x, y, z)]]); },
    follow() {}, size() { stage.lift(stage.raised); }, ease() {}, raised: 0,
    lift(share) { stage.raised = share; host.walker.film({ shift: share }); },
    /** The eye and what it looks at, in metres of the stage. */
    view(eye, aim) { host.walker.film({ eye: scene.localToWorld(eyeAt.copy(eye)), aim: scene.localToWorld(aimAt.copy(aim)) }); },
    /** The game puts its map to sleep under a scene; this one is drawn on it. */
    draw() { if (host.visible) host.dirty = true; else host.setVisible(true); },
    stats: () => ({ ...host.webgl.info.render }),
    close() {
      host.walker.film(null); host.scene.remove(scene); for (const shape of fresh) { shape.dispose(); shape.userData.plain.dispose(); }
      scene.traverse(o => { if (!o.isMesh) return; if (o.isInstancedMesh) o.dispose(); if (o.material !== host.art.materials.edifice) { o.geometry.dispose(); o.material.dispose(); } });
      if (host.hourOverride !== hour) host.setHour(hour ?? undefined); host.setActivity({ paused: still, speed: pace }); host.hold(null);
      if (walked) host.walkPose(walked); else host.leaveWalk();
    }
  };
  return stage;
}
