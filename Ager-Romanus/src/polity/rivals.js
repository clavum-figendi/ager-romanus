// Those who want what you want. In the months before a vote everybody who means to stand goes round the forum: he greets
// people by name, asks for their word, gives a dinner if he can pay for it, and says what he thinks of the man in front.
// They do it by the same means as you, one conversation at a time, and nothing here asks who the player is. How such a
// town was canvassed is not recorded. At Rome it was common enough for a joke on the stage (Plautus, Trinummus 1033) and
// for a law against bribery in 181 (Livy 40.19).
import { roll } from '../kernel.js';
import { changeGroupWealth } from '../society.js';
import { housesOf } from '../town-houses.js';
import { HOUSE, holdersOf, inTown, officeDef, personOf, phaseOf, titleIn, you } from './state.js';
import { changeTie, tie } from './people.js';
import { runners } from './government.js';
import { because, clause, reasonsFor } from './reasons.js';

/** From how long before a vote men go round, how often each finds the time, and how well somebody must think of him to give his word. */
const SEASON = 150, EVERY = 4, READY = 10, DINNER = 40, KNOWN_AS = 68;
const ENERGY = Object.freeze({ idle: 34, careful: 62, stubborn: 66, honest: 66, devout: 62, greedy: 72, vain: 80, bold: 84 });
const listens = (w, p) => p.where === 'town' && !p.roles.includes('roman') && p.household !== HOUSE && (p.roles.includes('broker') || p.roles.includes('council'));
/** The next vote for an office, or null. */
const pollDay = (w, office) => holdersOf(w, office).find(h => h.until !== null)?.until ?? null;
/** What each man has in hand for his friends: the purse of the house he heads, where the books know one. */
function purseOf(w, p) { const h = p.id.startsWith('r') && housesOf(w).find(x => `r${x.id}` === p.id), a = h && h.actor && w.society.actors.find(x => x.id === h.actor); return a ? w.society.groups.find(g => g.id === a.group) ?? null : null; }
/** The man whom the forum talks about: the best name among those who stand, and whoever has most words given. */
const front = (w, list) => [...list].sort((a, b) => strength(w, b) - strength(w, a) || a.id.localeCompare(b.id))[0];
const strength = (w, p) => p.standing + 3 * Object.values(w.constitution.agreements).filter(id => id === p.id).length;
export function rivalsDay(w, ctx) {
  if (w.day % EVERY) return;
  for (const office of phaseOf(w).offices) {
    if (!['election', 'meeting'].includes(officeDef(w, office).filledBy)) continue; const day = pollDay(w, office); if (day === null || day <= w.day || day - w.day > SEASON) continue;
    const list = runners(w, office); if (list.length < 2) continue; const ahead = front(w, list);
    for (const c of list) if (c.household !== HOUSE && inTown(w, c.id) && roll(w, `walks-${office}-${w.day}`, c.id, 100) < (ENERGY[c.traits[0]] ?? 60)) goRound(w, c, office, ahead, ctx);
  }
}
function goRound(w, c, office, ahead, ctx) {
  const g = w.constitution, turn = roll(w, `round-${office}-${w.day}`, c.id, 100), free = w.people.filter(p => listens(w, p) && p.id !== c.id && !g.agreements[p.id]);
  if (turn < 16 && ahead !== c && ahead.standing + 8 >= c.standing) { speakAgainst(w, c, ahead, office, ctx); return; }
  if (turn < 26) { const purse = purseOf(w, c); if (purse && purse.wealth > DINNER * 4) { changeGroupWealth(w, purse.id, -DINNER); for (const p of free.filter(p => p.unit % 10 === roll(w, `table-${w.day}`, c.id, 10) || p.interest === c.interest).slice(0, 4)) changeTie(p, c.household, 5); return; } }
  // He has a door of his own, and people at it.
  if (turn < 40) { if (c.standing < KNOWN_AS) c.standing++; return; }
  // He begins with those who sway most and like him best, as anybody would.
  const at = [...free].sort((a, b) => worth(b, c) - worth(a, c) || a.id.localeCompare(b.id)).slice(0, 5), p = at[roll(w, `whom-${w.day}`, c.id, Math.max(1, at.length))]; if (!p) return;
  if (tie(p, c.household) + (p.interest === c.interest ? 8 : 0) >= READY) g.agreements[p.id] = c.id; else changeTie(p, c.household, 5 + Math.trunc(c.skills.speech / 20));
}
const worth = (p, c) => (p.roles.includes('broker') ? 30 : 0) + tie(p, c.household) + (p.interest === c.interest ? 10 : 0);
/** What he says of the man in front, to somebody who has not made up his mind. If that man is you, you are told who said it, and what. */
function speakAgainst(w, c, ahead, office, ctx) {
  const heard = w.people.filter(p => listens(w, p) && p.id !== c.id && p.id !== ahead.id), p = heard[roll(w, `ear-${w.day}`, c.id, Math.max(1, heard.length))]; if (!p) return;
  const mine = ahead.id === you(w), hit = p.traits.includes('honest') ? 3 : 7, why = mine ? reasonsFor(w, 'name', w.day - 360).find(r => r.n < 0)?.why ?? null : null;
  because(w, `${c.name} spoke against you`, () => { changeTie(p, ahead.household, -hit); if (mine && why) { const me = personOf(w, ahead.id); me.standing = Math.max(0, me.standing - 1); } });
  if (mine) ctx.report('politics', `${c.name} speaks against you`, `${why ? `He says that ${clause(why)}. He says it at the baths, and leaves out nothing.` : `He has found nothing to say about you, and says that nobody knows you. ${p.name} was listening.`} He wants to be ${titleIn(w, office)} himself.`);
}
