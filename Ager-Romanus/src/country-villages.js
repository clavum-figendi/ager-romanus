// Border settlements live on the same terrain as the roads, fields and riders.
// Only the closest inhabited place gets finished walls, tools and people.
import * as THREE from 'three';
import { VILLAGE, villagesOn } from './border-villages.js';
import { inward } from './country-land.js';
import { yardLife, yardSoil } from './village-yard.js';
import { clamp, noise } from './scene-model.js';
import { HOME_COUNT, GATE_RADIUS, planVillage } from './village-plan.js';
import { villageShape, villageMaterial, villageShadows } from './village-art.js';
import { villagePeople } from './village-people.js';

/** The way of a village to the town: over open ground to the nearest point of a road that can be reached dry-shod, and by that road to the walls (`inner`, the part of each road on the town's own map: a road that ends at a river without a bridge is taken only where there is no other). `track` is the part that needs a path of its own. */
function wayOf(land, { x, y: z }, roads, inner) {
  const dry = (u, v) => land.at(u, v) > .035 && land.riverAt(u, v) > .5;
  for (const { line, n: road, k } of roads.flatMap((line, n) => line.map(([u, v], k) => ({ line, n, k, far: Math.hypot(u - x, v - z) + (inner[n].length > 1 ? 0 : 50) }))).sort((a, b) => a.far - b.far).slice(0, 90)) {
    const [u, v] = line[k], long = Math.hypot(u - x, v - z), n = Math.max(2, Math.ceil(long / 1.3)), bend = (noise(k, 71) - .5) * Math.min(5, long * .16), track = [];
    for (let i = 0; i <= n; i++) { const t = i / n, off = Math.sin(t * Math.PI) * bend; track.push([x + (u - x) * t - (v - z) / long * off, z + (v - z) * t + (u - x) / long * off]); }
    if (track.every(p => dry(...p))) return { track, path: [...track, ...line.slice(0, k).reverse(), ...inner[road].slice(1)] };
  }
  return null;
}
// The country roads are sparse polylines. Add vertices where the path
// climbs or falls, and keep the approach in a straight line through the gate.
function approach(seat, way, centre, land) {
  const { x, y:z } = seat;
  const [u,v] = way?.track.find(([a,b]) => Math.hypot(a-x,b-z) >= GATE_RADIUS)
    ?? way?.track.at(-1) ?? [centre.x,centre.z];
  const home = Math.atan2(u-x, v-z);
  if (way) {
    const i = way.track.findIndex(p => p[0] === u && p[1] === v);
    for (let k = 1; k < i; k++) {
      way.track[k][0] = x + (u-x)*k/i;
      way.track[k][1] = z + (v-z)*k/i;
    }
    return { home, ...way };
  }
  // A community isolated by water can still have a path out to the fields.
  // Do not invent a bridge or an itinerary through the water for the traders.
  const track = [[x,z]];
  for (let r=.5; r<=6; r+=.5) {
    const a = x + r*Math.sin(home), b = z + r*Math.cos(home);
    if (land.at(a,b) <= .04 || land.riverAt(a,b) < .5) break;
    track.push([a,b]);
  }
  return { home, track, path:null };
}

