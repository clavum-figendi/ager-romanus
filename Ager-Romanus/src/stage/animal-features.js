// The street grid is too coarse for the tips of horns, the inner ear
// and the glint of an eye. Fit these to bone 2 before batching the animal.
import * as THREE from 'three';
import { part, placed, tapered } from './sculpt.js';

// Centre of the orbit, yaw of its outward normal and radius, in model metres.
const orbits = {
  horse: [.078, 1.65, 1.065, 1.14, .018],
  ox: [.087, 1.37, 1.15, 1.06, .021],
  sheep: [.078, 1.52, 1.12, .94, .019],
  goat: [.066, 1.74, 1.08, .94, .019],
  dog: [.069, 1.60, 1.10, .84, .019],
  pig: [.115, 1.13, 1.20, .96, .019],
  hen: [.077, 1.71, 1.02, 1.24, .016],
  goose: [.074, 2.13, 1.02, 1.24, .016]
};

// A continuous tapered horn including the end which used to disappear
// below the resolution of the clay. The tip darkens towards the point.
function horn(side, ox, fine) {
  const path = ox
    ? [[.076,1.48,1], [.207,1.535,1.016], [.28,1.59,1.043], [.32,1.67,1.075], [.35,1.78,1.12]]
    : [[.05,1.81,.945], [.078,2.026,.842], [.1,2.12,.72], [.135,2.128,.595], [.16,2.08,.46]];
  const points = path.map(([x,y,z]) => new THREE.Vector3(x * side,y,z));
  const steps = fine ? 13 : 8, sides = fine ? 9 : 6;
  const shape = part(tapered(points,.037,steps,sides,1.75),2,[ox ? '#e2d7ba' : '#87755e']);
  const { dye } = shape.attributes;
  for (let i = 0; i < dye.count; i++) {
    const k = 1 - .94 * (Math.floor(i/(sides+1))/steps) ** 3;
    dye.setXYZ(i,dye.getX(i)*k,dye.getY(i)*k,dye.getZ(i)*k);
  }
  return shape;
}

// Ears flare at the rim and turn back in a cup. A dark fold runs from
// the ear canal to the tip. The two ears face slightly different ways.
function ear(side, base, tilt, length, width, dye, fine) {
  const [x,y,z] = base;
  const cup = new THREE.SphereGeometry(1, fine ? 12 : 8, fine ? 9 : 6);
  const p = cup.attributes.position, fold = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getY(i), w = p.getZ(i);
    const hollow = THREE.MathUtils.smoothstep(w,.38,.94);
    p.setXYZ(i, width * u * (1 - .26*v), (.5+.5*v)*length, width*(.54*w-.82*hollow-.26*v*v));
    fold[i] = hollow;
  }
  cup.computeVertexNormals();
  const shape = part(cup,2,['#ffffff',dye],placed(side*x,y,z,-.1,side*.34,-side*tilt + .063));
  const colour = shape.attributes.dye;
  for (let i = 0; i < p.count; i++) {
    const k = fold[i];
    colour.setXYZ(i,1-.48*k,1-.69*k,1-.78*k);
  }
  return shape;
}

export function animalFeatures(kind, cell, breed = kind) {
  const fine = cell < .05, pieces = [], [x,y,z,yaw,r] = orbits[kind];
  const ox = kind === 'ox', bird = kind === 'hen' || kind === 'goose';
  const grazer = ox || kind === 'goat' || kind === 'sheep';
  const oval = (dye,at) => pieces.push(part(new THREE.SphereGeometry(1,fine?10:7,fine?7:5),2,dye,at));
  for (const s of [-1,1]) {
    const at = placed(x*s,y,z,-.12,yaw*s,0,r);
    // A shaded socket, amber iris and glossy pupil. Sheep, goats and
    // cattle have horizontal pupils even when seen from the side.
    oval([bird ? '#653922' : '#37241a'],at.clone().multiply(placed(0,0,-.21,0,0,0,1.46,bird?1.44:1.19,.83)));
    oval([bird ? '#ca872e' : grazer ? '#96612f' : '#693c20',-3],at.clone().multiply(placed(0,0,.28,0,0,0,1,bird?1:.81,.67)));
    oval(['#100d09',-3],at.clone().multiply(placed(0,0,.79,0,0,0,grazer?.9:.58,grazer?.27:.58,.26)));
    if (fine) oval(['#ebddc0',-3],at.clone().multiply(placed(-.26,.24,.99,0,0,0,.119)));
    if (ox || kind === 'goat') pieces.push(horn(s, ox, fine));
    switch (kind) {
      case 'horse': {
        const long = breed === 'ass' ? .233 : breed === 'mule' ? .184 : .126;
        pieces.push(ear(s,[.047,1.74,.95],.26,long,.035,1,fine));
        oval(['#211817'],placed(s*.029,1.403,1.318,-.2,.7*s,0,.014,.018,.018));
        // Cheekpiece between the browband and the noseband, with bit ring.
        pieces.push(part(new THREE.BoxGeometry(.01,.279,.021),2,['#573320'],placed(s*.093,1.576,1.085,-.84,0,-.12*s)),
          part(new THREE.TorusGeometry(.032,.0045,5,14),2,['#c69555',-2],placed(s*.079,1.478,1.187,0,Math.PI/2)));
        break;
      }
      case 'ox':
        pieces.push(ear(s,[.09,1.42,.977],1.76,.19,.048,1,fine));
        oval(['#1c1512'],placed(s*.035,1.143,1.393,-.14,.42*s,.51*s,.016,.021,.011));
        break;
      case 'sheep':
      case 'goat': {
        const wool = kind === 'sheep';
        pieces.push(ear(s,wool ? [.085,1.55,.98] : [.064,1.76,.915],wool?2.06:1.76,.203,.04,wool?2:1,fine));
        oval(['#241811'],placed(s*.023,wool?1.318:1.535,wool?1.344:1.31,-.55,.48*s,.55*s,.01,.014,.013));
        break;
      }
      case 'dog':
        pieces.push(ear(s,[.073,1.647,.91],breed==='wolf'?.25:.48,breed==='wolf'?.213:.16,.053,1,fine));
        break;
      case 'pig':
        pieces.push(ear(s,[.116,1.21,1.024],1.16,.236,.079,1,fine));
        oval(['#3e251c'],placed(s*.039,.918,1.604,0,.18*s,0,.018,.026,.012));
        break;
    }
  }
  if (kind === 'dog') oval(['#241f1c',-3],placed(0,1.468,1.404,-.32,0,0,.052,.04,.038));
  if (kind === 'hen') {
    // Separate points of the comb and paired wattles below the bill.
    for (let j = -2; j <= 2; j++)
      oval(['#ac241e'],placed(.003*j,1.781, .996+.036*j,-.25,0,0,.013,.071-.009*Math.abs(j),.026));
    for (const s of [-1,1])
      oval(['#9f1d16'],placed(.016*s,1.595,1.063,-.24,0,.14*s,.015,.059,.023));
  }
  if (bird) {
    // Overlapping primaries, narrowing towards the trailing edge of the wing.
    for (const s of [-1,1]) for (let j=0;j<(fine?7:4);j++) {
      const t = j/(fine?6:3);
      const at = placed(s*(.263+.036*Math.sin(t*Math.PI)),.988+.21*t,.11+.093*t,.31-.45*t,s*.13,0,.019,.056,.28-.054*t);
      pieces.push(part(new THREE.SphereGeometry(1,fine?10:6,5),0,[j%2?'#d1c5ac':'#ede7db',2.3],at));
    }
  }
  return pieces;
}
