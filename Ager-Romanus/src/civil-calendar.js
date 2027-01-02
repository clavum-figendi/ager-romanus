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
import {campaignDay,gregorian,julianDay} from './day-count.js';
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
// Censorinus 22 dates both changes by the consuls. Cicero still writes Quintilis when
// protesting the new Iulius in July 44 (Att. 16.1.1). We use the official forms for dates.
export const renamedMonth = (month, yearBCE) => month === 4 && yearBCE <= 44 ? 'Iulius'
  : month === 5 && yearBCE <= 8 ? 'Augustus' : null;
export const latinMonth = c => renamedMonth(c.month, c.yearBCE) ?? LATIN_MONTHS[c.month];
export const numeral = n => 'X'.repeat(Math.floor(n / 10)) + ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][n % 10];
/** The month that follows in this civil year: the intercalary month after a shortened February, Caesar's two after November 46. */
const following = c => c.month === 11 ? (c.added && !c.julian ? INTERCALARIS : 0) : c.month === INTERCALARIS ? 0 : c.month === 8 && c.added > 60 ? 13 : c.month === 13 ? 14 : c.month === 14 ? 9 : c.month + 1;

/** A civil date counted inclusively to the next Kalends, Nones or Ides, as the Romans wrote it. `short` abbreviates the three named days as well, the form that fits any sentence: Kal. Mart., Id. Mart. */
export function romanDay(c, short = false, oldNames = false) {
  const nones = LONG.has(c.month) ? 7 : 5, ides = nones + 8;
  // Inclusive counts sometimes name next month (e.g. pridie Kal. Iul. in June).
  const name = m => oldNames ? null : renamedMonth(m, c.yearBCE);
  const brief = m => { const renamed = name(m); return renamed ? renamed.slice(0, 3) + '.' : ABBR[m]; };
  const before = (target, mark, m) => (target - c.day === 1 ? `pridie ${mark} ${brief(m)}` : `a.d. ${numeral(target - c.day + 1)} ${mark} ${brief(m)}`);
  const adj = name(c.month)?.replace(/us$/, 'ae') ?? ADJ[c.month];
  const on = (mark, name) => short ? `${mark} ${brief(c.month)}` : `${name} ${adj}`;
  if (c.day === 1) return on('Kal.', 'Kalendae');
  if (c.day === nones) return on('Non.', 'Nonae');
  if (c.day === ides) return on('Id.', 'Idus');
  if (c.day < nones) return before(nones, 'Non.', c.month);
  if (c.day < ides) return before(ides, 'Id.', c.month);
  return before(c.length + 1, 'Kal.', following(c));
}

/** Any date that romanDay writes, as the source of a regular expression. */
export const ROMAN_DAY = '(?:(?:(?:a\\.d\\.\\s[IVX]+|pridie)\\s)?(?:Kal|Non|Id)\\.|Kalendae|Nonae|Idus)\\s[A-Z][a-z]+\\.?(?:\\s(?:pr\\.|post\\.|priores|posteriores))?';

/** The year BCE whose consuls are in office on a civil date. The game uses 1 May as an approximation down to 223, on the Ides of March from 222 to 154, and on 1 January from 153 (see consularEntry in republican-governance.js for the sources). */
export function consularYear(c) {
  // Livy 8.20 explicitly gives the Kalends of Quinctilis for the pair of 329.
  if (c.yearBCE === 329) return c.month >= 4 ? 329 : 330;
  if (civilYear(c) <= 153) return civilYear(c);
  return (c.yearBCE > 222 ? c.month >= 2 : c.month > 0 || c.day >= 15) ? c.yearBCE : c.yearBCE + 1;
}
/** The year of the city, *ab urbe condita*, as Varro counted: one number for each pair of consuls, 753 BCE being the first. It changes when new consuls enter office. */
export const cityYear = c => 754 - consularYear(c);

const GREGORIAN_MONTHS = Object.freeze(['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']);
/**
 * The same day in the Gregorian calendar, carried back as historians do: `{ yearBCE, month, day, short, text }`. Under the Republic the civil date says little about the
 * season, and the day is found by its place in the sun's year, which Livy's eclipses tie to the civil dates (above). From 1 January 45 the civil date is Caesar's, and is converted as it stands.
 */
export function gregorianDate(dayIndex, startYearBCE = 240) {
  const c = civil(dayIndex, startYearBCE), y = civilYear(c), [year, month, day] = gregorian(y <= 45 ? julianDay(1 - y, (c.month + 2) % 12 + 1, c.day) : campaignDay(dayIndex, startYearBCE));
  const short = `${day} ${GREGORIAN_MONTHS[month - 1]}`; return { yearBCE: 1 - year, month, day, short, text: `${short} ${yearLabel(1 - year)}` };
}
/** A Roman date set so that no line ends inside it. */
const unbroken = date => date.replaceAll(' ', '\u00a0');
/** A day at the head of a page or in a ledger: the Roman date with the year of the city, and beside it the Gregorian date. */
export function dateHeading(day, startYearBCE = 240) { const c = civil(day, startYearBCE); return `${unbroken(romanDay(c))} ${cityYear(c)} AUC · ${gregorianDate(day, startYearBCE).text}`; }
/** A day within a sentence: the Roman date with the Gregorian one in brackets, both with their years when `years` is asked for. */
export function dateText(day, startYearBCE = 240, years = false) {
  const c = civil(day, startYearBCE), g = gregorianDate(day, startYearBCE), roman = unbroken(romanDay(c, true));
  return years ? `${roman} ${cityYear(c)} AUC (${g.text})` : `${roman} (${g.short})`;
}
/** A day as the reports of a campaign write it, with the years when it is most of a year away. */
export const dayText = (w, day) => dateText(day, w.startYearBCE, Math.abs(day - w.day) > 300);
/** So many days from now, as one says it. */
export const ahead = d => d <= 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d.toLocaleString('en')} days`;
