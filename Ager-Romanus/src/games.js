// The magistrate's games. The charter of Urso (Lex Coloniae Genetivae 70-71, 44 BCE) binds each of the two yearly magistrates
// to give a show for Jupiter, Juno and Minerva, to put at least 2,000 sesterces of his own money into it, and allows him no
// more than as much again out of the town's. One coin of the game stands for ten sesterces. Carrying the duty back to every town
// and to earlier centuries, the date it falls due and its weight at the poll are the game's rules.
//
// Everything is read from the journal of orders: no state of its own, so a replay needs nothing but the orders.
import { notYours, holdersOf, recordOf, you } from './polity/state.js';
import { COIN } from './measures.js';
import { changeGroupWealth } from './society.js';
import { consumeCommodity } from './logistics.js';
import { appointed, latest } from './civic-year.js';

export const GAMES_ORDER = 'games.open', PALM_ORDER = 'games.close';
/** What the charter asks of him, and the most the town may add. */
export const LEAST = 2000 / COIN.sesterces, GRANT = 2000 / COIN.sesterces, BREAD = 160, BENCHES = 60, GAMES_EVERY = 120;
const DUE = 10, FINE = 200;

export const SHOWS = Object.freeze({
  circus: { name: 'Chariot races', latin: 'Ludi circenses', icon: 'quadriga', purses: [LEAST, 500, 1000], timber: BENCHES, effect: [[3, 1, 4], [5, 1, 5], [7, 2, 5]],
    text: 'Four teams, a bank of earth, and three wooden posts at either end. You may take the reins yourself.' },
  comedy: { name: 'A comedy', latin: 'Fabula palliata', icon: 'festival', purses: [LEAST, 400, 800], timber: 20, since: 240, effect: [[4, 0, 4], [5, 0, 5], [6, 1, 5]],
    text: 'A trestle stage, two painted doors, a clever slave and a miser. The back rows laugh loudest.' },
  tragedy: { name: 'A tragedy', latin: 'Fabula cothurnata', icon: 'council', purses: [LEAST, 400, 800], timber: 20, since: 240, effect: [[0, 4, 4], [1, 5, 5], [1, 6, 5]],
    text: 'Troy falls in Latin verse to the double pipe. The front benches will quote it at dinner.' }
});
/** Votes the finish is worth among the households: a win, a place, a wreck they will talk about for a year. */
const PALM = Object.freeze([1, 4, 2, 1, 0]);

const orders = (w, type) => w.journal.filter(e => e.command.type === type);
export const gamesPurse = w => w.society.groups.find(g => g.id === w.society.actors.find(a => a.id === w.society.player).group);
const seat = w => w.society.offices.find(o => o.id === w.society.primaryOffice);
export const hasGames = w => latest(w.options?.civicRevision);
export const lastGames = w => w.journal.findLast(e => e.command.type === GAMES_ORDER) ?? null;
/** The race that has been paid for today and not yet run. */
export function pendingRace(w) {
  const open = lastGames(w), close = orders(w, PALM_ORDER).at(-1);
  return open && open.command.show === 'circus' && open.day === w.day && !(close && w.journal.indexOf(close) > w.journal.indexOf(open)) ? open.command : null;
}
export const palms = w => orders(w, PALM_ORDER).filter(e => e.command.place === 1).length;

/** The duty of the year: when it falls due, and whether it is discharged. Null for an appointed prefect or a private man. */
export function gamesDuty(w) {
  if (!hasGames(w)) return null;
  // Urso asks it of the two chief magistrates (LVI 70). No other office owes a show, and no older town is known to have asked.
  if (w.constitution) { const h = recordOf(w).status === 'roman-colony' && w.startYearBCE - Math.floor(w.day / 360) <= 60 ? holdersOf(w, 'duumvir').find(x => x.holder === you(w)) : null, last = lastGames(w); return h?.until ? { due: h.until - DUE, given: !!last && last.day >= h.from } : null; }
  if (appointed(w) || !w.authority.spend) return null;
  const office = seat(w), last = lastGames(w);
  return { due: office.nextElection - DUE, given: !!last && last.day >= office.termStart };
}
export function gamesQuote(w, c) {
  const show = SHOWS[c.show], own = show.purses[c.purse], grant = c.grant ? GRANT : 0;
  const [people, council, gods] = show.effect[c.purse];
  return { show, own, grant, timber: show.timber, grain: c.bread ? BREAD : 0, people: people + (c.bread ? 2 : 0), council, gods };
}
export const gamesSyntax = c => c.type === GAMES_ORDER
  ? Object.keys(c).length === 5 && typeof c.show === 'string' && Object.hasOwn(SHOWS, c.show) && Number.isInteger(c.purse) && c.purse >= 0 && c.purse <= 2 && typeof c.grant === 'boolean' && typeof c.bread === 'boolean'
  : Object.keys(c).length === 2 && Number.isInteger(c.place) && c.place >= 0 && c.place <= 4;

