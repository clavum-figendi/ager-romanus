// The shapes of the 3D models. In the builds they are one packed binary file, fetched before the town is first drawn.
import { inflateSync } from 'fflate';
import * as pack from '../assets/0ad/converted/pack.js';
import { looseBytes } from './loose-data.js';
export const { models, textures } = pack;
const at = pack.packed; let bytes = null, coming = null;
export const modelsReady = () => at === undefined || bytes !== null;
// The pack uses raw DEFLATE. Prefer native asynchronous expansion over
// spending a frame inflating the entire model catalogue on the UI thread.
async function unpack(data) {
  if (typeof DecompressionStream === 'function') {
    try {
      const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    } catch { /* Older engines support only the zlib container. */ }
  }
  return inflateSync(data);
}
export function loadModels(priority) {
  if (modelsReady()) return Promise.resolve();
  return coming ??= looseBytes(at, priority).then(unpack).then(b => { bytes = b; }).finally(() => { coming = null; });
}
/** One list of numbers of a model: base64 text in the sources, `[offset, length]` in the file. */
export function numbers(ref, Type) {
  if (typeof ref !== 'string') return new Type(bytes.buffer, bytes.byteOffset + ref[0], ref[1] / Type.BYTES_PER_ELEMENT);
  const raw = atob(ref), out = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i); return new Type(out.buffer);
}
