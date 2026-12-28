// What somebody looks like, as interior-figures.js wants to be told: one account of it for portraits, rooms, streets and scenes.
import { officesOf, you } from './polity/state.js';
import { ageOf } from './polity/people.js';

const GROWN = 14, GREY = 52, WORKING = new Set(['labourers', 'tenants', 'freed', 'new', 'smallholders']);
export const guise = ({ id, name = '', sex, age, high = false, works = false }) => ({ id, name, role: age < GROWN ? 'child' : sex === 'f' ? 'woman' : 'man', girl: sex === 'f', age, grey: age >= GREY, dress: sex === 'f' ? works ? 'workwoman' : 'palla' : high ? 'toga' : 'work' });
/** Somebody of the register: the toga for you, for those with a seat in the council and for those with an office; wool as it came for those who work. */
export const guiseOf = (w, p) => guise({ id: p.id, name: p.name, sex: p.sex, age: ageOf(w, p), high: p.id === you(w) || p.roles.includes('council') || officesOf(w, p.id).length > 0, works: WORKING.has(p.interest) });
