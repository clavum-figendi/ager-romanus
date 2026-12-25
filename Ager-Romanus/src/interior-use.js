// A house that is lived in: bedding, tools, washing, children. What lies about follows the family, the hour and the season.
// Presentation only: it reads the plan of a room (interior-plan.js) and adds to it. How many children a house has, and their
// ages, are drawn for each house; those of the player's own house are the family's.
import { keyedRandom } from './kernel.js';

const YEAR = 360, prop = (type, x, z, turn, label, text, more = {}) => ({ type, x, z, turn, label, text, ...more });
/** Work of the season on the land, by day of the year from 1 March: what is by the door in the morning. */
const SEASON = [[75, 'Hoe and spade. The beans and the corn are weeded now.', ['hoe', 'spade']], [160, 'Sickles, newly whetted. The harvest has begun or is about to.', ['sickle', 'sickle', 'rake']], [225, 'Knife and baskets for the vintage.', ['basket', 'sickle']], [300, 'Spade and mattock: ditches are opened and the seed goes in.', ['spade', 'hoe', 'hoe']], [361, 'Billhook and axe. Vines are cut and wood is brought in.', ['axe', 'sickle']]];
const seasonOf = day => SEASON.find(([until]) => day % YEAR < until);
/** Where each kind of house has room for a thing: places tried in order. */
const PLACES = Object.freeze({
  casa: { pallet: [[-2.5, 2.85], [-2.4, 3]], play: [[-.35, 1.75], [.2, 4.3]], help: [[.55, 3.9], [-.2, 4.6]], cradle: [[2.0, 1.85]], pegs: [-3.34, 2.4, Math.PI / 2], tools: [3.2, 4.15, -Math.PI / 2], line: [0, 7.75, 5.6] },
  hut: { pallet: [[.7, 4.75], [.4, 4.6]], play: [[1.1, 2.3], [.9, 4]], help: [[1.05, 3.5]], cradle: [[-2.1, 3.3]], pegs: [2.52, 2.6, -Math.PI / 2], tools: [-2.4, 1.75, Math.PI / 2], line: null },
  taberna: { pallet: [], play: [[.7, 4.6], [.3, 6.6]], help: [[-.35, 3.5], [0, 4.4]], cradle: [[.9, 6.7]], pegs: [2.44, 2.9, -Math.PI / 2], tools: null, line: null },
  domus: { pallet: [], play: [[2.45, 7.9], [2.3, 6.6], [-2.4, 8.6]], help: [[2.4, 5.7], [-2.2, 10]], cradle: [[3.55, 9.6]], pegs: null, tools: null, line: [2.6, 19.55, 5] }
});
/** The children of a house: `[{ name, girl, age }]`, eldest first. */
export function childrenOf(world, household) {
  if (household.own) return (household.members ?? []).map(m => ({ name: m.name.split(' ')[0], girl: m.sex === 'f', age: Math.floor((world.day - m.born) / YEAR) })).filter(c => c.age < 14).sort((a, b) => b.age - a.age).slice(0, 3);
  const r = (k, n) => keyedRandom(world.seed ?? 0, 'interior', `child-${k}`, household.tile) % n, years = Math.floor((world.day ?? 0) / YEAR);
  // Few houses are without children and few have many alive: born every third year or so, and not all of them grew up.
  return Array.from({ length: [0, 1, 1, 2, 2, 3][r('count', 6)] }, (_, i) => ({ name: null, girl: r(`girl-${i}`, 2) === 1, age: (r(`age-${i}`, 13) + years) % 14 })).sort((a, b) => b.age - a.age);
}
/** What is added to a room at an hour of the day. `free(x, z)` says whether somebody can be there. */
export function signsOfUse(world, type, household, hour, free) {
  const at = PLACES[type]; if (!at) return { props: [], people: [] };
  const props = [], people = [], day = hour <= 12, kids = childrenOf(world, household), spot = list => list.find(([x, z]) => free(x, z)), afield = day && hour >= 2 && hour <= 10, wet = ['rain', 'storm'].includes(world.weather), hungry = (household.group?.food ?? 100) < 60;
  const bed = kids.filter(c => c.age > 1); if (bed.length && at.pallet.length) { const p = spot(at.pallet) ?? at.pallet[0]; props.push(prop('pallet', p[0], p[1], 0, 'Culcita', day ? 'The children’s mattress, straw in a sack, rolled up out of the way until night.' : 'The children asleep, under one blanket.', { rolled: day, asleep: day ? 0 : bed.length })); }
  if (at.pegs) props.push(prop('pegs', ...at.pegs, 'Paenula', `Cloaks on their pegs${wet ? ', still wet' : ''}, a hat for the fields and a bag.`, { hats: afield ? 0 : 1 }));
  if (at.tools && household.group?.cohort !== 2) { const [, text, list] = seasonOf(world.day ?? 0); props.push(prop('tools', ...at.tools, 'Ferramenta', afield ? 'What is left of the tools. The rest are out in the fields.' : text, { list: afield ? list.slice(0, 1) : list })); }
  if (at.line && day && hour >= 3 && !wet) props.push(prop('washing', at.line[0], at.line[1], 0, 'Lavatio', 'Washing on the line. Heavy wool went to the fuller; the rest was trodden in a tub at home.', { w: at.line[2], n: 3 + Math.min(3, kids.length) }));
  const baby = kids.find(c => c.age <= 1), playing = kids.filter(c => c.age > 1 && c.age < 7), older = kids.filter(c => c.age >= 7);
  if (baby) { const p = spot(at.cradle); if (p) props.push(prop('cradle', p[0], p[1], .4, 'Cunae', `${baby.name ?? 'The baby'}, in a cradle cut like a trough, swaddled and tied in.${hungry ? ' It cries without much strength.' : ''}`)); }
  const who = c => c.name ? `${c.name}, ${c.age} years old, of your house` : c.girl ? `A girl of ${c.age}` : `A boy of ${c.age}`, child = (c, i, [x, z], turn, text, more) => people.push({ id: `child-${i}`, role: 'child', x, z, turn, label: c.name ?? (c.girl ? 'Puella' : 'Puer'), text: `${who(c)}. ${text}`, pose: 'stand', act: 'wait', dress: 'tunic', girl: c.girl, age: c.age, ...more });
  if (!day) return { props, people };
  if (playing.length) { const p = spot(at.play); if (p) { props.push(prop('toys', p[0], p[1] + .42, 0, 'Nuces', 'Nuts, knucklebones and a clay horse on wheels. To leave one’s nuts was to stop being a child.')); playing.slice(0, 2).forEach((c, i) => child(c, i, [p[0] + (i ? .42 : -.12), p[1]], i ? -.5 : .25, hungry ? 'It asks whether there is bread today.' : 'At play on the floor.', { act: 'play' })); } }
  const helper = older[0]; if (helper && !(afield && !helper.girl && (type === 'casa' || type === 'hut') && helper.age >= 10)) { const p = spot(at.help); if (p) child(helper, 9, p, helper.girl ? 2.2 : -2.4, type === 'taberna' ? 'Learning the trade by fetching and holding.' : type === 'domus' ? helper.girl ? 'She is learning to spin.' : 'He has his tablet with him and would rather not.' : helper.girl ? 'She minds the small ones and the fire.' : 'Back from the goats, and hungry.'); }
  return { props, people };
}