export function gamesIssue(w, c) {
  if (c.type === PALM_ORDER) return pendingRace(w) ? '' : 'No race is being run.';
  if (!w.authority.spend || !w.authority.ritual) return notYours(w, 'rites') ?? 'Only the sitting magistrate gives the games.';
  const q = gamesQuote(w, c), last = lastGames(w), wait = last ? last.day + GAMES_EVERY - w.day : 0;
  // Cicero, Brutus 72: Livius Andronicus, in the consulship of 240.
  if (w.startYearBCE - Math.floor(w.day / 360) > (q.show.since ?? 999)) return `Nobody has yet put a play in Latin on a stage. The first is remembered in ${q.show.since} BCE.`;
  if (wait > 0) return `The town has just had its games. Wait ${wait} days.`;
  if (gamesPurse(w).wealth < q.own) return 'Your family purse cannot carry it.';
  if (w.treasury < q.grant) return 'The treasury cannot add its share.';
  if (w.timber < q.timber) return `The benches take ${q.timber} timber.`;
  if (w.grain < q.grain) return 'The public store lacks the grain.';
  return '';
}
function favour(w, people, council, gods) {
  [people, council, gods].forEach((n, i) => { const f = w.factions[i]; f.support = Math.max(0, Math.min(100, f.support + n)); });
}
export function holdGames(w, c, ctx, release) {
  if (c.type === PALM_ORDER) {
    favour(w, PALM[c.place], 0, 0);
    const text = ['Your team lay in splinters by the posts. The driver walked off, and the town will talk of nothing else.',
      'Your colours came home first. The herald called your name with the palm in his hand.', 'Your team came in second, a length behind.',
      'Your team came in third.', 'Your team came in last. The stable boys were consoled with wine.'][c.place];
    ctx.report('politics', c.place === 1 ? 'The palm is yours' : 'The race is run', text, 'significant');
    return;
  }
  const q = gamesQuote(w, c);
  changeGroupWealth(w, gamesPurse(w).id, -q.own);
  w.treasury -= q.grant;
  w.timber -= q.timber;
  consumeCommodity(w, 'timber', q.timber);
  if (q.grain) release(w, q.grain, 'festivals');
  favour(w, q.people, q.council, q.gods);
  for (const n of w.neighbors) n.trust = Math.min(100, n.trust + 2);
  ctx.refresh();
  ctx.report('religion', q.show.name + ' for Jupiter, Juno and Minerva',
    `You paid ${q.own} coins from your own purse${q.grant ? ` and the town ${q.grant}` : ''}.${q.grain ? ' Bread went round the benches.' : ''} Visitors came in from the neighbouring towns.`, 'significant');
}
/** Once a term, ten days before the poll: a magistrate who has given nothing answers for it. */
export function gamesDay(w, ctx) {
  const duty = gamesDuty(w);
  if (!duty || duty.given) return;
  if (w.day === duty.due - 60) warnGames(ctx);
  if (w.day !== duty.due) return;
  fineGames(w,ctx,Math.min(FINE,gamesPurse(w).wealth),-6,-2,-8);
}
export function warnGames(ctx) {
  ctx.report('politics', 'The games are owed', 'Sixty days remain to give the show your office owes to Jupiter, Juno and Minerva.', 'significant');
}
export function fineGames(w,ctx,fine,people,council,gods) {
  const own = gamesPurse(w);
  changeGroupWealth(w, own.id, -fine);
  w.treasury += fine;
  favour(w, people, council, gods);
  ctx.report('politics', 'A year without games', `The council takes ${fine} coins from your family for the show you did not give, and the voters have noticed.`, 'urgent');
}
