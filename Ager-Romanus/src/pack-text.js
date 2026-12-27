// The Wasm dictionary and transfer buffers stay the same size for every map.
import bytes from './wasm/checkpoint.js';
const MARK = '\u0001lzw\u0001', CHUNK = 8192;
let codec;
function convert(text, encode) {
  const x = codec ??= new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.fromBase64 ? Uint8Array.fromBase64(bytes) : Uint8Array.from(atob(bytes), c => c.charCodeAt(0)))).exports;
  const input = new Uint16Array(x.memory.buffer, x.begin_pack(encode), CHUNK);
  const output = new Uint16Array(x.memory.buffer, x.output(), CHUNK + 32768);
  const decoder = new TextDecoder('utf-16le', {ignoreBOM:true});
  const parts = encode ? [MARK] : [];
  let pos = encode ? 0 : MARK.length;
  while (pos < text.length) {
    const n = Math.min(CHUNK, text.length - pos);
    for (let i = 0; i < n; i++) input[i] = text.charCodeAt(pos + i);
    for (let left = n; left > 0;) {
      const count = x.convert(left, encode, pos + left === text.length, n - left);
      if (count < 0) throw Error('Invalid packed snapshot');
      parts.push(decoder.decode(output.subarray(0, count)));
      const used = x.consumed();
      pos += used;
      left -= used;
    }
  }
  return parts.join('');
}
export const pack = text => text ? convert(text, true) : text;
export const unpack = text => typeof text === 'string' && text.startsWith(MARK) ? convert(text, false) : text;
