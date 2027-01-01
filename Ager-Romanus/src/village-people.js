import * as THREE from 'three';
import { noise } from './scene-model.js';
import { mannersOf, mannersFrom, bodyFor, dressFor, headFor, greyOf } from './local-life.js';
import { person, bodyRig, CLIPS } from './stage/creatures.js';
import { wholeHead } from './stage/heads.js';
import { bodyMaterial, Poses, sculpt, troop, weld } from './stage/sculpt.js';

// Local movements at the loom and the work board, using the same skeleton
// and cloth dyes as residents on the streets. Hands meet at alternate heights.
function gesture(action,t) {
  const p=t-Math.floor(t), swing=Math.sin(Math.PI*2*p);
  if (action==='weave') return {
    ...CLIPS.stand(p),1:[.055,.045*swing,0],2:[.09*swing,.08*swing,0],
    3:[-1.04-.17*swing,0,-.09],4:[-.67+.16*swing,.08,0],
    5:[-.91+.17*swing,0,.09],6:[-.61-.12*swing,-.04,0]
  };
  if (action==='trade') return {
    ...CLIPS.stand(p),1:[.15,.09*swing,0],2:[.13,.07*swing,0],
    3:[-.39-.13*swing,0,-.04],4:[-.59+.13*swing,.2,0],
    5:[-.41,0,.08],6:[-.55,-.11,0]
  };
  return CLIPS[action](p);
}

// As with the shared body shapes, keep one head per hair and cap.
const heads=new Map();
function faceFor(name,covered) {
  const hair=name==='tower'?'knot':name;
  const key=hair+'/'+covered;
  if(!heads.has(key)) {
    // Keep beards below caps, without knots and scarves growing through.
    const head=wholeHead(hair);
    const visible=p=>p.dye[1]!==2 && (p.dye[1]!==3 ||
      ((hair==='beard'||hair==='greybeard') && (p.c??p.a)[1]<1.64));
    heads.set(key,sculpt(covered?head.filter(visible):head,.012));
  }
  return heads.get(key).clone();
}

export function villagePeople(group,world,seat) {
  const local=mannersFrom(mannersOf(world),seat.tradition.dress);
  const poses=new Poses(bodyRig(),seat.activity.length), skin=bodyMaterial(poses,{street:true});
  const personAt=seat.activity.map(({x,y,z,turn,role,action,seed},i)=>{
    const kind=bodyFor(local,role,seed);
    const covered=['rusticus','paenula','palla','punicus'].includes(kind);
    const hair=headFor(local,kind,role,seed,role==='elder'||greyOf(kind,seed));
    const wear=dressFor(local,kind,seed);
    if (role==='elder') wear[2]='#aaa091';
    const body=person(kind,.044,true).clone();
    const model=weld(body,faceFor(hair,covered));
    const mesh=troop(model,skin,1);
    model.dispose();
    const d=new THREE.Object3D();
    d.position.set(x,y-.0015,z);
    d.rotation.y=turn;
    d.scale.setScalar(.091+.009*noise(seed,73));
    d.updateMatrix();
    mesh.name='country/resident/'+role;
    mesh.setMatrixAt(0,d.matrix);
    mesh.userData.dress(0,...wear);
    mesh.userData.rows.setX(0,i);
    group.add(mesh);
    return { mesh,action,phase:noise(seed,37),pace:.18+noise(seed,41)*.17 };
  });
  let last=-1;
  function update(t) {
    if (last===t) return;
    last=t;
    personAt.forEach(({action,pace,phase},i)=>poses.set(i,gesture(action,t*pace+phase)));
  }
  update(0);
  return {update,dispose() {
    for (const {mesh} of personAt) {
      group.remove(mesh);
      mesh.geometry.dispose();
      mesh.dispose();
    }
    skin.material.dispose();
    skin.depth.dispose();
    poses.texture.dispose();
  }};
}
