// A head over which a face of one of the painted sheets (portrait-mesh.js) is laid. The bones are modelled in Rust
// (rust/src/street/head.rs).
import * as THREE from 'three';
import { streetCore } from '../street-core.js';

/** `wide`, `jaw` and `nose` give the same painted face other bones; `street` takes the second sheet, `walker` adds ears and a throat. */
export function headGeometry(index, close = false, { wide = 1, jaw = 1, nose = 1, street = false, walker = false } = {}) {
  const core = streetCore(), g = new THREE.BufferGeometry(); core.head(index, close, wide, jaw, nose, street, walker);
  const read = (part, Type = Float32Array) => new Type(core.memory.buffer, core.head_part(part), core.head_words(part)).slice();
  ['position', 'normal', 'uv'].forEach((name, part) => g.setAttribute(name, new THREE.BufferAttribute(read(part), name === 'uv' ? 2 : 3)));
  g.setIndex(new THREE.BufferAttribute(read(5, Uint16Array), 1));
  g.userData = { skin: read(3), lids: read(4) };
  return g;
}
/** Draws the painted lids down by `amount`, 0 to 1. */
export function blink(g, amount) {
  if (!amount && !g.userData.blinking) return;
  const { lids } = g.userData, { uv } = g.attributes;
  for (let i = 0; i < lids.length; i += 3) uv.array[lids[i] * 2 + 1] = lids[i + 1] + lids[i + 2] * amount * .021;
  uv.needsUpdate = true; g.userData.blinking = amount > 0;
}

/** A sparse set of weights on the actual head, in its unposed coordinates.
 * The jaw pivots near the ears. Mouth corners and brows follow the gesture.
 * Only speakers need these weights, and a still scene restores the rest pose. */
export function expression(head, speech, feeling) {
  const { position } = head.attributes, { size = 1 } = head.userData;
  let muscles = head.userData.muscles;
  if (!muscles) {
    if (!speech && !feeling) return;
    const data = [];
    for (let i = 0; i < position.count; i++) {
      const y = (position.getY(i)-1.53)/size, z = (position.getZ(i)-.005)/size;
      if (z < .02 || y > .171) continue;
      const x = Math.abs(position.getX(i))/size;
      const jaw = THREE.MathUtils.smoothstep(z,.02,.093)*(1-THREE.MathUtils.smoothstep(y,.04,.055));
      const corner = Math.exp(-(((x-.022)/.011)**2 + ((y-.05)/.011)**2));
      const brow = Math.exp(-(((x-.027)/.021)**2 + ((y-.137)/.009)**2));
      if (jaw+corner+brow < .006) continue;
      data.push(i, position.getY(i), position.getZ(i), jaw*size, corner*size, brow*size);
    }
    if (!data.length) return;
    muscles = head.userData.muscles = { data: new Float32Array(data), speech: 0, feeling: 0 };
  }
  if (speech === muscles.speech && feeling === muscles.feeling) return;
  muscles.speech = speech; muscles.feeling = feeling;
  const { data } = muscles;
  for (let i = 0; i < data.length; i += 6) {
    const drop = speech * data[i+3];
    position.setY(data[i],data[i+1]-.0052*drop+.0036*feeling*data[i+4]+(.0029*feeling+.0019*speech)*data[i+5]);
    position.setZ(data[i],data[i+2]-.0021*drop);
  }
  position.clearUpdateRanges();
  position.addUpdateRange(data[0]*3,(data[data.length-6]-data[0]+1)*3);
  position.needsUpdate = true;
}
