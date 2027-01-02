// The fight on the town's own ground: every man of combat.js as a body, at the place and about the business the rules give him, with
// the javelins in the air, the ladders on the wall, the leaves of the gates and what is left on the ground for days afterwards.
// The same field is seen from above and from the street. Presentation only.
import * as THREE from 'three';
import { Poses, bodyMaterial, troop, uploadTroop } from './stage/sculpt.js';
import { bodyRig, person, choreography } from './stage/creatures.js';
import { Dust } from './stage/set.js';
import { ADULT_HEIGHT } from './scene-scale.js';
import { bodyFor, dressFor, mannersOf, headFor, greyOf } from './local-life.js';
import { hairKey, streetShape } from './stage/street-shapes.js';
import { complexion, faceDyes, hairDyes, onStreetSheet } from './stage/heads.js';
import { faceMap, sheetMap } from './portrait-mesh.js';
import { STREET_MEDIA } from './street-media.js';
import { defencesOf, gateStatus, RAID_DAYS as SHOWN } from './fortifications.js';
import { battleGround, between } from './battle-ground.js';
import { fightOf } from './battle.js';
import { cultureOf } from './military-picture.js';

const MOVES = ['stand', 'listen', 'guard', 'march', 'run', 'strike', 'hurl', 'climb', 'haul', 'cheer', 'fallen', 'sit'], TELLS = 6, METRE = ADULT_HEIGHT / 1.78, CORPSE = '#5b1712';
const hash = n => { n = Math.imul(n ^ (n >>> 15), 2246822507); return ((n ^ (n >>> 13)) >>> 0) / 4294967296; };
const plank = new THREE.BoxGeometry(1, 1, 1), shaft = new THREE.CylinderGeometry(.5, .5, 1, 5).rotateX(Math.PI / 2);

