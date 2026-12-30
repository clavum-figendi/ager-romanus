// Three registers that used to be kept in several places: who stands where at night, which feasts are kept and who pays,
// and what has happened, by date. They are read from the campaign and store nothing of their own.
import { tally } from '../number-words.js';
import { menAgainst } from '../battle.js';
import { feriaeAhead, feriaOn } from '../house.js';
import { gamesDuty, lastGames, lastPlay, SHOWS } from '../games.js';
import { streetOrder } from '../street-business.js';
import { crews, duties } from '../quarter.js';
import { formations } from '../encounter.js';
import { affairs, isOffice, nameIn, nameOf, holdersOf, personOf, phaseOf, recordOf, titleOf } from './state.js';
import { thing } from './contracts.js';
import { PURPOSES } from './purposes.js';
import { openDecrees } from './decrees.js';

export const FROM = Object.freeze({ garrison: 'Men under arms', base: 'Towers and barracks', army: 'The army in quarters', warship: 'The ship’s crew', watch: 'Citizens who come running', tumultus: 'The levy in a tumult', enrolled: 'Men on the new roll', auxilia: 'Auxiliaries', relief: 'The Roman cohort', allies: 'Allied peoples', villages: 'The villages', sworn: 'Sworn neighbours', muster: 'The muster', friends: 'Friends sent for', sally: 'The sally', yours: 'Those you brought' });
/** Every post, with its men, its end and the panel where it is set. The first part is what the fight at the wall counts. */
export function posts(w) {
  const threat = w.settlement.world.threats[0] ?? null, wall = menAgainst(w, threat).map(([id, men]) => ({ id, name: FROM[id] ?? id, men, until: null, set: 'realm:arms' })), gates = streetOrder(w, 'civic.gates');
  const night = [
    { id: 'gates', name: gates?.command.barred ? 'The gates are barred at dusk' : 'The gates stand open until dark', men: 2, until: gates ? gates.day + 60 : null, set: 'realm:arms' },
    ...crews(w).map(e => ({ id: `crew-${e.data.tile}`, name: e.data.to === undefined ? duties[e.data.duty].name : 'A lamp patrol through the streets', men: 6, until: e.day, set: 'quarter', tile: e.data.tile })),
    ...w.queue.filter(e => e.type === 'signal' && e.day > w.day).map(e => ({ id: `signal-${e.data.tile}`, name: 'Lookouts at a signal fire', men: 2, until: e.day, set: 'signals', tile: e.data.tile })),
  ];
  return { threat, wall, night, stand: formations[w.civic.watch.formation], total: wall.reduce((n, p) => n + p.men, 0) };
}
/** Whoever has died since presides over nothing. */
const living = (w, id) => personOf(w, id) ? id : null;
const priest = w => { const ids = affairs(w).rites.carryOut, id = ids.find(x => isOffice(w, x) && holdersOf(w, x).length); return id ? { person: living(w, holdersOf(w, id)[0].holder), office: titleOf(w, id) } : { person: null, office: ids[0] ? titleOf(w, ids[0]) : 'nobody' }; };
/** What pays for the feasts that the town keeps every year. */
export const SACRED = 'The sacred budget';
/** The year's feasts in the order they fall: who pays, on what scale, and who presides. */
export function feasts(w) {
  const who = priest(w), duty = gamesDuty(w), open = openDecrees(w, 'rites'), greek = recordOf(w).status === 'provincial-city';
  const list = greek ? [] : feriaeAhead(w).map(([day, name]) => ({ day, name: name.replace(/^the /, 'The '), payer: feriaOn(w, day) ? SACRED : null, scale: feriaOn(w, day) ? 'Kept at public cost' : 'Kept at home', president: feriaOn(w, day) ? who.person : null }));
  for (const d of open) list.push({ day: d.until, name: PURPOSES[d.terms.purpose].name, payer: d.fund === 'family' ? nameOf(w, d.proposer) : 'The town, by decree', scale: `Up to ${tally(d.budget, 'coins')}`, president: living(w, d.proposer) });
  if (duty) list.push({ day: duty.due ?? w.day, name: 'The games of the year', payer: 'The magistrate and the town together', scale: 'Four days at Urso; here one', president: null });
  const held = lastGames(w), given = held && lastPlay(w)?.play.english; return { ahead: list.sort((a, b) => a.day - b.day || a.name.localeCompare(b.name)), last: held ? { day: held.day, name: given ?? SHOWS[held.command.show]?.name ?? 'Games', play: !!given } : null, office: who };
}
/** One dated history of the town: votes, decrees, works, cargoes, wars, deaths and what departs from the record. Newest first. */
export function annals(w) {
  const g = w.constitution, out = [], add = (day, kind, title, text = '', more = {}) => out.push({ day, kind, title, text, ...more });
  for (const e of w.events) if (e.severity !== 'info') add(e.day, e.provenance ? 'rome' : 'town', e.title, e.text);
  for (const p of g.polls) add(p.day, 'office', `${titleOf(w, p.office)}: ${p.order.slice(0, p.seats).map(o => o.name).join(' and ')}`, `${p.order[0]?.units ?? 0} of ${p.groups} groups.`);
  for (const c of g.changes) add(c.day, 'office', phaseNameOf(w, c.to), c.ahead ? 'Ahead of the record.' : '');
  for (const d of g.diverged) add(d.day, 'departs', 'This departs from the record', d.text);
  for (const x of g.contracts) if (x.state === 'done') add(Math.min(w.day, x.due ?? x.called), 'works', `${thing(w, x).replace(/^./, c => c.toUpperCase())}, by contract`, `${nameOf(w, x.man)}, for ${tally(x.price, 'coins')}; let by ${nameIn(w, x.by)}.`);
  for (const x of w.fate.warnings) add(x.day, 'failure', x.text);
  const seen = new Set(); return out.sort((a, b) => b.day - a.day || a.title.localeCompare(b.title)).filter(e => { const k = `${e.day}/${e.title}`; return !seen.has(k) && seen.add(k); });
}
const phaseNameOf = (w, id) => recordOf(w).phases[id]?.name ?? phaseOf(w).name;
