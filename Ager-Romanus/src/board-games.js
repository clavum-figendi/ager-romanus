// A game at a friend's table. Whoever is well disposed to your house opens his door to you, and so does your host in a town that you have
// travelled to; you sit down, and he thinks a little better of you afterwards, most of all if you were worth playing. The visits and
// what they are worth are rules of this game. That people played with their friends is not: Scaevola, Augustus and the guests of Piso did.
//
// Everything is read from the journal of orders, as for the public games (games.js): a replay needs nothing but the orders.
import { clamp, dice } from './kernel.js';
import { BOARD_GAMES, LEVELS } from './boards/lore.js';
import { arrived, homeOf, kindOf } from './visit.js';
import { warm } from './peers.js';
import { HOUSE, inTown, personOf, you } from './polity/state.js';
import { ageOf, changeTie, tie } from './polity/people.js';

export const BOARD_OPEN = 'board.open', BOARD_CLOSE = 'board.close', HOST = 'host';
/** From what feeling on somebody asks you in, how many days pass before he plays again, and what an ending is worth. */
export const WELCOME = 15, EVERY = 30, WORTH = Object.freeze({ won: 2, lost: 1, drawn: 1, left: 0 });
const GROWN = 14, last = (w, test) => w.journal.findLast(e => e.command.type === BOARD_OPEN && test(e)) ?? null;
/** The game that has been sat down to today and not yet ended. */
export function openBoard(w) {
  const i = w.journal.findLastIndex(e => e.command.type === BOARD_OPEN || e.command.type === BOARD_CLOSE), e = w.journal[i];
  return e?.command.type === BOARD_OPEN && e.day === w.day ? e.command : null;
}
/** Who sits opposite: a person of the town, or whoever has taken you in abroad. */
export function rivalOf(w, id) {
  if (id !== HOST) { const p = personOf(w, id); return p && { id, name: p.name, sex: p.sex }; }
  const { to, left } = w.peers.visit, rome = kindOf(to) === 'rome'; return { id: `${HOST}-${to}-${left}`, name: rome ? w.settlement.realm.rome.friends[0].name : `Your host at ${homeOf(w, to)}`, sex: 'm', age: 38 + dice(w, 'board-host', left, 24), high: true };
}
/** Whether somebody would sit down with you today: '' or why not. */
export function boardIssue(w, id) {
  if (id === HOST) { const v = arrived(w); return !v ? 'You are not a guest anywhere.' : last(w, e => e.command.person === HOST && e.day >= v.arrive) ? 'You have played. He has other guests.' : ''; }
  const p = w.constitution ? personOf(w, id) : null; if (!p || p.household === HOUSE || ageOf(w, p) < GROWN) return 'There is nobody to play with.';
  if (!inTown(w, you(w)) || p.where !== 'town') return 'You must both be in town.';
  if (tie(p, HOUSE) < WELCOME) return `${p.name} does not know you well enough to ask you in.`;
  const e = last(w, x => x.command.person === id), wait = e ? e.day + EVERY - w.day : 0; return wait > 0 ? `You played not long ago. Go again in ${wait === 1 ? 'a day' : `${wait} days`}.` : '';
}
/** How well somebody plays each game, out of what he is good at, how he is said to be, and how hard the campaign is meant to be. */
export function strengthOf(w, id, game) {
  const p = id === HOST ? null : personOf(w, id), able = p ? BOARD_GAMES[game].skill.reduce((n, k) => n + p.skills[k], 0) / 2 + (p.traits.includes('careful') ? 8 : 0) - (p.traits.includes('idle') ? 8 : 0) : 38 + dice(w, `board-${game}`, w.peers.visit.left, 30);
  const n = able + ({ easy: -10, hard: 10 }[w.options.difficulty] ?? 0); return LEVELS[n < 44 ? 0 : n < 60 ? 1 : 2];
}
export const open = Object.freeze({
  syntax: c => Object.keys(c).length === 3 && typeof c.game === 'string' && Object.hasOwn(BOARD_GAMES, c.game) && typeof c.person === 'string' && c.person.length < 20,
  issue: (w, c) => boardIssue(w, c.person), run() {}
});
const SAID = Object.freeze({ won: ['You won. {he} asks for another day to win it back.', 'You won, and were made to show how.'], lost: ['You lost, and heard afterwards where it had gone wrong.', '{he} won, and poured the wine.'], drawn: ['Nobody won. It got dark first.', 'Nobody won, and nobody minded.'], left: ['You were called away. The stones have been put back into their bag.'] });
export const close = Object.freeze({
  syntax: c => Object.keys(c).length === 2 && typeof c.end === 'string' && Object.hasOwn(WORTH, c.end),
  issue: w => openBoard(w) ? '' : 'Nobody is at the board.',
  run(w, c, ctx) {
    const { game, person } = openBoard(w), rival = rivalOf(w, person), n = WORTH[c.end], lines = SAID[c.end];
    if (person !== HOST) changeTie(personOf(w, person), HOUSE, n);
    else { const { to } = w.peers.visit, kind = kindOf(to), more = v => clamp(v + n, 0, 100); if (kind === 'town') warm(w, to, n); else if (kind === 'port') w.settlement.world.repute = more(w.settlement.world.repute); else { const f = w.settlement.realm.rome.friends[0]; f.favour = more(f.favour); } }
    ctx.report('politics', `A game with ${rival.name.replace(/^Your/, 'your')}`, `${BOARD_GAMES[game].name}. ${lines[dice(w, 'board-said', w.day, lines.length)].replace('{he}', rival.sex === 'f' ? 'She' : 'He')}`, 'info');
  }
});
