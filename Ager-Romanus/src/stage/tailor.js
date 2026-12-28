// The same cut is used for all instances of a garment. Dye, embroidery,
// body proportions and poses are supplied separately for every wearer.
import * as THREE from 'three';
import { streetCore } from '../street-core.js';
import { part, placed, weld, sculpt, mass, limb, ripple, cutaway, folds } from './sculpt.js';
import { streetFittings } from './creatures.js';

const ROBE=1, ARMOUR=2, BARE=4, CLOAK=8, DRESS=16, BELT=32, GRIP=64, BOOTS=128, BREECHES=256;
// Lengths are metres above the ground at the hem, and down the arm.
export const cuts = {
  tunica: [.52,.192,BELT], rusticus: [.64,0,BELT], paenula: [.58,.285,CLOAK|BOOTS],
  toga: [.24,.181,ROBE], himation: [.28,.153,ROBE], sagatus: [.62,.2,CLOAK|BELT],
  palla: [.052,.28,DRESS|CLOAK], chiton: [.055,.131,DRESS|BELT],
  aquaria: [.10,.142,DRESS|BELT], corbularia: [.10,.205,DRESS|CLOAK],
  baiulus: [.66,0,BELT|GRIP], saccarius: [.68,0,BELT|GRIP], senex: [.38,.21,CLOAK|GRIP],
  punicus: [.20,.385,0], bracatus: [.72,.426,CLOAK|BOOTS|BELT|BREECHES],
  miles: [.56,.184,ARMOUR|GRIP|BOOTS], legionary: [.56,.184,ARMOUR|GRIP|BOOTS],
  hastatus: [.58,.196,BELT|GRIP|BOOTS], veles: [.66,0,BELT|GRIP],
  bellator: [.72,0,BARE|GRIP|BOOTS|BREECHES], italicus: [.729,0,GRIP|BOOTS],
  iberus: [.68,.19,BELT|GRIP|BOOTS], libycus: [.68,0,GRIP], pirata: [.70,0,GRIP]
};

export function tailoredBody(kind, fine) {
  const core=streetCore(), [hem,sleeve,flags]=cuts[kind];
  const ptr=core.tailor(fine,hem,sleeve,flags), count=core.garment_vertices();
  // Copy all three attributes and the index before the next Wasm call
  // can reuse these vectors or grow the shared street memory.
  const raw=new Float32Array(core.memory.buffer,ptr,count*10);
  const g=new THREE.BufferGeometry();
  let start=0;
  for (const [name,n] of [['position',3],['dye',4],['tie',3]]) {
    const attr=new Float32Array(count*n);
    for(let i=0;i<count;i++) for(let j=0;j<n;j++) attr[i*n+j]=raw[i*10+start+j];
    g.setAttribute(name,new THREE.BufferAttribute(attr,n));
    start+=n;
  }
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(core.memory.buffer,core.garment_indices(),core.garment_count()).slice(),1));
  g.computeVertexNormals();
  const pieces=streetFittings(kind);
  if(kind==='bracatus'){
    // The cloak is fastened across one shoulder. The fold runs
    // across the front, as on the distant version of this figure.
    pieces.push(sculpt([limb([.12,1.43,.055],[-.1,1.36,.097],.044,.05,1,['#ffffff',2])],fine?.019:.028));
  }
  if(flags&BELT) {
    // Brass plate, leather tongue and a punched stud.
    pieces.push(part(new THREE.BoxGeometry(.061,.039,.011),0,['#b98343'],placed(0,1.055,.129)),
      part(new THREE.BoxGeometry(.046,.025,.009),0,['#602e16'],placed(.003,1.055,.135)),
      part(new THREE.SphereGeometry(.006,7,5),0,['#dca95e'],placed(.008,1.055,.14)));
  }
  if (['palla','toga','himation','corbularia','bracatus'].includes(kind)) {
    // Bed the pin in the gathered wool, with the rim just proud of it.
    const z = (flags & ROBE) ? .103 : .081;
    pieces.push(part(new THREE.CylinderGeometry(.013,.016,.034,12),1,['#825325'],placed(.122,1.421,z-.02,Math.PI/2)));
    pieces.push(part(new THREE.TorusGeometry(.022,.0045,5,16),1,['#d5a252'],placed(.122,1.421,z)),
      part(new THREE.SphereGeometry(1,12,6),1,['#774022'],placed(.122,1.421,z,0,0,0,.019,.019,.011)),
      part(new THREE.SphereGeometry(.008,8,5),1,['#efc581'],placed(.122,1.421,z+.009)));
  }
  if(kind==='rusticus')pieces.push(part(new THREE.TorusGeometry(.105,.007,5,22),2,['#7b542c'],placed(0,1.761,-.009,Math.PI/2-.06)));
  if(kind==='saccarius')pieces.push(sculpt([mass([0,1.5,-.2],[.3,.17,.17],1,['#b9a67e'],{fold:ripple(.008,[[40,13]])})],.038));
  if(kind==='veles')pieces.push(sculpt([mass([0,1.74,-.01],[.098,.075,.12],2,['#6e6252']),
    mass([0,1.727,.084],[.045,.035,.05],2,['#6e6252']),limb([0,1.62,-.09],[0,1.2,-.13],.09,.1,1,['#6e6252'],{flat:.6}),
    ...[1,-1].map(s=>mass([s*.06,1.79,-.02],[.018,.035,.014],2,['#5a4f42']))],.021));
  if(['paenula','palla','corbularia'].includes(kind)){
    const cut=folds(cutaway(.009,1.5),ripple(.003,[[95,7,0,0,Math.PI/2]]));
    pieces.push(sculpt([mass([0,1.676,-.027],[.101,.125,.119],2,['#ffffff',2],{fold:cut}),
      limb([0,1.61,-.062],[0,1.415,-.073],.103,.13,1,['#ffffff',2],{fold:cut})],fine?.016:.024));
  }
  return pieces.length ? weld(g,...pieces) : g;
}
