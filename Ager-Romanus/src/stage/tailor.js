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
  hastatus: [.58,.196,BELT|GRIP|BOOTS], veles: [.66,0,BELT|GRIP], velesCap: [.66,0,BELT|GRIP],
  bellator: [.72,0,BARE|GRIP|BOOTS|BREECHES], italicus: [.729,0,GRIP|BOOTS],
  iberus: [.68,.19,BELT|GRIP|BOOTS], libycus: [.68,0,GRIP], pirata: [.70,0,GRIP]
};

// A continuous upper wrap. The low side of the toga passes under the right
// arm and the fold comes over the left shoulder. Do not pin it there.
// The hooded cloak falls lower and closes centrally, a sagum is gathered
// just at the shoulder. The same shoulder and waist weights as the tunic
// keep the surfaces together when somebody bends to make a point.
function wrap(kind, fine) {
  const robe = cuts[kind][2] & ROBE, short = ['sagatus','bracatus','senex'].includes(kind);
  const women = cuts[kind][2] & DRESS, hood = kind === 'paenula', checked = kind === 'bracatus';
  const sides = fine ? 48 : 24, steps = fine ? 16 : 9, xyz = [], tie = [], dye = [], faces = [];
  for(let j = 0; j <= steps; j++) for(let i = 0; i < sides; i++) {
    const a = i * Math.PI * 2 / sides, s = Math.sin(a), c = Math.cos(a), t = j / steps;
    const front = Math.max(0,c), shoulder = Math.max(0,s), back = Math.max(0,-c);
    const top = robe ? 1.31 + .165*s - .058*front + .042*back :
      1.514 - .031*front + .006*s;
    const edgeHeight = robe ? .94 + .068*s - .048*front :
      short ? 1.29 + .075*s - .069*front - .07*back :
      hood ? .91 - .044*front : 1.10 + .168*s - .12*front;
    const drop = robe ? 0 : Math.min(1,1.58*back);
    const low = edgeHeight + ((women ? .74 : .81)-edgeHeight)*drop;
    const y = top + (low-top)*(robe ? t : Math.pow(t,1.42));
    const sag = Math.sin(t*Math.PI);
    const phase = t*(short ? 14 : 22) + 1.4*Math.sin(3*a + t) + .42*Math.sin(9*a);
    const ridge = Math.cos(phase) * (1 - .38*t) + .35*Math.cos(phase*2.1);
    const vertical = Math.cos(a*9 + t*2) + .4*Math.sin(5*a - 3*t);
    const fold = .012*(.65*ridge + (.32 + .63*t)*vertical);
    const bust = Math.max(0, 1 - Math.abs(1.335-y)*3.9);
    const width = (women ? .19 : .201) + .03*bust + .014*shoulder*sag + .019*(1-t) + drop*t*.052;
    const depth = .157 + .016*bust + .022*sag + .055*Math.max(0,1.20-y) + drop*t*.046;
    // Turn in the top at the shoulder and the lower edge into the folds.
    const shrink = j === steps ? .72 + drop*.2 : robe ? (j===0 ? .53 : 1) :
      .23 + .77*Math.min(1,5*t);
    xyz.push(s*(width+fold)*shrink, y + .007*vertical*sag, c*(depth+fold)*shrink - .002);
    const ao = (j===0 || j===steps ? .69 : .92) + 6*fold;
    const edge = j === 1 || j === steps-1;
    dye.push(ao,ao,ao, checked ? 2.4 : edge && kind !== 'toga' ? 2.32 : 2);
    tie.push(0,1,Math.max(0,Math.min(1,(y-1.08)*9)));
    if(j) {
      const l = j*sides+i, r = j*sides+(i+1)%sides;
      faces.push(l-sides, l, r-sides, r-sides, l, r);
    }
  }
  const g = new THREE.BufferGeometry();
  for(const [name,values,n] of [['position',xyz,3],['tie',tie,3],['dye',dye,4]]) g.setAttribute(name,new THREE.Float32BufferAttribute(values,n));
  g.setIndex(faces); g.computeVertexNormals();
  return g;
}

