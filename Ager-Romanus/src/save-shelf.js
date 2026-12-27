// Where the recovery texts are kept. Three snapshots of one campaign used to carry the game's content three times: it is
// stored once now, under its hash, and a snapshot names it. It is kept whole beside them and not taken from the game that
// happens to be running, whose content the next release may change. Texts of 4.4 and before are read as they are.
import { pack, unpack } from './pack-text.js';
const PACK_FROM = 65536, MARK = '\u0002', NAMED = /^\u0002([0-9a-z]+)\u0002/i, LEAF = '"content":', SNAPSHOT = /\.v1(\.pending|\.backup)?$/;
/** JSON-escapes characters beyond Latin-1: Chromium then stores the text one byte per character, doubling the room. */
const latin1 = v => v.replace(/[^\x00-\xff]/g, c => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
const packed = text => { const plain = latin1(text); return plain.length < PACK_FROM ? plain : pack(plain); };
const seat = hash => `${LEAF}"${MARK}${hash}"`;
/** A snapshot ready to be stored: its text without the content, and the content by itself. */
export function parcel(text, { content, contentHash }) {
  const whole = LEAF + JSON.stringify(content);
  return text.includes(whole) ? { hash: contentHash, text: MARK + contentHash + MARK + packed(text.replaceAll(whole, () => seat(contentHash))), content: packed(whole) } : { hash: null, text: packed(text), content: null };
}
/** A storage for LocalRecovery over `store` (Web Storage); `mirror(key, value)` is told of every write. */
export function shelf(store, key, mirror = () => {}) {
  const contentKey = hash => `${key}.content.${hash}`, write = (k, v) => { store.setItem(k, v); mirror(k, v); }, remove = k => { store.removeItem(k); mirror(k, null); };
  const named = k => NAMED.exec(store.getItem(k) ?? '')?.[1];
  /** Lets go of a content that no snapshot names any more. */
  const sweep = hash => {
    const others = Object.keys(store).filter(k => k.startsWith(contentKey('')) && k !== contentKey(hash)); if (!others.length) return;
    const used = new Set(['', '.pending', '.backup'].map(s => contentKey(named(key + s)))); for (const k of others) if (!used.has(k)) remove(k);
  };
  return {
    getItem(k) {
      const raw = store.getItem(k), hash = NAMED.exec(raw ?? '')?.[1]; if (!hash) return unpack(raw);
      const content = unpack(store.getItem(contentKey(hash))); if (content === null) throw new Error('The content of this snapshot is missing');
      return unpack(raw.slice(hash.length + 2)).replaceAll(seat(hash), () => content);
    },
    setItem(k, text) { write(k, packed(text)); },
    /** Stores a snapshot made by `parcel`, its content first, so that a snapshot never names what is not there. */
    place(k, { hash, text, content }) { if (hash && store.getItem(contentKey(hash)) !== content) write(contentKey(hash), content); write(k, text); if (SNAPSHOT.test(k) && !k.endsWith('.pending')) sweep(hash); },
    /** What is written under a key, as it is written: enough to know one's own writing again. */
    stamp: k => store.getItem(k),
    /** The same bytes under another key, neither unpacked nor packed again. */
    copy(from, to) { const raw = store.getItem(from); if (raw !== null) write(to, raw); },
    removeItem: remove,
  };
}
