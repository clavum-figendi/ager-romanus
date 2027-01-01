// A table in a court with somebody sitting at it: the light, the paving and the covered walk behind, what lies about, the people, and an
// eye that steps back until all that matters is in the picture. The boards, the bones and the fingers are played at it.
// Metres. The table's top is TOP above the ground, its middle at the origin; the player sits at +z.
import * as THREE from 'three';
import { openStage, at, noise } from './set.js';
import { portico } from './furnishings.js';
import { createFigures } from '../interior-figures.js';

export const TOP = .74, PX = 2048, V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => max(a, min(b, v)), smooth = t => t * t * (3 - 2 * t);
const { min, max, sin, cos, PI } = Math;
/** A late morning; the light comes in from the side and a little from behind, so that glass is seen lit through. */
export const LIGHT = Object.freeze({ sun: [-.84, .64, -.2], colour: '#ffe0b4', power: 4.4, sky: '#2f6db0', low: '#ecd6b2', ground: '#8a7256', haze: '#dcc8a4', fill: .78, north: PI * .1 });
export const seeded = seed => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };

/** What the boards and the table are made of, worked out for every point of the block, so that the ends show their grain. */
export const STUFF = {
  wood: (light, dark, close) => `vec3 q=vO*${close.toFixed(1)};float wave=fbm(q.xz*vec2(1.1,3.))*.5;float d=length(vec2(q.y+1.1+.18*sin(q.x*1.3),q.z*1.25+wave+.3*sin(q.x*.9+1.)));float ring=sin(d*34.+fbm(q.xz*2.)*3.);
    float fibre=vn(vec2(q.x*7.,q.z*230.))*.6+vn(vec2(q.x*19.,q.z*540.))*.4;float pore=smoothstep(.7,.95,vn(vec2(q.x*11.,q.z*460.)))*.7;
    stuff=mix(${dark},${light},smoothstep(-.9,.9,ring)*.55+fibre*.45);stuff*=1.-.45*pore;stuff*=.86+.28*fbm(q.xz*1.7+3.);slick=.36+.22*fibre+.2*pore;grit=vec2(fibre-.5,pore)*.10;`,
  marble: () => `vec3 q=vO*9.;float w=fbm(q.xz*1.1+fbm(q.zx*2.3)*1.6);float vein=1.-smoothstep(.0,.05,abs(w-.46));float thin=1.-smoothstep(.0,.02,abs(fbm(q.xz*3.1+7.)-.5));
    stuff=mix(vec3(.80,.765,.69),vec3(.70,.655,.58),fbm(q.xz*.8+2.));stuff=mix(stuff,vec3(.47,.44,.42),vein*.42+thin*.14);stuff*=.94+.1*vn(q.xz*90.);slick=.34+.16*vn(q.xz*14.);grit=vec2(vn(q.xz*60.)-.5,vn(q.zx*60.)-.5)*.05;`,
  tile: () => `vec3 q=vO*10.;float f=fbm(q.xz*2.2),s=vn(q.xz*70.),b=smoothstep(.56,.72,fbm(q.xz*23.+q.y*9.));stuff=mix(vec3(.52,.235,.135),vec3(.69,.37,.23),f*1.1);stuff*=.84+.3*s;stuff=mix(stuff,vec3(.33,.17,.11),b*.4);stuff=mix(stuff,vec3(.74,.55,.38),smoothstep(.6,.8,fbm(q.xz*.9+5.))*.35);slick=.9;grit=vec2(s-.5,vn(q.zx*70.+3.)-.5)*.35;`
};
/** A block of one stuff with worn edges. `drawn` is the plan laid on its upper face; `cut` how deep its darkest lines go, in metres. */
export function block({ w, h, d, edge = .004, stuff, drawn = null, cut = 0, coat = 0 }) {
  const shape = new THREE.Shape(), r = edge * 1.6, x = w / 2 - edge, y = d / 2 - edge; shape.moveTo(-x + r, -y); shape.lineTo(x - r, -y); shape.quadraticCurveTo(x, -y, x, -y + r); shape.lineTo(x, y - r); shape.quadraticCurveTo(x, y, x - r, y); shape.lineTo(-x + r, y); shape.quadraticCurveTo(-x, y, -x, y - r); shape.lineTo(-x, -y + r); shape.quadraticCurveTo(-x, -y, -x + r, -y);
  const g = new THREE.ExtrudeGeometry(shape, { depth: h - 2 * edge, bevelEnabled: true, bevelSize: edge, bevelThickness: edge, bevelSegments: 3, curveSegments: 5 }).rotateX(-PI / 2).translate(0, edge, 0), m = new THREE.MeshPhysicalMaterial({ roughness: .6, clearcoat: coat, clearcoatRoughness: .3 });
  m.onBeforeCompile = s => {
    if (drawn) Object.assign(s.uniforms, { ink: { value: drawn[0] }, relief: { value: drawn[1] } });
    s.vertexShader = 'varying vec3 vO,vN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vN=normal;');
    s.fragmentShader = `${noise}varying vec3 vO,vN;${drawn ? 'uniform sampler2D ink,relief;' : ''}\n` + s.fragmentShader
      .replace('#include <map_fragment>', `vec3 stuff;float slick;vec2 grit;{${stuff}}vec2 lean=grit*smoothstep(.5,.9,vN.y);
        ${drawn ? `if(vN.y>.5){vec2 st=vec2(vO.x/${w.toFixed(4)}+.5,.5-vO.z/${d.toFixed(4)});vec4 laid=texture2D(ink,st);stuff=mix(stuff,laid.rgb*(.9+.2*vn(vO.xz*900.)),laid.a);slick=mix(slick,.42,laid.a);
         const vec2 e=vec2(${(1 / PX).toFixed(6)},${(w / d / PX).toFixed(6)});float a=texture2D(relief,st).r;stuff*=mix(.55,1.,a);lean+=vec2(a-texture2D(relief,st+vec2(e.x,0.)).r,texture2D(relief,st+vec2(0.,e.y)).r-a)*${(cut * PX / w).toFixed(3)};}` : ''}
        diffuseColor.rgb=stuff;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=slick;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(lean.x,0.,lean.y,0.)).xyz);');
  };
  m.customProgramCacheKey = () => `board/${stuff.length}/${w}/${d}/${!!drawn}`;
  const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; return mesh;
}

export const lathe = (profile, sides) => new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), sides);

// ── What else lies on the table ──
/** A cup of wine, a bowl of nuts and a lamp, each where `things` puts it, and a cup for dice where one is wanted. */
function lay(scene, { cup: [cx, cz], bowl: [bx, bz], lamp = null, dice = false }, random, fine) {
  const n = fine ? 40 : 18, clay = new THREE.MeshPhysicalMaterial({ color: '#b5623d', roughness: .78 }), black = new THREE.MeshPhysicalMaterial({ color: '#15110f', roughness: .34, clearcoat: .6, clearcoatRoughness: .3, side: THREE.DoubleSide }), wine = new THREE.MeshPhysicalMaterial({ color: '#3b0a12', roughness: .22 }), bronze = new THREE.MeshStandardMaterial({ color: '#a8773a', metalness: .85, roughness: .36 }), nut = new THREE.MeshStandardMaterial({ color: '#8d5f34', roughness: .8 });
  const put = (g, m, x, y, z, turn = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, TOP + y, z); o.rotation.y = turn; o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  // Black-gloss ware of Campania, on every table of the third and second centuries: a cup with two handles and a bowl.
  const cup = [[0, .004], [.021, .004], [.024, 0], [.026, .004], [.017, .012], [.016, .02], [.036, .032], [.047, .05], [.049, .07], [.0465, .07], [.0445, .051], [.034, .0355], [0, .029]];
  put(lathe(cup, n), black, cx, 0, cz); put(new THREE.CircleGeometry(.0445, n).rotateX(-PI / 2), wine, cx, .056, cz); for (const e of [-1, 1]) { const h = put(new THREE.TorusGeometry(.015, .0034, 8, 18), black, cx + e * .058, .054, cz); h.scale.set(1.1, .8, 1); }
  put(lathe([[0, .005], [.03, .005], [.032, 0], [.035, .005], [.03, .012], [.06, .026], [.071, .042], [.068, .042], [.057, .029], [0, .018]], n), black, bx, 0, bz);
  const kernel = new THREE.SphereGeometry(.0105, fine ? 14 : 8, fine ? 10 : 6).scale(1, .92, 1.16), heap = new THREE.InstancedMesh(kernel, nut, 26); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .0125 * Math.sqrt(i % 17), up = i < 17 ? 0 : .015; heap.setMatrixAt(i, at(bx + cos(a) * r * (up ? .5 : 1), TOP + .032 + up - r * .05, bz + sin(a) * r * (up ? .5 : 1), random() * 6, 1)); heap.setColorAt(i, new THREE.Color().setScalar(.7 + random() * .5)); } heap.castShadow = heap.receiveShadow = true; scene.add(heap);
  if (dice) {
    // The cup the dice are shaken in.
    const cupped = new THREE.Group(), body = new THREE.Mesh(lathe([[0, 0], [.023, 0], [.0245, .003], [.022, .008], [.0195, .03], [.021, .056], [.0245, .062], [.0245, .066], [.0225, .066], [.019, .056], [.0175, .03], [0, .008]], n), new THREE.MeshPhysicalMaterial({ color: '#d9c49a', roughness: .5, clearcoat: .3, side: THREE.DoubleSide })); body.castShadow = body.receiveShadow = true;
    for (const y of [.018, .043]) { const band = new THREE.Mesh(new THREE.TorusGeometry(.0205, .0013, 6, n).rotateX(PI / 2).translate(0, y, 0), bronze); cupped.add(band); } cupped.add(body); scene.add(cupped); return cupped;
  }
  // A lamp of clay, not yet lit.
  if (!lamp) return null; const [lx, lz] = lamp; put(lathe([[0, 0], [.02, 0], [.034, .012], [.034, .02], [.024, .027], [.012, .0275], [.011, .025], [0, .025]], n), clay, lx, 0, lz); const nose = put(new THREE.CapsuleGeometry(.0105, .03, 5, 12).rotateX(PI / 2), clay, lx - .023, .0165, lz + .027, -.7); nose.scale.y = .8; put(new THREE.TorusGeometry(.012, .0032, 7, 16), clay, lx + .029, .022, lz - .022, .9); return null;
}
/** A small table with a round-edged top on four splayed legs. */
function stand(scene, w, d) {
  const stuff = STUFF.wood('vec3(.215,.108,.052)', 'vec3(.085,.038,.018)', 2.4), top = block({ w, h: .036, d, edge: .008, stuff, coat: .16 }); top.position.y = TOP - .036; scene.add(top);
  const leg = new THREE.CylinderGeometry(.027, .018, TOP - .036, 12), m = new THREE.MeshStandardMaterial({ color: '#4a2b18', roughness: .6 }), feet = new THREE.InstancedMesh(leg, m, 4); let i = 0; for (const x of [-1, 1]) for (const z of [-1, 1]) feet.setMatrixAt(i++, new THREE.Matrix4().compose(V(x * (w / 2 - .06), (TOP - .036) / 2, z * (d / 2 - .06)), new THREE.Quaternion().setFromEuler(new THREE.Euler(z * .05, 0, -x * .05)), V(1, 1, 1))); feet.castShadow = true; scene.add(feet);
}

/**
 * Table moves and dice flights follow predetermined paths. Sample each from its own start, even if several tenths of a second
 * pass between pictures. Time away from the tab does not count. The layer's bounded simulation step still drives the sitters.
 */
export function tableMotion(reduced, page = document, now = () => performance.now()) {
  const running = new Set();
  let hidden = page.hidden ? now() : null, away = 0;
  const visibleTime = () => (hidden ?? now()) - away;
  let last = visibleTime();
  const visibility = () => {
    if (page.hidden) hidden ??= now();
    else if (hidden !== null) { away += now() - hidden; hidden = null; }
  };
  page.addEventListener('visibilitychange', visibility);
  return {
    animate(seconds, step) {
      const start = visibleTime(), duration = 1000 * (reduced ? min(seconds, .12) : seconds);
      return new Promise(done => running.add({ start, duration, step, done }));
    },
    advance() {
      const at = visibleTime(), elapsed = (at - last) / 1000, moved = running.size > 0;
      last = at;
      for (const j of [...running]) {
        const t = j.duration > 0 ? min(1, (at - j.start) / j.duration) : 1;
        j.step(t);
        if (t === 1) { running.delete(j); j.done(); }
      }
      return { moved, elapsed };
    },
    close() { page.removeEventListener('visibilitychange', visibility); running.clear(); }
  };
}

/**
 * Opens the court and lays the table, `wide` by `deep`. `sitters` are people as interior-figures.js wants them told, each with the place `x`, `z`
 * and `turn` of his seat; `faces` and `world` are what their looks are drawn from. `things` says where cup, bowl and lamp stand.
 */
export function openTable(canvas, { quality = 1, place = {}, seed = 240, wide, deep, sitters, faces, world, things, light = LIGHT, reduced = false }) {
  const stage = openStage(canvas, light, quality, place), { scene, camera, look } = stage, random = seeded(seed * 31 + 7), fine = quality > 0, own = []; stage.renderer.toneMappingExposure = 1; if (!quality && devicePixelRatio > 1) stage.sharp = 1.6; // little is drawn here, and it is looked at closely
  // ── The court: paving, a covered walk behind, and something green ──
  const { shafts, flat } = { hellenic: { shafts: 'doric' }, punic: { shafts: 'pier', flat: true }, iberian: { shafts: 'post' }, gallic: { shafts: 'post' } }[stage.manner.culture] ?? { shafts: 'tuscan' };
  stage.make(b => { b.box(0, -.2, 0, 26, .2, 22, 'signinum', '#d8cbb4'); }, 0, 0, 0);
  const walk = { shafts, flat, storeys: 1, dado: 'red' }; stage.make(b => portico(b, { ...walk, length: 21, seed: seed % 7 }), 0, 0, -4.6); stage.make(b => portico(b, { ...walk, length: 15, seed: 3 + seed % 5 }), -9.2, 0, 1, PI / 2);
  stage.plant([['bush', -3.4, 0, -3.5, 1.15], ['bush', 3.1, 0, -3.6, 1.3], [look.trees.olive > .05 ? 'olive' : null, 5.6, 0, -2.6, 3.4], ['vine', -5.7, 0, -1.9, 2.6]]);
  stand(scene, wide, deep); const cup = lay(scene, things, random, fine), figures = createFigures(scene, faces, world, fine); figures.set(sitters);
  for (const s of sitters) stage.make(b => { b.box(0, 0, 0, .52, .4, .46, 'wood', 'oak'); b.box(0, .4, 0, .56, .06, .5, 'linen', 'red'); }, s.x - sin(s.turn) * .06, 0, s.z - cos(s.turn) * .06, s.turn);

  // ── The eye, and whatever is moving ──
  const eye = V(0, 1.5, 1.2), aim = V(0, TOP, 0), views = {}; let view = 'board', time = 0, drift = reduced ? 1 : 0, frame = () => stage.size();
  const motion = tableMotion(reduced), { animate } = motion, wait = seconds => animate(seconds, () => {});
  const signs = new Map(), table = {
    stage, scene, camera, random, fine, figures, sitters, cup, views, eye, aim, animate, wait,
    get view() { return view; }, get time() { return time; },
    /** Released with the scene. */
    keep(x) { own.push(x); return x; },
    /** A word or a number to hang over something. */
    sign(text, hue = '#fff2cc') {
      const key = text + hue; if (signs.has(key)) return signs.get(key); const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 128; c.height = 64; g.font = '600 46px "EB Garamond",Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 9; g.strokeStyle = 'rgba(24,14,8,.85)'; g.lineJoin = 'round'; g.strokeText(text, 64, 34); g.fillStyle = hue; g.fillText(text, 64, 34);
      const map = table.keep(new THREE.CanvasTexture(c)); map.colorSpace = THREE.SRGBColorSpace; const made = table.keep(new THREE.SpriteMaterial({ map, depthTest: false, transparent: true, toneMapped: false })); signs.set(key, made); return made;
    },
    /** Called whenever the window changes; it sets the views. */
    set onFrame(fn) { frame = () => { stage.size(); camera.clearViewOffset(); fn(camera.aspect < .82); camera.updateProjectionMatrix(); }; frame(); },
    /** Steps back along `pitch` until every corner fits the free part of the window (`clear`: shares of its height above and below), then sets them in the middle of that part. */
    fit(corners, pitch, clear, y = TOP) {
      const probe = camera.clone(), p = V(0, 0, 0), goal = V(0, y, 0), room = [-1 + 2 * clear[1], 1 - 2 * clear[0]]; let away = 1; probe.updateProjectionMatrix();
      const box = d => { probe.position.set(0, y + sin(pitch) * d, goal.z + cos(pitch) * d); probe.lookAt(goal); probe.updateMatrixWorld(); let l = 9, r = -9, b = 9, t = -9; for (const c of corners) { p.copy(c).project(probe); l = min(l, p.x); r = max(r, p.x); b = min(b, p.y); t = max(t, p.y); } return [max(-l, r), b, t]; };
      for (let k = 0; k < 8; k++) { let low = .2, high = 6; for (let i = 0; i < 18; i++) { const d = (low + high) / 2, [side, b, t] = box(d); if (side <= .955 && t - b <= room[1] - room[0]) high = d; else low = d; } away = high; const [, b, t] = box(high); goal.z += ((room[0] + room[1]) / 2 - (b + t) / 2) * high * .4; }
      return { eye: V(0, y + sin(pitch) * away, goal.z + cos(pitch) * away), aim: goal };
    },
    lookAt(which) { view = which; drift = 1; },
    /** The eye comes in past whoever sits opposite, and goes down to the table. */
    async enter() { if (reduced) { eye.copy(views.board.eye); aim.copy(views.board.aim); return; } eye.copy(views.rival.eye).add(V(.35, .12, .3)); aim.copy(views.rival.aim); view = 'rival'; drift = .35; await wait(1.5); view = 'board'; drift = 1; await wait(1); },
    /** Moves on by `dt` seconds; tells whether anything was in motion. */
    update(dt) {
      time += dt; const { moved, elapsed } = motion.advance();
      const goal = views[view], k = reduced ? 1 : 1 - Math.exp(-elapsed * 3.4 * drift); eye.lerp(goal.eye, k); aim.lerp(goal.aim, k); camera.position.copy(eye); if (!reduced && view === 'rival') camera.position.x += sin(time * .4) * .012; camera.lookAt(aim); figures.update(time, dt, null); return moved;
    },
    draw() { stage.follow(0, 0); stage.draw(time); }, size: () => frame(),
    /** Less of everything on a slow machine; the eye stays where it was. */
    ease() { const before = stage.sharp; stage.ease(); if (stage.sharp !== before) frame(); },
    close() { motion.close(); figures.dispose(); for (const x of own) x.dispose(); stage.close(); },
    stats: () => stage.renderer.info.render,
    /** Before the first picture. Shadows of things a finger's breadth high: a narrow box of light, and hardly any allowance for error in it. */
    start(reach = fine ? 1.5 : 1.05) { stage.cover(reach); const { shadow } = stage.sun; Object.assign(shadow.camera, { near: 91, far: 99 }); shadow.camera.updateProjectionMatrix(); shadow.normalBias = .0002; shadow.bias = 0; shadow.radius = 1.6; stage.follow(0, 0); camera.position.copy(eye); }
  };
  return table;
}
