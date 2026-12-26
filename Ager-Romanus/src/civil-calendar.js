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

const SOLAR_YEAR = 360;
const COMMON_YEAR = 355;
/** The market cycle: every eighth day is nundinae. */
export const NUNDINAE = 8;
export const INTERCALARIS = 12;
/** Martius … Februarius, then the intercalary month; 13 and 14 are the two months Caesar added to 46 BCE. */
export const CIVIL_MONTHS = Object.freeze(['March', 'April', 'May', 'June', 'Quinctilis', 'Sextilis', 'September', 'October', 'November', 'December', 'January', 'February', 'Intercalaris', 'Intercalaris prior', 'Intercalaris posterior']);
/** The months' own names, in the order of CIVIL_MONTHS. */
export const LATIN_MONTHS = Object.freeze(['Martius', 'Aprilis', 'Maius', 'Iunius', 'Quinctilis', 'Sextilis', 'September', 'October', 'November', 'December', 'Ianuarius', 'Februarius', 'Intercalaris', 'Intercalaris prior', 'Intercalaris posterior']);
const LENGTHS = Object.freeze([31, 29, 31, 29, 31, 29, 29, 31, 29, 29, 29, 28]);
/** Caesar’s months, from 1 January 45. */
const JULIAN_LENGTHS = Object.freeze([31, 30, 31, 30, 31, 31, 30, 31, 30, 31, 31, 28]), JULIAN_YEAR = 365;
// [year BCE, days the civil calendar runs ahead of the sun]. Before the Hannibalic war and between 146 and 64 it is
// taken to be in step, which the sources neither prove nor contradict.
const AHEAD = Object.freeze([[214, 0], [190, 119], [168, 74], [146, 0], [64, 0], [47, 80]]);
/** From March 45 BCE the year is Caesar's: in step with the sun, in months of their true length. January and February 45, which close the long year 46 here, are his too. */
const JULIAN_FROM = 45;

/** Where the sources put the calendar in a given year: days ahead of the sun. */
export function aheadTarget(yearBCE) {
  if (yearBCE >= AHEAD[0][0] || yearBCE <= JULIAN_FROM) return 0;
  const i = AHEAD.findIndex(([y]) => y < yearBCE), [y0, a0] = AHEAD[i - 1] ?? AHEAD.at(-1), [y1, a1] = AHEAD[i] ?? AHEAD.at(-1);
  return y0 === y1 ? a0 : Math.round(a0 + (a1 - a0) * (y0 - yearBCE) / (y0 - y1));
}

/** Days added to the civil year that begins in March of this year BCE, given how far ahead the calendar stands and how many months have been put in so far. */
function added(yearBCE, ahead, count, even) {
  if (yearBCE <= JULIAN_FROM) return SOLAR_YEAR - COMMON_YEAR;
  if (yearBCE === 47) return 23;                       // the intercalation of February 46
  if (yearBCE === 46) return even ? 67 : 69;                       // Caesar's two extra months, between November and December
  return ahead + SOLAR_YEAR - COMMON_YEAR - aheadTarget(yearBCE - 1) > 11 ? 22 + count % 2 : 0;
}

/**
 * The civil date of a day. `kalends` is the day on which the civil year began (the Kalends of March), `days` its
 * length, `added` the days put in, `month` an index into CIVIL_MONTHS, `day` the day of that month from 1, `length`
 * the length of that month, `ahead` how many days the calendar ran ahead of the sun when the year began, `of` the
 * day of the civil year from 0, and `yearBCE` the year in which that March fell.
 */
export function civil(dayIndex, startYearBCE = 240, even = false) {
  let yearBCE = startYearBCE, ahead = aheadTarget(startYearBCE), kalends = -ahead, count = 0, extra = added(yearBCE, ahead, count, even);
  while (dayIndex >= kalends + COMMON_YEAR + extra) {
    kalends += COMMON_YEAR + extra; ahead += SOLAR_YEAR - COMMON_YEAR - extra; if (extra === 22 || extra === 23) count++;
    yearBCE--; extra = added(yearBCE, ahead, count, even);
  }
  const of = dayIndex - kalends, julian = yearBCE <= JULIAN_FROM, date = { yearBCE, kalends, days: COMMON_YEAR + extra, added: julian ? 0 : extra, ahead: julian ? 0 : ahead, of, julian };
  // `even`: the older rules, shared with the Rust core, count Caesar’s year in twelve months of thirty days.
  if (julian && even) return { ...date, month: Math.floor(of / 30), day: of % 30 + 1, length: 30 };
  if (julian) {
    // The farming year has 360 days and Caesar’s 365: five dates in the year are passed over, evenly spread, and every month keeps its true length.
    let rest = Math.floor(of * JULIAN_YEAR / SOLAR_YEAR), month = 0; while (rest >= JULIAN_LENGTHS[month]) rest -= JULIAN_LENGTHS[month++];
    return { ...date, month, day: rest + 1, length: JULIAN_LENGTHS[month] };
  }
  // February stops after the Terminalia (or a day later) and the 27-day month takes its place and its last days.
  const months = LENGTHS.map((n, m) => [m, m === 11 && extra && extra < 60 ? extra + 1 : extra === 69 && m === 10 ? 31 : n]);
  if (extra > 60) months.splice(9, 0, [13, 33], [14, 34]); else if (extra) months.push([INTERCALARIS, 27]);
  let rest = of;
  for (const [month, length] of months) { if (rest < length) return { ...date, month, day: rest + 1, length }; rest -= length; }
  throw new Error('Civil date out of range');
}

/** Day and month in English, as the reports of a campaign write them; the year too when the day is most of a year away. */
export function dayText(w, day) { const c = civil(day, w.startYearBCE); return `${c.day} ${CIVIL_MONTHS[c.month].replace(/ \(.*/, '')}${Math.abs(day - w.day) > 300 ? ` ${yearLabel(civilYear(c))}` : ''}`; }
/** Length in days of the civil year in which a day falls: what a year's term of office, begun that day, lasts. */
export const civilYearDays = (dayIndex, startYearBCE, even = false) => civil(dayIndex, startYearBCE, even).days;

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
