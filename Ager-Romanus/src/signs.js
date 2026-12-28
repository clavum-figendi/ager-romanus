// One sign for each thing that an answer can move and one for each group of the town, the same on a button, on a page, in a
// scene and at the head of the card that explains it. `ref` is that card (about.js).
import { INTERESTS } from './polity/people.js';

const sign = (icon, name, ref, more = {}) => Object.freeze({ icon, name, ref, good: 1, count: false, steps: [3, 8], ...more });
/** What outcome.js measures, by its keys. `count`: told in figures; the rest in one, two or three arrows, from `steps` on. `good`: −1 where less is better. */
export const SIGNS = Object.freeze({
  chest: sign('coin', 'The chest', 'res:chest', { count: true, unit: 'coins' }), store: sign('grain', 'The public store', 'res:store', { count: true, unit: 'measures' }), purse: sign('domus', 'Your family’s purse', 'res:purse', { count: true, unit: 'coins' }),
  timber: sign('timber', 'Timber', 'res:timber', { count: true, unit: 'loads' }), stone: sign('stone', 'Stone', 'res:stone', { count: true, unit: 'loads' }), people: sign('people', 'Residents', 'res:people', { count: true, unit: 'people' }), labour: sign('tools', 'Days of labour', 'res:labour', { count: true, unit: 'days' }),
  men: sign('shield', 'Men on guard', 'order:realm.garrison', { count: true, unit: 'men' }), levy: sign('military', 'Men with the army', 'affair:levy', { count: true, unit: 'men', good: -1 }),
  name: sign('ring', 'Your name', 'bar:name', { steps: [2, 5] }), rome: sign('rome', 'Rome’s ear', 'bar:rome'), patron: sign('chronicle', 'Your friend at Rome', 'bar:patron'), service: sign('military', 'The commander’s trust', 'bar:service'),
  justice: sign('council', 'Fair dealing', 'bar:talk-justice', { steps: [2, 5] }), unrest: sign('warning', 'Unrest', 'bar:unrest', { good: -1, steps: [2, 3] }), price: sign('market', 'The price of grain', 'bar:price', { good: -1, steps: [10, 40] }), bread: sign('bread', 'Bread for the poor', 'bar:talk-bread', { steps: [6, 16] }), water: sign('water', 'Water', 'bar:talk-water', { steps: [6, 16] }), roofs: sign('door', 'Under your roof', 'bar:resentment'),
});
/** What keys with a name behind them are about: a person, a district, a neighbour, a people beyond the border, a skill, a word that people have for you. */
export const KIND = Object.freeze({ d: sign('hinterland', 'The country', 'bar:mood'), n: sign('region', 'A neighbour', 'order:polity.neighbour'), b: sign('realm', 'A people beyond the border', 'bar:temper'), s: sign('history', 'What you know', 'bar:skill', { steps: [2, 4] }), k: sign('laurel', 'What they call you', 'bar:known') });
export const SKILLS = Object.freeze({ farming: ['plough', 'Farming'], law: ['council', 'Law'], war: ['arms', 'War'], trade: ['amphora', 'Trade'], building: ['tools', 'Building'], rites: ['temple', 'Rites'], speech: ['rostra', 'Speech'] });

/** The groups of the town: a sign, the short name for a small place, and the whole one. */
export const GROUPS = Object.freeze(Object.fromEntries(Object.entries({
  landed: ['villa', 'Landowners'], old: ['terminus', 'Older colonists'], new: ['wagon', 'New settlers'], smallholders: ['plough', 'Smallholders'], tenants: ['sickle', 'Tenants'], labourers: ['basket', 'Day labourers'], traders: ['amphora', 'Traders'], freed: ['pileus', 'Freed people'],
  veterans: ['veteran', 'Veterans'], soldiers: ['military', 'Garrison'], women: ['distaff', 'Matrons’ cults'], foreigners: ['petasos', 'Foreigners'], earlier: ['hut', 'Earlier inhabitants'],
}).map(([id, [icon, short]]) => [id, Object.freeze({ id, icon, short, name: INTERESTS[id] })])));

