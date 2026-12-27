// An army in winter quarters. It sleeps in somebody's house, eats somebody's hay, and leaves receipts. What is lent to
// it, taken by it and caught from it is counted; whether Rome honours the receipts is another matter.
import { tally } from '../number-words.js';
import { roll } from '../kernel.js';
import { fit } from './state.js';
import { journeyDays } from './decrees.js';

export const SHELTER = Object.freeze({ houses: { name: 'in every house', theft: 3, sick: 3, sour: 6 }, rich: { name: 'in the large houses', theft: 2, sick: 1, sour: 2 }, camp: { name: 'under canvas outside the wall', theft: 1, sick: 2, sour: 1 }, halls: { name: 'in the porticoes and stores', theft: 2, sick: 2, sour: 3 } });
const camped = w => w.settlement.realm.quartered > w.day;
/** Begins on the day the army comes in, and closes when it has marched. */
export function billetsDay(w, ctx) {
  const g = w.constitution; let b = g.billet;
  if (camped(w) && !b) { b = g.billet = { since: w.day, men: 300 + 50 * roll(w, 'billet-men', w.day, 7), where: 'houses', guard: false, fodder: 0, stolen: 0, sick: 0, receipts: 0 }; ctx.open('billets', {}); }
  if (!b) return;
  if (camped(w)) {
    if ((w.day - b.since) % 10 !== 9) return;
    const s = SHELTER[b.where], hay = Math.floor(b.men / 25); b.fodder += hay; b.receipts += Math.floor(hay / 2) + 4;
    for (const d of w.country) if (!d.daysFromTown) { const q = Math.min(d.grain, hay); d.grain -= q; d.mood = fit(d.mood - 2, 0, 100); }
    const lost = Math.min(w.cohorts[0].wealth, b.guard ? s.theft : s.theft * 4); w.cohorts[0].wealth -= lost; b.stolen += lost;
    if (roll(w, 'billet-cough', w.day, 10) < s.sick) { b.sick++; for (const x of w.society.groups) if (x.cohort < 2) x.health = fit(x.health - 2, 0, 100); }
    w.factions[0].support = fit(w.factions[0].support - (b.where === 'houses' ? 1 : 0), 0, 100);
    return;
  }
  g.billet = null; g.receipts.push({ day: w.day, coins: b.receipts, sent: null, due: null }); if (g.receipts.length > 8) g.receipts.shift();
  ctx.report('administration', 'What the army left', `${tally(b.receipts, 'coins')} in receipts, ${b.fodder} measures of fodder gone${b.stolen ? `, ${tally(b.stolen, 'coins')}’ worth missing from poor houses` : ''}${b.sick ? `, and coughing in ${tally(b.sick * 4, 'houses')}` : ''}.`, 'significant');
  ctx.open('receipts', { coins: b.receipts });
}
/** Letters about old receipts come back in their own time, with money or with thanks. */
export function receiptsDay(w, ctx) {
  for (const r of w.constitution.receipts) if (r.due !== null && w.day >= r.due) {
    r.due = null; const rome = w.settlement.realm.rome, share = roll(w, 'receipt', r.sent, 100) + rome.influence + Math.trunc(Math.max(...rome.friends.map(f => f.favour)) / 3) >= 95 ? 100 : roll(w, 'receipt-part', r.sent, 2) ? 40 : 0, paid = Math.floor(r.coins * share / 100);
    w.treasury += paid; ctx.report('economy', share === 100 ? 'Rome pays its receipts' : share ? 'Rome pays part of its receipts' : 'Rome thanks the town', share ? `${paid} of ${tally(r.coins, 'coins')}, in new silver.` : `The quaestor who signed for ${tally(r.coins, 'coins')} is dead, and nobody knows his hand.`, 'significant');
  }
}
export const sendReceipts = w => { const r = w.constitution.receipts.at(-1); if (r) { r.sent = w.day; r.due = w.day + 2 * journeyDays(w, 'roman-senate') + 40 + roll(w, 'receipt-wait', w.day, 60); } };
export function validateBillets(w, must, record, int) {
  const { billet: b, receipts } = w.constitution; if (b !== null) { record(b, 'since men where guard fodder stolen sick receipts'); must(int(b.men, 1, 5000) && Object.hasOwn(SHELTER, b.where) && int(b.receipts, 0, 1e6), 'billet'); }
  must(Array.isArray(receipts) && receipts.length <= 8 && receipts.every(r => int(r.coins, 0, 1e6)), 'receipts');
}
