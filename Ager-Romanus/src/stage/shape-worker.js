// One request at a time. Leave the geometry owned by this worker intact
// (person and streetHair both cache their results between calls).
import { streetShape } from './street-shapes.js';

self.onmessage = ({ data: { key, fine } }) => {
  const shape = streetShape(key, fine);
  const fields = Object.entries(shape.attributes).map(([name, a]) =>
    [name, a.array, a.itemSize, a.normalized]);
  self.postMessage({ key, fields, index: shape.index.array });
};