// The atelier's old diagonal roll breaks through the tunic in the close
// model. Retire only this section. The skirt is attached to the legs and
// the wrapped sleeve to the arm. Both remain visible beneath the new fold.
function finishCloth(g,kind,flags) {
  const {dye,tie} = g.attributes;
  if(flags & ROBE) {
    const keep = [], indices = g.index.array;
    for(let j=0;j<indices.length;j+=3) {
      const v = indices[j];
      if(tie.getX(v)===0 && tie.getY(v)===1 && Math.round(dye.getW(v))===2) continue;
      keep.push(v,indices[j+1],indices[j+2]);
    }
    g.setIndex(keep);
  }
  for(let i=0;i<dye.count;i++) {
    const slot = dye.getW(i);
    if(kind==='toga' && Math.round(slot)===2) dye.setW(i,2);
    // Cover the shoulder caps and upper sleeves beneath the mantle.
    const arm = tie.getX(i);
    if(flags & CLOAK && Math.round(slot)===1 && (arm===1 || arm===3 || arm===5)) dye.setW(i,2);
    if(kind==='bracatus' && Math.round(dye.getW(i))===2) dye.setW(i,2.4);
    // Livy 22.46.6 describes the Iberian soldiers at Cannae with purple edging.
    // Dye the cuff and hem themselves, not a separate hoop clipping the legs.
    if(kind==='iberus' && slot>1.2 && slot<1.5) dye.setXYZ(i,.22,.036,.11);
  }
}

export function tailoredBody(kind, fine) {
  const core=streetCore(), [hem,sleeve,flags]=cuts[kind];
  // The continuous wrap already includes the back. Never draw the
  // atelier's separate rear panel through it.
  const ptr=core.tailor(fine,hem,sleeve,flags & ~CLOAK), count=core.garment_vertices();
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
  finishCloth(g, kind, flags);
  g.computeVertexNormals();
  const pieces=streetFittings(kind, fine);
  if(flags & (CLOAK|ROBE)) pieces.push(wrap(kind,fine));
  // Pin a curved buckle to each ankle strap. It travels with the shin,
  // under the greave, and stays on the foot throughout the stride.
  if (fine && hem > .09) for (const side of [-1,1]) {
    const bone = side > 0 ? 8 : 10;
    pieces.push(part(new THREE.TorusGeometry(.011,.0019,4,10),bone,['#b4844a',-2],
      placed(.132*side,.105,-.006,-.12,side*Math.PI/2,0,1.22,.78,1)),
      part(new THREE.CylinderGeometry(.0014,.0014,.016,5),bone,['#b4844a',-2],
        placed(.133*side,.105,-.004,Math.PI/2)));
  }
  if(flags&BELT) {
    // Brass plate, leather tongue and a punched stud.
    pieces.push(part(new THREE.BoxGeometry(.061,.039,.011),0,['#b98343',-2],placed(0,1.055,.129)),
      part(new THREE.BoxGeometry(.046,.025,.009),0,['#602e16'],placed(.003,1.055,.135)),
      part(new THREE.SphereGeometry(.006,7,5),0,['#dca95e',-2],placed(.008,1.055,.14)));
  }
  if (fine && (flags & BELT)) {
    for (const side of [-1,1]) for (const i of [1,2,3]) {
      const a = side*(.17+.18*i);
      pieces.push(part(new THREE.SphereGeometry(.004,6,4),0,['#c8914f',-2],
        placed(.17*(flags & DRESS ? .91 : 1)*Math.sin(a),1.055+.004*Math.sin(a),.13*Math.cos(a),0,a,0,1,1,.56)));
    }
  }
  if (['sagatus','bracatus'].includes(kind)) {
    // A plain bow fibula set through both folds over the shoulder.
    const at = placed(.125,1.414,.154,0,.51,.38);
    pieces.push(part(new THREE.CylinderGeometry(.003,.003,.064,6),1,['#926431',-2],at),
      part(new THREE.TorusGeometry(.029,.004,6,11,Math.PI),1,['#d8aa66',-2],at.clone().multiply(placed(0,0,0,0,-Math.PI/2,-Math.PI/2,1,.54,1))),
      part(new THREE.SphereGeometry(.007,7,5),1,['#c58a4b',-2],at.clone().multiply(placed(0,.028,0))));
  }
  if(kind==='rusticus')pieces.push(part(new THREE.TorusGeometry(.105,.007,5,22),2,['#7b542c'],placed(0,1.761,-.009,Math.PI/2-.06)));
  if(kind==='saccarius'){
    // Gather one end of the sack into each hand, over the shoulder.
    const flax=['#b9a67e'], fold=ripple(.009,[[37,11,13],[0,25]]);
    pieces.push(sculpt([mass([0,1.48,-.215],[.328,.18,.162],1,flax,{fold}),
      ...[-1,1].map(s=>limb([s*.197,1.53,-.181],[s*.224,1.64,-.081],.108,.026,1,flax,{fold}))],fine?.026:.038));
    for(const s of [-1,1]) pieces.push(part(new THREE.TorusGeometry(.044,.006,5,12),1,['#80592f'],placed(s*.22,1.61,-.107,Math.PI/2+.72)));
  }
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
