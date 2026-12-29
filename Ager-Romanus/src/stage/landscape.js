// What a stage needs to know of the town it stands outside: how high the country rises, and whether the sea is near.
import { mannersOf } from '../local-life.js';

const HIGH = { 'alba-fucens': 1, agyrium: .85, corinth: .8, tarraco: .5, narbo: .3, cosa: .45, sinope: .6, lugdunum: .5, brundisium: .12, ostia: .22, aquileia: .15, placentia: .18, carthage: .35, luna: .3, copia: .15, turris: .2, buthrotum: .45, aleria: .3, equestris: .65, muranum: .95 };
const INLAND = /alba|agyrium|fregellae|placentia|lugdunum|equestris|muranum|generated/;
export const landscapeOf = w => {
  const id = w.geography?.placeId ?? w.options.scenario;
  return { relief: HIGH[id] ?? .4, sea: !INLAND.test(id + w.options.scenario), geography: w.geography, manner: mannersOf(w) };
};
const FIELDS = Object.keys(HIGH);
/** Any town's field, for a race that belongs to no campaign. */
export const anyField = (draw = Math.random()) => { const placeId = FIELDS[Math.floor(draw * FIELDS.length)]; return { relief: HIGH[placeId], sea: !INLAND.test(placeId), geography: { placeId } }; };
