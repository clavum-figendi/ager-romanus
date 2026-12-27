// The senate hears whom it likes, when it likes. An envoy needs letters from his town, a friend to name him, a
// magistrate who puts him on the list, and a day when the fathers meet. He may be heard, sent on to a commander, or go
// home unanswered. The waiting and the odds are invented; the steps are general knowledge.
import { tally } from '../number-words.js';
import { roll } from '../kernel.js';
import { comitial } from '../house.js';
import { halveService } from '../republican-governance.js';
import { YEAR, fit, yearNow } from './state.js';

const LONGEST = 45;
/** Letters from the town: a decree for envoys within the year. */
export const credentials = w => w.constitution.decrees.some(d => d.terms.purpose === 'embassy' && w.day - (d.until - 90) < YEAR);
const best = w => [...w.settlement.realm.rome.friends].sort((a, b) => b.favour - a.favour)[0] ?? null;
export const sponsor = w => { const f = best(w); return f && f.favour >= 30 ? f : null; };
/** The fathers did not sit on a day kept for the people’s votes (the Pupian rule, of uncertain date). */
function meeting(w, from) { let day = from; while (comitial(w, day) && day < from + 20) day++; return day; }
export const askIssue = w => w.constitution.audience?.state === 'waiting' ? 'You are on the list. Wait for the day.' : !credentials(w) ? 'You carry no letters from the town. Envoys need a decree at home first.' : !sponsor(w) ? 'Nobody will bring you in. A friend at Rome must think better of you first (30).' : '';
export function ask(w) {
  const f = sponsor(w), wait = 2 + roll(w, 'convene', w.day, 14) + (yearNow(w) <= 218 && yearNow(w) >= 201 ? 5 : 0) - Math.trunc(f.favour / 25);
  w.constitution.audience = { asked: w.day, sponsor: f.name, meets: Math.min(w.day + LONGEST - 5, meeting(w, w.day + Math.max(2, wait))), state: 'waiting', want: null };
  return `${f.name} has put your name before the praetor. The fathers next sit on business like yours in about ${tally(w.constitution.audience.meets - w.day, 'days')}. You take a room near the Forum Holitorium.`;
}
export const waiting = w => w.constitution.audience?.state === 'waiting';
/** On the day itself. Your question is put, if you are still there. */
export function audienceDay(w, ctx) {
  const a = w.constitution.audience; if (a?.state !== 'waiting') return;
  if (!w.peers.visit || w.peers.visit.home !== null) { a.state = 'left'; ctx.report('politics', 'Your name was called', `${a.sponsor} had to say that you had gone home.`); return; }
  if (w.day >= a.meets) { a.state = 'called'; ctx.open('hearing', {}); }
}
/** What the fathers do with a request: grant it, pass it to a commander, or thank you for coming. */
export function outcome(w, want, weight) {
  const rome = w.settlement.realm.rome, f = best(w), score = rome.influence + Math.trunc((f?.favour ?? 0) / 2) + Math.trunc((w.constitution.service - 50) / 2) + weight + roll(w, 'senate', w.day, 51) - 25;
  const state = score >= 62 ? 'granted' : score >= 40 ? 'referred' : 'unanswered'; Object.assign(w.constitution.audience, { state, want }); return state;
}
const GRANT = Object.freeze({
  settlers(w) { w.constitution.arrivals.country += 60; w.constitution.arrivals.town += 20; return 'Eighty families may be enrolled. Three men will be named to bring them.'; },
  men(w) { halveService(w); w.constitution.service = fit(w.constitution.service + 6, 0, 100); return 'Half the men may go home for this year.'; },
  grain(w) { const q = 600; w.grain += q; w.stats.grainLedger.imports += q; return `${q} measures of Sicilian grain are assigned to you from the ships at Puteoli.`; },
  funds(w) { w.treasury += 500; return '500 coins are paid out from the treasury in the temple of Saturn, for the town’s public works, and written down there twice.'; },
  guard(w) { w.settlement.realm.reliefUntil = w.day + 60; return 'A praetor is to send you a cohort for sixty days.'; },
  honour(w) { w.settlement.realm.rome.influence = fit(w.settlement.realm.rome.influence + 8, 0, 100); return 'It is decreed that the town has acted well, and the words are to be cut in bronze.'; },
});
/** Does what the senate decreed, and counts the hands of the town again. */
const granted = (w, want, ctx) => { const text = GRANT[want](w); ctx.refresh(); return text; };
export function plead(w, want, weight, ctx) {
  const state = outcome(w, want, weight), rome = w.settlement.realm.rome;
  if (state === 'granted') ctx.report('politics', 'The senate grants it', granted(w, want, ctx), 'urgent');
  else if (state === 'referred') { rome.influence = fit(rome.influence + 2, 0, 100); w.constitution.referred = { want, due: w.day + 30 + roll(w, 'refer', w.day, 60) }; ctx.report('politics', 'You are sent to a commander', 'The matter belongs to the magistrate in the field, they say. A letter goes with you, and his answer will follow you home.', 'significant'); }
  else ctx.report('politics', 'No answer', `Two consulars talked through your speech. ${w.constitution.audience.sponsor} says that it could have been worse.`, 'significant');
  if (w.peers.visit) w.peers.visit.arrive = Math.min(w.peers.visit.arrive, w.day);
}
export function referredDay(w, ctx) {
  const r = w.constitution.referred; if (!r || w.day < r.due) return; w.constitution.referred = null;
  if (roll(w, 'commander-answer', r.due, 100) + w.constitution.service >= 90) ctx.report('politics', 'The commander agrees', granted(w, r.want, ctx), 'significant'); else ctx.report('politics', 'The commander regrets', 'He has read the letter, and he has a war to see to.');
}
export function validateAudience(w, must, record, int) {
  const { audience: a, referred: r } = w.constitution; if (a !== null) { record(a, 'asked sponsor meets state want'); must(int(a.asked, 0, w.day) && int(a.meets, a.asked, a.asked + LONGEST) && ['waiting', 'called', 'left', 'granted', 'referred', 'unanswered'].includes(a.state) && (a.want === null || Object.hasOwn(GRANT, a.want)), 'audience'); }
  if (r !== null) { record(r, 'want due'); must(Object.hasOwn(GRANT, r.want) && int(r.due, 0, 1e9), 'referred'); }
}
