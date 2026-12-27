// The Roman civil calendar before Caesar, as a pure function of the day count and the starting year.
//
// The engine's farming year is a schematic 360 days from the spring (crops, weather and seasons follow it). The civil
// year the magistrates, the priests and the contracts follow is the republican one: twelve months of 31 or 29 days and a
// February of 28, 355 days in all, with a month of 27 days put in after the Terminalia (23 February) when the pontiffs
// at Rome decide it (Censorinus 20; Macrobius, Sat. 1.13). They did not decide it regularly. The solar eclipse of
// 14 March 190 BCE is dated by Livy (37.4) to 11 Quinctilis, and the lunar eclipse of 21 June 168 to the night after
// 3 September (44.37): the calendar ran some four months ahead of the sun in 190 and two and a half in 168. Caesar
// found it three months out and gave 46 BCE 445 days (Suetonius, Julius 40; Censorinus 20.8).
//
// Here the pontiffs intercalate whenever that brings the calendar nearer to where the sources put it in that year.
// Because the engine's year is 360 days and not 365¼, a common year gains five days on the sun, not ten: the pontiffs
// of the game need the extra month less often than the real ones did, and the drift before 190 starts a little early.

import {economy} from './economy-engine.js';
/** The market cycle: every eighth day is nundinae. */
export const NUNDINAE = 8;
export const INTERCALARIS = 12;
/** Martius … Februarius, then the intercalary month; 13 and 14 are the two months Caesar added to 46 BCE. */
export const CIVIL_MONTHS = Object.freeze(['March', 'April', 'May', 'June', 'Quinctilis', 'Sextilis', 'September', 'October', 'November', 'December', 'January', 'February', 'Intercalaris', 'Intercalaris prior', 'Intercalaris posterior']);
/** The months' own names, in the order of CIVIL_MONTHS. */
export const LATIN_MONTHS = Object.freeze(['Martius', 'Aprilis', 'Maius', 'Iunius', 'Quinctilis', 'Sextilis', 'September', 'October', 'November', 'December', 'Ianuarius', 'Februarius', 'Intercalaris', 'Intercalaris prior', 'Intercalaris posterior']);
export const aheadTarget = year => economy.ahead_target(year);
const buffer = new Int32Array(economy.memory.buffer, economy.civil(0,240,false),9);
/** The Rust engine owns a single nine-word scratch record. Each caller gets
 * an independent date, including the original sign of the first Kalends. */
export function civil(dayIndex,startYearBCE=240,even=false){
  economy.civil(dayIndex,startYearBCE,!!even);
  const yearBCE=buffer[0],kalends=buffer[1]===0&&yearBCE===startYearBCE?-0:buffer[1];
  return {yearBCE,kalends,days:buffer[2],added:buffer[3],ahead:buffer[4],of:buffer[5],
    julian:yearBCE<=45,month:buffer[6],day:buffer[7],length:buffer[8]};
}
/** Day and month in English, as the reports of a campaign write them; the year too when the day is most of a year away. */
export function dayText(w, day) { const c = civil(day, w.startYearBCE); return `${c.day} ${CIVIL_MONTHS[c.month].replace(/ \(.*/, '')}${Math.abs(day - w.day) > 300 ? ` ${yearLabel(civilYear(c))}` : ''}`; }
/** Length in days of the civil year in which a day falls: what a year's term of office, begun that day, lasts. */
export const civilYearDays = (dayIndex, startYearBCE, even = false) => { economy.civil(dayIndex,startYearBCE,!!even); return buffer[2]; };

/** The day on which the intercalary month begins in the civil year of this day, or −1 when none is put in. */
export function intercalationDay(dayIndex, startYearBCE) {
  const c = civil(dayIndex, startYearBCE);
  return c.added === 22 || c.added === 23 ? c.kalends + c.days - 27 : -1;
}

/** The year BCE (0 and below: CE) to which a civil date belongs in the modern count: January, February and the month put in after it fall in the next year. */
export const civilYear = c => c.yearBCE - (c.month >= 10 && c.month <= INTERCALARIS ? 1 : 0);
export const yearLabel = yearBCE => yearBCE > 0 ? `${yearBCE} BCE` : `${1 - yearBCE} CE`;

const LONG = new Set([0, 2, 4, 7]); // March, May, Quinctilis, October keep Nones on 7, Ides on 15

const ADJ = ['Martiae', 'Apriles', 'Maiae', 'Iuniae', 'Quinctiles', 'Sextiles', 'Septembres', 'Octobres', 'Novembres', 'Decembres', 'Ianuariae', 'Februariae', 'Intercalares', 'Intercalares priores', 'Intercalares posteriores'];
const ABBR = ['Mart.', 'Apr.', 'Mai.', 'Iun.', 'Quinct.', 'Sext.', 'Sept.', 'Oct.', 'Nov.', 'Dec.', 'Ian.', 'Feb.', 'Interc.', 'Interc. pr.', 'Interc. post.'];
const numeral = n => 'X'.repeat(Math.floor(n / 10)) + ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][n % 10];
/** The month that follows in this civil year: the intercalary month after a shortened February, Caesar's two after November 46. */
const following = c => c.month === 11 ? (c.added && !c.julian ? INTERCALARIS : 0) : c.month === INTERCALARIS ? 0 : c.month === 8 && c.added > 60 ? 13 : c.month === 13 ? 14 : c.month === 14 ? 9 : c.month + 1;

/** A civil date counted inclusively to the next Kalends, Nones or Ides, as the Romans wrote it. */
export function romanDay(c) {
  const nones = LONG.has(c.month) ? 7 : 5, ides = nones + 8;
  const before = (target, mark, m) => (target - c.day === 1 ? `pridie ${mark} ${ABBR[m]}` : `a.d. ${numeral(target - c.day + 1)} ${mark} ${ABBR[m]}`);
  if (c.day === 1) return `Kalendae ${ADJ[c.month]}`;
  if (c.day === nones) return `Nonae ${ADJ[c.month]}`;
  if (c.day === ides) return `Idus ${ADJ[c.month]}`;
  if (c.day < nones) return before(nones, 'Non.', c.month);
  if (c.day < ides) return before(ides, 'Id.', c.month);
  return before(c.length + 1, 'Kal.', following(c));
}
/** So many days from now, as one says it. */
export const ahead = d => d <= 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d.toLocaleString('en')} days`;
