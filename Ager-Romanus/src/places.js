// One name for each place, whatever its number in a list: `place:roma`, `place:massalia`, `place:cosa`. Orders and links
// may use it; the older numbers stay valid and mean the same.
import { EMPORIA } from './emporia.js';

const ROME = 90, NEIGHBOURS = 4;
const slug = name => `place:${name.normalize('NFD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase().replace(/[^a-z0-9-]/g, '')}`;
const PORTS = new Map(EMPORIA.map((e, i) => [slug(e.name), i]));
/** The stable name of a destination by its number in a journey: 0 to 3 a neighbour, 4 and up a port, 90 Rome. */
export const placeId = (w, to) => to === ROME ? 'place:roma' : slug(to < NEIGHBOURS ? w.neighbors[to].name : EMPORIA[to - NEIGHBOURS].name);
/** The number of a named place in a journey, or null. A city that is a neighbour is reached as one. */
export function journeyNumber(w, id) {
  const near = w.neighbors.findIndex(n => slug(n.name) === id); if (near >= 0) return near;
  return id === 'place:roma' ? ROME : PORTS.has(id) ? PORTS.get(id) + NEIGHBOURS : null;
}
/** The same place in the list of markets, which has no Rome of its own unless Rome is a neighbour. */
export function marketNumber(w, id) { const near = w.neighbors.findIndex(n => slug(n.name) === id); return near >= 0 ? near : PORTS.has(id) ? w.neighbors.length + PORTS.get(id) : null; }
const NAMED = Object.freeze({ 'visit.go': ['to', journeyNumber], 'realm.voyage': ['market', marketNumber] });
/** An order with its place written as a number. An unknown name is left as it is, and the ordinary check refuses it. */
export function located(w, c) {
  // An order may come from anywhere: only plain data is read, never a getter.
  const plain = key => c && typeof c === 'object' ? Object.getOwnPropertyDescriptor(c, key)?.value : undefined, type = plain('type'), rule = typeof type === 'string' && Object.hasOwn(NAMED, type) ? NAMED[type] : null, id = rule && plain(rule[0]);
  if (typeof id !== 'string') return c; const n = rule[1](w, id); return n === null ? c : { ...c, [rule[0]]: n };
}