function earth(seat, material, visiting=false) {
  const { x, y:z, track, ground } = seat, position = [], along = [], index = [];
  const put = (u,v,across,on,lift=0) => {
    position.push(u,ground(u,v)+lift,v);
    along.push(across,on);
    return position.length/3-1;
  };
  const rim = visiting?84:44, rings = visiting?42:16;
  for (let k=0; k<=rings; k++) for (let i=0; i<=rim; i++) {
    const a=i/rim*Math.PI*2, r=k/rings;
    const at=put(x+Math.cos(a)*r*VILLAGE,z+Math.sin(a)*r*VILLAGE,r,-1);
    if (k && i) {
      if (k>1) index.push(at-rim-2,at-rim-1,at-1);
      index.push(at-rim-1,at,at-1);
    }
  }
  let dist=0, prev=null;
  for (let i=1;i<track.length;i++) {
    const [a,b]=track[i-1], [c,d]=track[i], len=Math.hypot(c-a,d-b);
    if (!len) continue;
    const steps=Math.ceil(len/.29);
    for (let j=0; j<=steps; j++) {
      if (j===0 && i!==1) continue;
      const u=a+(c-a)*j/steps, v=b+(d-b)*j/steps;
      if (prev) dist+=Math.hypot(u-prev[0],v-prev[1]);
      const half=.214+.014*Math.sin(dist*3.1);
      for (const sign of [-1,1]) {
        const at=put(u-(d-b)*half*sign/len,v+(c-a)*half*sign/len,sign,dist,.004);
        if (prev && sign===1) index.push(at-3,at-2,at-1,at-2,at,at-1);
      }
      prev=[u,v];
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  g.setAttribute('along',new THREE.Float32BufferAttribute(along,2));
  g.setIndex(index);
  g.computeVertexNormals();
  const mesh=new THREE.Mesh(g,material);
  mesh.name='country/village-track';
  mesh.renderOrder=1;
  mesh.receiveShadow=true;
  return mesh;
}

function buildings(group, seats, solid, near) {
  const buckets = new Map();
  for (const seat of seats) for (const item of seat.lots) {
    if (!near && Math.max(item.w,item.d)<.16) continue;
    const variant = near ? item.variant : 0;
    const key = item.kind + '/' + variant;
    if (!buckets.has(key)) buckets.set(key,{ kind:item.kind, variant, items:[] });
    buckets.get(key).items.push({ seat,item });
  }
  const d=new THREE.Object3D(), tint=new THREE.Color();
  const batches=Array.from(buckets.values(),({ kind,variant,items })=>{
    const mesh=new THREE.InstancedMesh(villageShape(kind,variant,near),solid,items.length);
    mesh.name='country/villages/'+kind;
    mesh.receiveShadow=true;
    mesh.castShadow=near;
    group.add(mesh);
    return { mesh,items };
  });
  const show=hidden=>{
    for (const { mesh,items } of batches) {
      // Compact the live instances, avoiding singular normal matrices for
      // empty lots and stray bounding volumes at the origin.
      let n=0;
      for (const { seat, item:o } of items) {
        if (seat===hidden || o.need>=seat.count) continue;
        d.position.set(o.x,o.y,o.z);
        d.rotation.set(0,o.turn,0);
        d.scale.setScalar(o.size);
        d.updateMatrix();
        // A local shear keeps the uprights vertical on sloping campsites.
        d.matrix.elements[1]=o.roll*o.size;
        d.matrix.elements[9]=o.pitch*o.size;
        mesh.setMatrixAt(n,d.matrix);
        mesh.setColorAt(n++,tint.setScalar(o.shade));
      }
      mesh.count=n;
      mesh.visible=n>0;
      mesh.instanceMatrix.needsUpdate=true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate=true;
      mesh.computeBoundingSphere();
    }
  };
  return { show, dispose() {
    for (const { mesh } of batches) {
      group.remove(mesh);
      mesh.geometry.dispose();
      mesh.dispose();
    }
  } };
}

/**
 * Each seat supplies entry, gate, ground and blocked in country coordinates.
 * The track runs from the centre outwards. The complete path to town is null
 * if there is no dry connection. Dates and borders remain read-only.
 */
export function countryVillages(world, land, look, roads, base = land.at) {
  const group=new THREE.Group(), seats=villagesOn(world,land,roads);
  const soil=yardSoil(look.earth), farMaterial=villageMaterial(false);
  const inner=roads.map(line=>inward(world.map,line[0]).reverse());
  group.name='country/villages';
  for (const seat of seats) {
    Object.assign(seat,approach(seat,wayOf(land,seat,roads,inner),land.centre,land));
    planVillage(seat,seat.home,base,world.seed??0);
    seat.earth=earth(seat,soil);
    group.add(seat.earth);
  }
  const ground=(x,z)=>{
    for (const seat of seats) if (seat.active && Math.abs(x-seat.x)<=VILLAGE && Math.abs(z-seat.y)<=VILLAGE) return seat.ground(x,z);
    return base(x,z);
  };
  const distant=buildings(group,seats,farMaterial,false);
  let focus=null, close=null, people=null, shadows=null, yard=null, fineMaterial=null;
  function change(seat) {
    if(focus) {
      group.remove(focus.apron);
      focus.apron.geometry.dispose();
      focus.apron=null;
      focus.earth.visible=focus.active;
    }
    close?.dispose();
    people?.dispose();
    shadows?.dispose();
    yard?.dispose();
    close=people=shadows=yard=null;
    focus=seat;
    if (focus) {
      // Sample more points where the visitor can see the feet against
      // sloping ground, restoring the cheap surface on departure.
      focus.earth.visible=false;
      focus.apron=earth(focus,soil,true);
      group.add(focus.apron);
      fineMaterial??=villageMaterial(true);
      close=buildings(group,[focus],fineMaterial,true);
      close.show();
      shadows=villageShadows(group,focus);
      yard=yardLife(group,focus,look);
      people=villagePeople(group,world,focus);
    }
    distant.show(focus);
  }
  function set(w) {
    let changed=false, refresh=false;
    for (const seat of seats) {
      const p=w.settlement.realm.peoples[seat.id];
      const count=p?.strength ? clamp(Math.round(4+p.strength/5),5,HOME_COUNT) : 0;
      seat.p=p;
      if (seat.count===count) continue;
      seat.active=seat.earth.visible=count>0;
      seat.count=count;
      changed=true;
      if (seat===focus) refresh=true;
    }
    if (refresh) change(focus.active?focus:null);
    else if (changed) distant.show(focus);
    return changed;
  }
  function update(camera,timeSeconds=0,reducedMotion=false) {
    const pos=camera?.position??camera;
    const near=pos&&seats.find(s=>s.active && Math.hypot(pos.x-s.x,pos.z-s.y,(pos.y??s.ground(s.x,s.y))-s.ground(s.x,s.y))<(s===focus?10:9));
    if ((near??null)!==focus) change(near??null);
    people?.update(reducedMotion?0:timeSeconds);
    return !!focus;
  }
  function dispose() {
    change(null);
    distant.dispose();
    for (const s of seats) s.earth.geometry.dispose();
    soil.dispose();
    farMaterial.dispose();
    fineMaterial?.dispose();
  }
  set(world);
  return { group,seats,set,ground,update,dispose };
}