export function createBattlefield(host) {
  const group = new THREE.Group(); group.name = 'battlefield'; host.scene.add(group);
  const moves = choreography(MOVES), poses = new Poses(bodyRig(), moves.rows); moves.fill(poses);
  const skin = bodyMaterial(poses, {street:true});
  skin.material.allowOverride = false;
  const economy = host.budget === 'economy', closeLimit = economy ? 10 : 24;
  const portrait = new Map();
  let close = 0, drawn = 0;
  const timber = new THREE.MeshStandardMaterial({ color: '#6d5030', roughness: .95 }), char = new THREE.MeshStandardMaterial({ color: '#2b241f', roughness: 1 }), linen = new THREE.MeshStandardMaterial({ color: '#c9b892', roughness: .95, side: THREE.DoubleSide }), gore = new THREE.MeshStandardMaterial({ color: CORPSE, roughness: .55, transparent: true, opacity: .72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const boxes = (material, count, shape = plank) => { const mesh = new THREE.InstancedMesh(shape, material, count); mesh.count = 0; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(mesh); return mesh; };
  const wood = boxes(timber, 900), burnt = boxes(char, 200), darts = boxes(timber, 160, shaft), tents = boxes(linen, 24, new THREE.ConeGeometry(.5, 1, 4, 1, true).rotateY(Math.PI / 4)), stains = boxes(gore, 120, new THREE.CircleGeometry(.5, 14).rotateX(-Math.PI / 2)); stains.castShadow = false;
  const dust = new Dust(260, '#a99572', .07); group.add(dust.mesh);
  const batches = new Map(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  let layout, preview, world = null, manner = null, live = null, cast = [], seen = new WeakMap(), still = '', time = 0, flights = [], camp = null, wasTick = -1;
  const ground = (x, z) => host.ground(x, z), lay = (mesh, x, y, z, turn, sx, sy, sz, pitch = 0, roll = 0) => { if (mesh.count >= mesh.instanceMatrix.count) return; mesh.setMatrixAt(mesh.count++, m.compose(v.set(x, y, z), q.setFromEuler(e.set(pitch, turn, roll, 'YXZ')), s.set(sx, sy, sz))); mesh.instanceMatrix.needsUpdate = true; };

  // At street distance a combatant is drawn like a guard in the town.
  // Each part follows exactly the same pose row, position and fall.
  function batchOf(key, count) {
    let mesh = batches.get(key);
    if (mesh) return mesh;
    let material = skin;
    if (key.startsWith('face ')) {
      const local = onStreetSheet(key.slice(5));
      material = portrait.get(local);
      if (!material) {
        const ready = () => host.touch?.();
        const map = local ? sheetMap(STREET_MEDIA.portraits,ready) : faceMap(ready);
        material = bodyMaterial(poses,{map,roughness:.71,cloth:false,street:true});
        material.material.allowOverride = false;
        portrait.set(local,material);
      }
    }
    const shape = key.startsWith('far ') ? person(key.slice(4),economy?.12:.085) :
      key.startsWith('mid ') ? person(key.slice(4),economy?.06:.034) : streetShape(key,!economy);
    mesh = troop(shape,material,count);
    mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(mesh); batches.set(key,mesh);
    return mesh;
  }
  function looksOf(a) {
    let it = seen.get(a);
    if (it) return it;
    const n = a.id * 13 + 7;
    const role = a.side === 'foe' ? 'warrior' : a.arms === 'militia' && a.id % 5 < 2 ? 'man' : 'soldier';
    const kind = bodyFor(manner,role,n,a.culture), head = headFor(manner,kind,role,n,greyOf(kind,n));
    const {wear,faceTone} = complexion(head,dressFor(manner,kind,n));
    it = { kind, wear, face: 'face '+head, locks: hairKey(kind,head), faceTone: faceDyes(head,wear,faceTone),
      hair: hairDyes(head,wear), at: hash(n), size: .95 + .1 * hash(n + 3), turn: Math.atan2(a.fx, a.fy), down: 0 };
    seen.set(a,it);
    return it;
  }
  function place(mesh,row,dyes) {
    const i = mesh.count++;
    mesh.setMatrixAt(i,m); mesh.userData.rows.setX(i,row); mesh.userData.dress(i,...dyes);
  }
  function show(look,x,y,z,clip,distance,above,size) {
    const row = moves.row(clip,look.at);
    m.compose(v.set(x,y,z),q.setFromEuler(e.set(-look.down*1.52,look.turn,0,'YXZ')),s.setScalar(METRE*look.size*size));
    if (close < closeLimit && above < 3.6 && distance < (above ? 1.38 : 1.12)) {
      place(batchOf(look.kind+'+',closeLimit),row,look.wear);
      place(batchOf(look.face,closeLimit),row,look.faceTone);
      if (look.locks) place(batchOf(look.locks,closeLimit),row,look.hair);
      close++;
    } else {
      let mesh = distance < (above ? 2.2 : 1.7) ? batchOf('mid '+look.kind,36) : null;
      if (!mesh || mesh.count >= 36) mesh = batchOf('far '+look.kind,260);
      if (mesh.count >= mesh.instanceMatrix.count) return;
      place(mesh,row,look.wear);
    }
    drawn++;
  }
  /** The world as it stands between fights: the enemy gathering, his camp, the dead and the broken gates. */
  function setWorld(w) {
    const changed = world?.map !== w?.map;
    world = w; if (!w?.battles || !w.map) { group.visible = !!live; cast = []; still = ''; return; }
    const { style } = defencesOf(w);
    const b = w.battles, t = w.settlement.world.threats[0], left = t ? t.arrives - w.day : 99, key = `${host.signature}/${style.masonry}/${style.stuff}/${style.castrum}/${w.map.width}/${left <= SHOWN ? `${t.id}:${t.prepared}:${left <= 1}` : ''}/${b.camp?.day}:${b.camp?.men}:${b.camp?.captives}/${b.last && w.day - b.last.day < TELLS ? b.last.day : ''}/${b.gates.map(g => g.gate)}/${w.geography?.placeId}`;
    if (live || !changed && key === still) return;
    still = key; manner = mannersOf(w); seen = new WeakMap(); camp = preview = null;
    layout = battleGround(w,ground);
    cast = [];
    const idle = (id, x, y, side, arms, culture, clip) => cast.push({ id, x, y, fx: Math.round(hash(id) * 200 - 100), fy: Math.round(hash(id + 9) * 200 - 100), side, arms, culture, state: clip, still: true });
    if (t && left <= SHOWN && t.prepared !== 'tribute') { const f = fightOf(w, t), culture = cultureOf(w, t); preview={ground:f.ground}; for (const a of f.men) if (a.side === 'foe') cast.push({ ...a, culture, still: true, state: a.id % 4 ? 'guard' : 'sit' }); else if (left <= 1 || a.group === 'sally') cast.push({ ...a, still: true, state: 'guard' }); }
    if (b.camp) {
      const c = b.camp, culture = c.kind === 'raiders' ? cultureOf(w, c) : 'brigand'; camp = { ...layout.fieldPoint(c.x / 100,c.y / 100), tents: Math.max(2, Math.ceil(c.men / 8)) };
      for (let i = 0; i < c.men; i++) { const r = 45 + hash(i + 40) * 90, a = hash(i + 80) * 6.283; idle(i + 1, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, 'foe', c.kind, culture, i % 3 ? 'sit' : 'guard'); }
      for (let i = 0; i < c.captives; i++) idle(700 + i, c.x + (i % 4) * 8 - 12, c.y + Math.floor(i / 4) * 8, 'bound', 'militia', null, 'sit');
    }
    const l = b.last; if (l && w.day - l.day < TELLS) for (const [i, [x, y, foe]] of l.fallen.entries()) cast.push({ id: 900 + i, x, y, fx: Math.round(hash(i) * 200 - 100), fy: Math.round(hash(i + 5) * 200 - 100), side: foe ? 'foe' : 'town', arms: foe ? l.kind : 'militia', culture: 'brigand', state: 'dead', still: true });
    group.visible = cast.length > 0 || layout.gates.length > 0 || !!camp;
  }
  /** Takes up a fight that is being played; null puts the standing picture back. */
  function play(session) { live = session; seen = new WeakMap(); flights = []; wasTick = -1; dust.life.fill(0); if (session) { manner = mannersOf(world); group.visible = true; } else { still = ''; setWorld(world); } }

  // Never interpolate the old positions and then snap them through a
  // doorway. Both ends of a stride belong to the same visible ground.
  function position(a,f) {
    const it=looksOf(a);
    it.was=it.now;
    it.now=layout.actor(a,f);
    it.was??=it.now;
    it.fast=a.moved && Math.hypot(it.rawX-a.x,it.rawY-a.y)>9.5;
    it.rawX=a.x; it.rawY=a.y;
  }
  function focus(f,man,approach=false) {
    if (man) return seen.get(man)?.drawn ?? layout.actor(man,f);
    if (!approach && !f.camp && f.points?.length) return layout.focus(f,f.points[0]);
    return layout.fieldPoint(f.foe.from[0]/100,f.foe.from[1]/100,f.ground);
  }
  const stand = (f,x,y) => layout.stand(f,x,y);
  function react(f, size) {
    for (const ev of f.events.splice(0)) {
      if (ev.kind === 'throw') {
        const a=f.men[ev.id], source=looksOf(a), start=source.drawn??source.now;
        // The event stores the target's position at the instant of the
        // throw. It may already have moved by a stride in this snapshot.
        let closest=.27**2, victim;
        for (const m of f.men) if (m.side!==a.side) {
          const d=((m.x-ev.x)/100)**2+((m.y-ev.y)/100)**2;
          if (d<closest) { closest=d; victim=m; }
        }
        const end=victim?looksOf(victim).now:layout.actor({x:ev.x,y:ev.y},f);
        const dart=layout.projectile(start,end,source.now.span||source.now.gate?1:size,f);
        source.turn=Math.atan2(end.x-start.x,end.z-start.z);
        flights.push({...dart,t:0,stuck:0});
        if (flights.length>150) flights.shift();
      } else if (ev.kind==='gate'||ev.kind==='hack') {
        const g=layout.byId[ev.gate], breach=ev.kind==='gate';
        if (g) for(let i=0;i<(breach?26:3);i++){
          const offset=(Math.random()-.5)*.42;
          dust.puff(g.x-offset*g.nz,ground(g.x,g.z)+g.height*Math.random(),g.z+offset*g.nx,
            (Math.random()-.5)*.3,.12,(Math.random()-.5)*.3,breach?.35:.12);
        }
      } else if (ev.kind==='thrown'||ev.kind==='dead') {
        const p=ev.kind==='dead'?looksOf(f.men[ev.id]).now:layout.deck(ev.x/100,ev.y/100);
        if (p) for (let i=0;i<3;i++) dust.puff(p.x+(Math.random()-.5)*.15,p.y+.06,p.z+(Math.random()-.5)*.15,0,.05,0,.12);
      }
      live.hear?.(ev);
    }
  }
  function update(dt, eye, above = 0) {
    if (!group.visible || !world?.map) return; time += dt;
    close = drawn = 0;
    for (const mesh of batches.values()) mesh.count = 0; for (const mesh of [wood, burnt, darts, tents, stains]) mesh.count = 0;
    const f = live?.fight, k = f && !f.over ? live.between : 1, people = f ? f.men : cast;
    const viewScale=above ? Math.min(2.1,Math.max(1,above/7)) : 1;
    if (f) {
      if (f.tick!==wasTick) {
        wasTick=f.tick;
        for(const a of f.men) position(a,f);
      }
      react(f,viewScale);
    }
    for (const a of people) {
      if (a.state === 'gone') continue;
      const it=looksOf(a);
      if(!it.now)position(a,a.still && a.up!==undefined ? preview : null);
      const p=it.drawn=between(it.was,it.now,k), {x,z}=p;
      // Step clear of the parapet before dropping onto the walk.
      if(it.was.climbing && it.now.span)p.y=it.was.y+(it.now.y-it.was.y)*Math.max(0,2*k-1);
      const lying = a.state === 'dead' || a.state === 'hurt'; it.down = lying ? Math.min(1, a.still ? 1 : it.down + dt * 2.6) : 0;
      const climbing=it.now.climbing, size=it.now.span||it.now.gate||climbing?1:viewScale;
      const moving=a.moved && Math.hypot(it.now.x-it.was.x,it.now.z-it.was.z)>.003;
      const want=it.now.turn??(moving?Math.atan2(it.now.x-it.was.x,it.now.z-it.was.z):Math.atan2(a.fx,a.fy));
      let d=want-it.turn; d-=Math.round(d/(2*Math.PI))*2*Math.PI;
      it.turn+=a.still || climbing ? d : d*Math.min(1,dt*8);
      const fast = it.fast && f, clip = lying ? 'fallen' : climbing ? 'climb' : a.still ? a.state === 'sleep' ? 'sit' : a.state : a.state === 'sleep' ? 'sit' : it.now.waiting ? 'guard' : a.state === 'hack' && it.now.gate ? 'strike' : a.state === 'loot' ? 'haul' : a.hit && !a.moved ? a.rest > 6 ? 'hurl' : 'strike' : a.moved ? fast ? 'run' : 'march' : f?.over && a.side === 'town' && f.rout.foe ? 'cheer' : 'guard';
      it.at += dt * (clip === 'run' ? 1.7 : clip === 'march' ? 1.15 : clip === 'strike' ? 1.5 : clip === 'hurl' ? 1.9 : .42);
      const distance = Math.hypot(x-eye.x,z-eye.z,above?0:p.y-eye.y), y=p.y+(lying?.02*it.down:0);
      show(it,x,y,z,clip,distance,above,size);
      if (it.down > .95 && a.state === 'dead') lay(stains, x, p.y + .006, z, it.turn, .13 * size, 1, .1 * size);
      if (a.load && !lying) lay(a.load[0] === 'captives' ? wood : tents, x - Math.sin(it.turn) * .03, y + .115 * size, z - Math.cos(it.turn) * .03, it.turn, .04 * size, .05 * size, .035 * size);
      if (fast && Math.random() < dt * .4) dust.puff(x, y + .01, z, 0, .015, 0, .04 * size);
    }
    // Leaves of the gates: barred while the enemy is about, wide open on other days, splintered on the ground once they are broken.
    if (world.battles) for (const [i, g] of layout.gates.entries()) {
      const y = ground(g.x, g.z), c = Math.cos(g.turn), n = Math.sin(g.turn), at = f && g.ids.map(id => f.ground.gates[id]).filter(Boolean), along = (d, o) => [g.x + n * d + c * o, g.z + c * d - n * o];
      const status=gateStatus(world,f,g.ids);
      if (status==='broken') { for (let j = 0; j < 9; j++) { const [x, z] = along((hash(i * 9 + j) - .5) * .7, (hash(i * 5 + j) - .5) * .55); lay(j % 3 ? wood : burnt, x, y + .02 + hash(j) * .03, z, hash(i + j * 7) * 6, .035, .02, .2 + hash(j + 3) * .16, (hash(j + 11) - .5) * .5); } continue; }
      const shut = status==='shut', jolt = at?.some(post=>post.hold>0) && f.men.some(a => a.state === 'hack' && g.ids.includes(a.goal)) ? Math.sin(time * 31) * .012 : 0;
      for (const e of [-1, 1]) {
        const [x,z] = shut ? along(e*.124, jolt) : along(e*.24, 0), angle = shut ? g.turn : g.turn + Math.PI/2;
        lay(wood, x, y + g.height/2, z, angle, .018, g.height, .247);
        for (const h of [.22,.78]) lay(wood, x, y + g.height*h, z, angle, .038, .018, .246);
      }
    }
    if (f) for (const l of f.ladders) {
      const ramp=layout.ladder(l);
      if (!ramp) continue;
      const {a,b}=ramp, dx=b.x-a.x, dz=b.z-a.z, rise=b.y-a.y;
      const len=Math.hypot(dx,dz), turn=Math.atan2(dx,dz), pitch=-Math.atan2(rise,len), mid=between(a,b,.5);
      for (const o of [-.03,.03]) lay(wood,mid.x+Math.cos(turn)*o,mid.y,mid.z-Math.sin(turn)*o,turn,.009,.009,Math.hypot(len,rise),pitch);
      for (let j=1;j<10;j++) {
        const r=between(a,b,j/10);
        lay(wood,r.x,r.y,r.z,turn,.06,.006,.006);
      }
    }
    if (camp) for (let i = 0; i < camp.tents; i++) { const a = i / camp.tents * 6.283, x = camp.x + Math.cos(a) * .95, z = camp.z + Math.sin(a) * .95; lay(tents, x, ground(x, z) + .1, z, a, .4, .2, .3); }
    for (const p of flights) {
      if (p.t<1) p.t=Math.min(1,p.t+dt*2.1); else p.stuck+=dt;
      const {x,y,z}=between(p.start,p.end,p.t);
      const slope=Math.atan2(p.end.y-p.start.y+4*p.arc*(1-2*p.t),p.length);
      lay(darts,x,y+4*p.arc*p.t*(1-p.t),z,p.turn,.0035*p.size,.0035*p.size,.14*p.size,-slope);
    }
    flights = flights.filter(p => p.stuck < 40); dust.update(dt);
    for (const mesh of batches.values()) uploadTroop(mesh);
    for (const mesh of [wood, burnt, darts, tents, stains]) mesh.visible = mesh.count > 0;
  }
  return { group, setWorld, play, update, focus, stand, get live() { return live; }, get counts() { return { men: cast.length, drawn }; },
    dispose() { host.scene.remove(group); for (const b of batches.values()) { b.geometry.dispose(); b.dispose(); } for (const {material,depth} of portrait.values()) { material.map.dispose(); material.dispose(); depth.dispose(); } for (const mesh of [wood, burnt, darts, tents, stains]) mesh.dispose(); for (const x of [timber, char, linen, gore, skin.material, skin.depth, dust.mesh.material]) x.dispose(); dust.mesh.geometry.dispose(); poses.texture.dispose(); } };
}
