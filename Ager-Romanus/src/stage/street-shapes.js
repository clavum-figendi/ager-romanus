// Shared between synchronous first sight and background preparation.
import * as THREE from 'three';
import { part, sculpt, placed, weld } from './sculpt.js';
import { streetHair, wholeHead } from './heads.js';
import { person, horseShape, oxShape, sheepShape, goatShape, dogShape } from './creatures.js';

/** Hats and veils carry their own sculpted silhouette. Keep separate locks clear of them. */
export const COVERED = new Set(['rusticus', 'paenula', 'punicus', 'veles', 'palla', 'corbularia', 'bracatus', 'miles', 'legionary', 'hastatus', 'bellator', 'italicus', 'iberus', 'libycus']);
/** Shape, height at the withers in metres as it is modelled and as it stands. */
export const BEASTS = { mule: [horseShape, 1.42, 1.33], ass: [horseShape, 1.42, 1.06], ox: [oxShape, 1.42, 1.36], cattle: [oxShape, 1.42, 1.3], sheep: [sheepShape, 1.32, .68], goat: [goatShape, 1.4, .72], dog: [dogShape, 1.3, .58], wolf: [dogShape, 1.3, .78] };

// Weld the fittings onto their bones once. No extra draws per sandal or pin.
function dressedBody(kind, cell) {
  const body = person(kind, cell, true), fittings = [];
  if (['palla','toga','himation','corbularia'].includes(kind)) {
    fittings.push(part(new THREE.TorusGeometry(.023,.005,5,14),1,['#cd994a'],placed(.129,1.421,.096)),
      part(new THREE.SphereGeometry(1,10,6),1,['#805032'],placed(.129,1.421,.096,0,0,0,.018,.018,.011)));
  }
  if (['tunica','toga','himation','senex','baiulus','saccarius','aquaria'].includes(kind)) {
    for (const sign of [-1,1]) {
      const bone = sign>0 ? 8 : 10, x = sign*.1;
      fittings.push(part(new THREE.SphereGeometry(1,10,6),bone,['#482b1b'],placed(x,.014,.047,0,0,0,.049,.015,.12)));
      for (const tilt of [-.3,.3]) fittings.push(part(new THREE.TorusGeometry(.04,.005,4,10),bone,['#865637'],
        placed(x,.104,-.01,Math.PI/2,tilt,0,1.02,1.12,1)));
      fittings.push(part(new THREE.TorusGeometry(.038,.007,4,10,Math.PI),bone,['#8b5a35'],placed(x,.028,.08,0,0,0,1.1,1.1,1.4)));
    }
  }
  return fittings.length ? weld(body.clone(), ...fittings) : body;
}

export function streetShape(key, fine) {
  if (key.startsWith('whole ')) return sculpt(wholeHead(key.slice(6)), fine ? .017 : .026);
  if (key.startsWith('hair ')) return streetHair(key.slice(5), fine ? .009 : .013);
  if (key.endsWith('+')) return dressedBody(key.slice(0, -1), fine ? .028 : .038);
  if (BEASTS[key]) return BEASTS[key][0](fine ? .042 : .06);
  return person(key, fine ? .05 : .075, !COVERED.has(key));
}
