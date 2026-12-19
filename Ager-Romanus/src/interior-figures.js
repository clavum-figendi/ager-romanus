// The people within doors, drawn. interior-plan.js says who is in a room at an hour and what they are doing;
// this gives each of them a body and keeps it alive: they breathe, turn their heads to whoever comes in, work the
// loom, stir the pot, write, pray, throw dice, and walk out by the door when they have been answered.
//
// Dress is a visual convention. Colour and cut vary with role, means and occasion.
//  - the toga, a great curved cloth of undyed wool worn over the left shoulder and under the right arm, on citizens
//    who come on business; a belted tunic to the knee on men at work; darker, shorter stuff on slaves and the poor;
//  - women in a long tunic with a mantle (palla) over the shoulders, and over the head when they pray;
//  - clean-shaven faces follow an urban fashion, not a universal rule (Varro, Rust. 2.11.10).
// Presentation only. The figures read a plan and never touch the world.
import { headGeometry, faceMap, sampleMap, blink } from './portrait-mesh.js';
import * as THREE from 'three';

const SKIN = ['#b77854','#c58764','#bc8666','#bf8969','#c68866','#c28969'];
const HAIR = ['#362417','#221912','#71655c','#32251c','#382519','#78675c'];
// Wool as it came: undyed creams, greys and browns; a few colours from madder, weld and woad for those who could pay.
const TUNIC = ['#b9a888', '#a08a66', '#c9bca0', '#96866a', '#b29a74'], WORK = ['#6e5a44', '#5b5347', '#75644e', '#4f4a40'], DYED = ['#9a5a48', '#b8964e', '#6f8091', '#7a8a5e', '#a06a52'], MANTLE = ['#d8cdb4', '#8a6f52', '#b7a98c', '#74624c'];
const TOGA = '#e9e2d0';
const hash = text => { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const ease = (from, to, k) => from + (to - from) * k;

/** Builds and animates the people of one interior. `scene` receives them; everything made is released by dispose. */
export function createFigures(scene, seed = 0) {
  const owned = [], materials = new Map(), figures = new Map();
  const keep = x => { owned.push(x); return x; };
  const weave=keep(sampleMap(0,2)), hide=keep(sampleMap(1)), bronze=keep(sampleMap(2));
  const portrait=keep(new THREE.MeshStandardMaterial({map:keep(faceMap()),roughness:.89,color:0xeee7db}));
  function mat(color, more={}) {
    const key=color+JSON.stringify(more);
    if (!materials.has(key)) {
      const map=more.side===THREE.DoubleSide || color===TOGA ? weave : more.metalness ? bronze : null;
      const m=keep(new THREE.MeshStandardMaterial({color,map,roughness:.96,...more}));
      if (map===weave) m.color.multiplyScalar(1.25);
      materials.set(key,m);
    }
    return materials.get(key);
  }
  const leather = keep(new THREE.MeshStandardMaterial({map:hide,roughness:.72}));
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(keep(g), m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
  // Folds open below a belt and disappear where the cloth lies taut across the shoulders.
  function lathe(pts, m, start = 0, length = Math.PI * 2, depth = .62) {
    const g = new THREE.LatheGeometry(pts.map(([x,y]) => new THREE.Vector2(x,y)), 72, start, length);
    const v = g.attributes.position;
    for (let i=0; i<v.count; i++) {
      const x=v.getX(i), y=v.getY(i), z=v.getZ(i), a=Math.atan2(x,z);
      const tuck = .51*Math.sin(13*a+y)+.32*Math.sin(19*a-y*2)+.17*Math.sin(7*a+.4);
      const scale = 1 + tuck*(y < .98 ? .105 : .04);
      v.setXYZ(i,x*scale,y+(y < .9 ? .012*Math.sin(6*a) : 0),z*scale);
    }
    g.computeVertexNormals();
    const o = mesh(g,m);
    o.scale.z = depth;
    return o;
  }
  function oval(parent, material, x,y,z, width,height,depth, tilt=0) {
    const o = mesh(new THREE.SphereGeometry(1,10,7),material,x,y,z);
    o.scale.set(width,height,depth); o.rotation.z=tilt; parent.add(o);
    return o;
  }
  const brass = mat('#c09348',{metalness:.6,roughness:.36});
  const limb = (r0, r1, length, m) => { const o = mesh(new THREE.CylinderGeometry(r0, r1, length, 8), m); o.position.y = -length / 2; return o; };

  // A continuous strip of fabric across the body and over the shoulder, in
  // local metres. The loose lower edge sags most at the centre of the torso.
  function drape(material, side, height) {
    const pos=[],uv=[],tri=[];
    for (let j=0;j<=32;j++) {
      const t=j/32;
      for(let i=0;i<=64;i++) {
        const a=i/64*Math.PI*1.72-.93*Math.PI;
        const lift=(Math.sin(a)+1)*.5;
        const y=1.145+lift*.285-height*t*(1.12-.72*lift)+.026*Math.sin(2*a+.3)-.047*Math.cos(a)*t;
        const fold = .009*Math.cos(23*t+1.6*Math.sin(a))+.004*Math.sin(47*t+3*a);
        const width=.236+.013*t+fold;
        pos.push(side*width*Math.sin(a),y,(.177+fold)*Math.cos(a));
        uv.push(t,i/22);
        const k=j*65+i;
        if(i&&j)tri.push(k-66,k-65,k,k-66,k,k-1);
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(tri);g.computeVertexNormals();
    return mesh(g,material);
  }

  function build(p) {
    const h = hash(`${seed}/${p.id}`), pick = (list, salt = 0) => list[(h >>> salt) % list.length];
    const woman = p.role === 'woman' || p.dress === 'palla' || p.dress === 'workwoman', seated = p.pose === 'sit', long = woman || p.dress === 'toga';
    const index = (woman ? 3 : 0) + (h % 3);
    const skin = mat(SKIN[index]), hair = mat(HAIR[index]);
    skin.color.set(SKIN[index]).multiplyScalar(.69);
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
    const neckband=mat(p.dress==='toga'?'#9c8560':pick(DYED,8),{side:THREE.DoubleSide});
    upper.add(lathe([[.106,1.447],[.078,1.462],[.06,1.465]],neckband,0,Math.PI*2,.68));
    upper.add(lathe([[.064,1.462],[.048,1.47]],skin,0,Math.PI*2,.82));
    if (!long || seated) { const belt = mesh(new THREE.CylinderGeometry(.172, .172, .035, 16), mat(p.dress === 'work' ? '#3a2c20' : '#6a4a30'), 0, 1.0, 0); belt.scale.z = .62; upper.add(belt); }
    if (!long && !seated) {
      for (const y of [.525,.55]) {
        const radius = .22 - (y-.5)*.11;
        upper.add(lathe([[radius,y],[radius,y+.012]],mat(pick(DYED,11),{side:THREE.DoubleSide})));
      }
      upper.add(mesh(new THREE.BoxGeometry(.045,.03,.01),brass,.012,1,.109));
    }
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
      const toe = seated ? .46 : .045;
      oval(hip,skin,0,seated ? -.44 : -.46,toe,.043,.039,.096);
      for (const offset of [-.018,.048]) hip.add(mesh(new THREE.BoxGeometry(.09,.013,.024),leather,0,seated ? -.409 : -.429,toe+offset));
      legs.push(hip);
    }
    // The toga: a second skin of heavy cloth, open at the right arm, with the roll that crosses the chest.
    if (p.dress === 'toga') {
      const wool = mat(TOGA, { side: THREE.DoubleSide }), gap = 1.5, from = seated ? .86 : .2;
      upper.add(lathe([[seated ? .22 : .27, from], [.255, .6], [.23, 1.0], [.235, 1.24], [.234, 1.35], [.194,1.404],[.095, 1.45]].filter((q, i) => i === 0 || q[1] > from), wool, Math.PI * 1.5 + gap / 2, Math.PI * 2 - gap, .66));
      upper.add(drape(wool,1,.26));
      if (seated) { const lap = mesh(new THREE.BoxGeometry(.4, .09, .44), wool, 0, .92, .2); upper.add(lap); }
    }
    if (woman && p.dress !== 'workwoman') {
      const mantle = mat(pick(MANTLE, 7), { side: THREE.DoubleSide });
      upper.add(lathe([[.24, .72], [.215, 1.0], [.215, 1.22], [.225, 1.36], [.14, 1.45]], mantle, Math.PI * .25, Math.PI * 1.45, .68));
      upper.add(drape(mantle,-1,.16));
      oval(upper,brass,-.146,1.376,.149,.023,.023,.009);
      oval(upper,mat('#64362c'),-.146,1.376,.158,.014,.014,.006);
      if (p.act === 'pray' || p.id === 'domina') { const veil = mesh(new THREE.SphereGeometry(.123, 12, 9, 0, Math.PI * 2, 0, Math.PI * .62), mantle, 0, 1.585, -.018); veil.rotation.x = -.5; veil.userData.head = true; upper.add(veil); }
    }
    // Head and hair.
    const head = new THREE.Group(); head.position.set(0, 1.5, 0); upper.add(head);
    upper.add(mesh(new THREE.CylinderGeometry(.045, .052, .1, 8), skin, 0, 1.47, 0));
    const face = mesh(headGeometry(index,true),portrait);
    head.add(face);
    if (woman) {
      oval(head,hair,0,.088,-.106,.054,.047,.039);
      for (let i=0;i<8;i++) oval(head,hair,.034*Math.cos(i*.79),.088+.036*Math.sin(i*.79),-.123,.017,.017,.021);
    }
    for (const s of [-1,1]) {
      oval(head,skin,s*.074,.076,-.001,.011,.029,.017,-s*.13);
      oval(head,mat('#71392a'),s*.081,.076,.005,.004,.016,.009);
      oval(head,skin,s*.084,.075,.009,.003,.012,.004,.13*s);
      if (p.dress==='palla') oval(head,brass,s*.076,.046,.005,.005,.011,.005);
    }
    for (const o of [...upper.children]) if (o.userData.head) { upper.remove(o); o.position.y -= 1.5; head.add(o); }
    // Arms: a sleeve to the elbow, a bare forearm.
    const arms = [];
    for (const s of [-1, 1]) {
      const shoulder = new THREE.Group(); shoulder.position.set(s * .205, 1.345, 0); upper.add(shoulder);
      oval(shoulder,cloth,0,-.015,0,.062,.07,.075);
      shoulder.add(mesh(new THREE.CylinderGeometry(.059,.061,.015,24),neckband,0,-.235,0));
      shoulder.add(limb(.061, .057, .25, p.dress === 'toga' && s > 0 ? mat(TOGA) : cloth));
      const elbow = new THREE.Group(); elbow.position.y = -.27; shoulder.add(elbow); elbow.add(limb(.034, .023, .24, skin));
      oval(elbow,skin,0,0,0,.035,.038,.035);
      oval(elbow,skin,0,-.262,0,.025,.042,.034);
      oval(elbow,skin,-s*.021,-.265,.021,.012,.028,.012,-s*.45);
      for (let j=0;j<4;j++) oval(elbow,skin,-s*.008,-.301+.004*Math.abs(j-1),.017*(j-1.5),.01,.026,.009,-s*.28);
      if (p.dress==='palla') elbow.add(mesh(new THREE.CylinderGeometry(.029,.029,.012,12),brass,0,-.218,0));
      arms.push({ shoulder, elbow });
    }
    const [right, left] = arms;   // facing +z, the right hand is on the -x side
    // What the hands are busy with.
    if (p.act === 'stir') { const spoon = limb(.012, .012, .5, mat('#8a6a44')); spoon.position.y = -.5; right.elbow.add(spoon); }
    if (p.act === 'write') right.elbow.add(mesh(new THREE.CylinderGeometry(.005, .003, .12, 5), mat('#8a6a2c', { metalness: .6, roughness: .5 }), 0, -.3, .02));
    if (p.act === 'work') { const haft = limb(.014, .014, .3, mat('#8a6a44')); haft.position.set(0, -.36, .05); haft.rotation.x = -1.2; right.elbow.add(haft); }
    root.position.set(p.x, 0, p.z); root.rotation.y = p.turn; root.userData = { label: p.label, text: p.text, person: p };
    return { person: p, root, body, upper, head, face, legs, right, left, phase: (h % 628) / 100, seated, turn: p.turn, leaving: null, gone: false, look: 0 };
  }

  // The rest of each trade: where the arms come back to, as [shoulder x, shoulder z, elbow x] for right and left.
  const REST = {
    wait: [[.05, .06, -.12], [.05, -.06, -.12]], toga: [[.04, .08, -.1], [-.42, -.12, -1.45]], sit: [[-.42, .1, -1.25], [-.42, -.1, -1.25]],
    weave: [[-1.3, 0, -.35], [-1.05, 0, -.6]], stir: [[-.78, 0, -.7], [.05, -.08, -.2]], write: [[-.55, .12, -1.25], [-.5, -.15, -1.3]],
    work: [[-.9, 0, -.9], [-.75, -.1, -1.0]], pray: [[-2.15, .42, -.45], [-2.15, -.42, -.45]], dice: [[-.9, .1, -1.0], [-.45, -.1, -1.25]]
  };
  function pose(f, t, eye) {
    const p = f.person, u = t + f.phase, walking = !!f.leaving;
    blink(f.face.geometry, Math.max(0,1-Math.abs((u%4.7)-2.3)/.1));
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
          if (f.leaving.at === path.length) { scene.remove(f.root); figures.delete(id); continue; }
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
