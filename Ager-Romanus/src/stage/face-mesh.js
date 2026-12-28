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
