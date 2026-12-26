// What went as it did because of you, or because you were not there. Whatever is left lying costs somebody who had relied
// on it, and whoever sees to it instead has the thanks. At the end of the year three things are named.
import { builtTiles } from '../built.js';
import { changeGroupWealth } from '../society.js';
import { roll } from '../kernel.js';
import { HOUSE, fit, nameOf, personOf, you } from './state.js';
import { changeTie } from './people.js';

const KEPT = 40, THREE = 3, FORGOTTEN = 25;
/** Whoever is never there is forgotten, and not hated: neglect alone takes a name no lower than that of somebody who is talked about. */
export function fades(p, n) { p.standing = Math.max(Math.min(p.standing, FORGOTTEN), p.standing - n); }
export const newDeeds = () => [];
/** Writes a line for the year: `good` says whether you would like to hear it, `n` how much it weighed. */
export function deed(w, text, good, n) { const g = w.constitution; g.deeds.push({ day: w.day, text: text.slice(0, 300), good, n: fit(Math.round(n), 0, 99) }); if (g.deeds.length > KEPT) g.deeds.splice(g.deeds.reduce((at, d, i, all) => d.n < all[at].n ? i : at, 0), 1); }

const poorest = w => w.society.groups.filter(g => g.cohort < 2 && g.wealth > 0).sort((a, b) => a.wealth * b.count - b.wealth * a.count || a.id.localeCompare(b.id))[0] ?? null;
const loses = n => w => { const g = poorest(w); if (g) changeGroupWealth(w, g.id, -Math.min(g.wealth, n)); };
const worn = w => { const list = [...builtTiles(w)].filter(t => t.owner === 'public' && t.building.progress === 100 && t.building.condition > 25), t = list[roll(w, 'left-lying', w.day, Math.max(1, list.length))]; if (t) t.building.condition -= 15; };
const country = w => { const d = [...w.country].sort((a, b) => a.mood - b.mood || a.id - b.id)[0]; if (d) d.mood = fit(d.mood - 5, 0, 100); };
/** What it costs those who had asked, by the kind of business. Small, and theirs: the town goes on. */
const HARM = Object.freeze({
  spend: ['One of those who had asked has sold his ox.', loses(24)], tax: ['One of those who had asked has sold his ox.', loses(24)], works: ['It has not been mended, and something else has come down since.', worn], lease: ['Somebody has driven his cattle onto it meanwhile.', country], market: ['The short measure went on being used.', loses(16)],
  justice: ['They settled it in the street, and one of them has a broken hand.', w => { w.constitution.justice = fit(w.constitution.justice - 4, 0, 100); }], alarm: ['Nobody was told where to stand.', () => {}], levy: ['The wrong man has gone.', country], rites: ['It was done late, and by somebody else.', () => {}],
});
/** Nobody has seen to it. Returns the words for what came of it. */
export function suffers(w, affair, title, petitioner) {
  const [text, run] = HARM[affair] ?? ['Whoever had asked has stopped asking.', () => {}]; run(w); const p = petitioner && personOf(w, petitioner); if (p) changeTie(p, HOUSE, -8);
  deed(w, `“${title}” was left lying, and it was yours. ${text}`, false, 9); return text;
}
/** Somebody else has seen to what you left, and has the thanks for it. */
export function thanked(w, person, title) {
  const p = personOf(w, person); if (!p) { deed(w, `“${title}” was settled without you.`, false, 5); return; }
  p.standing = fit(p.standing + 2, 0, 100); for (const b of w.people) if (b.roles.includes('broker') && roll(w, `thanks-${w.day}`, b.id, 3) === 0) changeTie(b, p.household, 4);
  deed(w, `“${title}” was yours. ${nameOf(w, person)} saw to it, and has the thanks.`, false, 8);
}
/** The three things that are named at the end of the year: the weightiest, and at least one of each kind where there is one. */
export function closeYear(w) {
  const g = w.constitution, list = g.deeds.sort((a, b) => b.n - a.n || b.day - a.day || a.text.localeCompare(b.text)), top = list.slice(0, THREE), other = top.length === THREE && list.find(d => d.good !== top[0].good); if (other && !top.some(d => d.good === other.good)) top[THREE - 1] = other;
  g.closed = { day: w.day, three: top.map(({ text, good }) => ({ text, good })), quiet: !personOf(w, you(w)) || !list.some(d => d.good) }; g.deeds = [];
}
export function validateDeeds(w, must, record, int) {
  const { deeds, closed } = w.constitution, line = d => typeof d.text === 'string' && d.text.length <= 300 && typeof d.good === 'boolean'; must(Array.isArray(deeds) && deeds.length <= KEPT, 'deeds'); for (const d of deeds) { record(d, 'day text good n'); must(int(d.day, 0, w.day) && int(d.n, 0, 99) && line(d), 'deed'); }
  if (closed) { record(closed, 'day three quiet'); must(int(closed.day, 0, w.day) && closed.three.length <= THREE && closed.three.every(line) && typeof closed.quiet === 'boolean', 'year'); }
}
