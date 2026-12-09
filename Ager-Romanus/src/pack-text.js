// Synchronous LZW for Latin-1 text. A 96 by 96 world is over two megabytes of JSON and the browser keeps three
// copies while it rolls a checkpoint, which no longer fits local storage. Codes are 15 bits, written as
// UTF-16 units from U+0020 up, so no unit is a surrogate. The table restarts when it is full.
const BASE = 32, LIMIT = 32768, MARK = '\u0001lzw\u0001', CHUNK = 8192;

/** Compresses text whose characters are all below U+0100. */
export function pack(text) {
  if (!text) return text;
  const table = new Map(), out = [MARK];
  let next = 256, code = text.charCodeAt(0), buffer = [];
  const emit = value => { if (buffer.push(value + BASE) === CHUNK) { out.push(String.fromCharCode(...buffer)); buffer = []; } };
  for (let i = 1; i < text.length; i++) {
    const c = text.charCodeAt(i), key = code * 256 + c, known = table.get(key);
    if (known !== undefined) { code = known; continue; }
    emit(code);
    if (next < LIMIT) table.set(key, next++); else { table.clear(); next = 256; }
    code = c;
  }
  emit(code); out.push(String.fromCharCode(...buffer));
  return out.join('');
}

/** Restores packed text; text that was never packed is returned as it is. */
export function unpack(text) {
  if (typeof text !== 'string' || !text.startsWith(MARK)) return text;
  const single = Array.from({ length: 256 }, (_, i) => String.fromCharCode(i));
  let table = single.slice(), previous = table[text.charCodeAt(MARK.length) - BASE];
  const out = [previous];
  for (let i = MARK.length + 1; i < text.length; i++) {
    const code = text.charCodeAt(i) - BASE, entry = code < table.length ? table[code] : previous + previous[0];
    out.push(entry);
    if (table.length < LIMIT) table.push(previous + entry[0]); else table = single.slice();
    previous = entry;
  }
  return out.join('');
}