/** The sign of each purpose, and what it does for the town: which of the eight things that are said of it, or of the figures, it moves. */
export const PURPOSE_SIGNS = Object.freeze({
  running: ['tools', ['works']], seed: ['plough', ['bread', 'country']], store: ['granary', ['bread']], stock: ['sack', ['bread']], embassy: ['messenger', ['rome']], relief: ['debt', ['debt']], water: ['well', ['water']], streets: ['road', ['market']], trade: ['market', ['market']], walls: ['wall', ['safety']], temple: ['temple', ['gods']], yards: ['forester', ['timber', 'stone']],
  plots: ['land', ['homes']], rents: ['pasture', ['chest']], measures: ['modius', ['chest', 'justice']], purchase: ['ship', ['bread']], dealers: ['amphora', ['bread']], levy: ['coin', ['chest']], strike: ['coin', ['market']], contingent: ['military', ['rome']], watch: ['shield', ['safety']], treaty: ['region', ['neighbours']], suits: ['council', ['justice']], charge: ['sella', ['justice']], poll: ['uti', ['office']], roll: ['petition', ['homes']],
  hold: ['wagon', ['bread']], settlers: ['wagon', ['people']], feast: ['festival', ['gods']], vow: ['vow', ['gods']],
});
/** What a purpose serves, by the words above: a sign, a name and its card. */
export const SERVES = Object.freeze({
  bread: SIGNS.bread, water: SIGNS.water, justice: SIGNS.justice, rome: SIGNS.rome, chest: SIGNS.chest, timber: SIGNS.timber, stone: SIGNS.stone, people: SIGNS.people, debt: sign('debt', 'Debts', 'bar:talk-debt'), safety: sign('shield', 'Safety', 'bar:talk-safety'), market: sign('market', 'Market and stores', 'bar:talk-market'), gods: sign('temple', 'Gods and feasts', 'bar:talk-gods'),
  works: sign('tools', 'Works kept in repair', 'decree:running'), country: sign('hinterland', 'The country', 'bar:mood'), homes: sign('housing', 'Land for families', 'affair:lease'), neighbours: sign('region', 'The neighbours', 'affair:foreign'), office: sign('uti', 'The vote', 'affair:elections'),
});

/** What a life in a governed town may come to (polity/aims.js): a sign, a title, and what brings one nearer to it. */
export const AIMS = Object.freeze(Object.fromEntries(Object.entries({
  bread: ['bread', 'Bread', 'decree:store decree:stock decree:purchase decree:dealers'], name: ['ring', 'A good name', 'order:polity.case order:polity.inquest thing:absence'], friends: ['clasp', 'Friends', 'turn:owed order:polity.case order:polity.inspect'], chosen: ['sella', 'Office', 'order:polity.stand order:polity.canvass bar:name'],
  service: ['military', 'Trust', 'bar:service decree:contingent decree:stock'], settlers: ['estate', 'Land for the new families', 'decree:plots decree:settlers decree:water'], homes: ['estate', 'Land for the settlers', 'decree:plots decree:water bar:regard'], charter: ['council', 'A charter', 'decree:embassy bar:rome bar:regard'],
  walls: ['wall', 'Walls', 'decree:walls decree:watch order:realm.garrison'], store: ['granary', 'The store', 'decree:stock decree:purchase decree:dealers'], tithe: ['grain', 'The tithe', 'decree:seed decree:relief order:polity.inspect'], trade: ['amphora', 'Trade', 'decree:dealers decree:trade decree:streets'],
}).map(([id, [icon, title, helps]]) => [id, Object.freeze({ id, icon, title, helps: helps.split(' ') })])));

/** How strongly something shifts: 1, 2 or 3, with the sign of whether one would like to hear it. */
export function weight(sign, n) { const size = Math.abs(n), at = 1 + (size >= sign.steps[0]) + (size >= sign.steps[1]); return Math.sign(n) * sign.good * at; }
