// What a date says when it is looked at closely: the year of the city, whose consulship it was at Rome, who was archon at Athens, and the
// Gregorian date. And how a date written on the page is found again under the pointer. Presentation only.
import { archonOf, archonYear } from './archons.js';
import { cityYear, civil, consularYear, gregorianDate, romanDay, ROMAN_DAY } from './civil-calendar.js';
import { campaignDay } from './day-count.js';
import { CONSULAR_NOTES, DICTATOR_YEARS, FASTI, SUFFECTS } from './fasti.js';

/** The consuls of a year BCE in one line, or an empty string past the end of the Fasti. */
function consulsLine(year) {
  const pair = FASTI[year];
  if (!pair) return DICTATOR_YEARS.includes(year) ? 'No consuls at Rome in the traditional count. A separate year for the dictator is disputed.' : '';
  return pair.length > 1 ? `Consuls at Rome: ${pair[0]} and ${pair[1]}` : `Consul at Rome without a colleague: ${pair[0]}`;
}
/** From which day of March-to-February, `[month, day]`, a suffect was in office; without one the sources give no day. Livy 23.31, 41.17; Appian, Civil Wars 1.75; Suetonius, Julius 76, 80; Dio 46.45–46. */
const SUFFECT_SINCE = Object.freeze({ 215: [0, 15], 176: [5, 3], 108: [10, 1], 86: [10, 13], 45: [7, 1], 44: [0, 15], 43: [5, 19] });
function suffectLine(c, year) {
  if (!SUFFECTS[year]) return '';
  const place = (month, day) => (month + (year <= 153 ? 2 : 0)) % 12 * 32 + day, since = SUFFECT_SINCE[year];
  // The pair that entered in March still dates the first fortnight of the next March.
  return !since || c.yearBCE < year || place(c.month, c.day) >= place(...since) ? `Suffect: ${SUFFECTS[year]}` : '';
}
const ARCHON = Object.freeze({
  '': (years, name) => `Archon at Athens in ${years}: ${name}`, person: (years, name) => `Archon at Athens in ${years}, perhaps: ${name}`, damage: (years, name) => `Archon at Athens in ${years}, his name broken on the stone: ${name}`,
  place: (years, name) => `Archon at Athens in ${years}, as scholars now order the lists: ${name}`, none: years => `At Athens ${years} was a year without an archon, anarchia, in the war with Sulla`
});
function archonLine(jd) {
  const found = archonOf(archonYear(jd)); if (!found) return '';
  return found.name || found.doubt ? ARCHON[found.doubt](found.years, found.name) : `No archon at Athens is known for ${found.years}`;
}
/** One line each. Where history goes its own way (`recorded` false) nobody’s name is given. */
export function dateLines(day, startYearBCE, recorded = true) {
  const c = civil(day, startYearBCE), consuls = consularYear(c);
  return [`Year ${cityYear(c)} of the city, by Varro’s count`, ...recorded ? [consulsLine(consuls), CONSULAR_NOTES[consuls], suffectLine(c, consuls), archonLine(campaignDay(day, startYearBCE))] : [], `${gregorianDate(day, startYearBCE).text} in the Gregorian calendar`].filter(Boolean);
}
/** The lines for a day of a campaign. */
export const dateLinesOf = (w, day = w.day) => dateLines(day, w.startYearBCE ?? 240, w.historyMode !== 'counterfactual');

const ROMAN = new RegExp(`${ROMAN_DAY}(?:\\s(\\d+)\\sAUC)?`, 'g');
/** How far from today a date without its year may lie (dayText in civil-calendar.js), and about one of which the year is known. */
const REACH = 420;
/** The campaign day of a Roman date as the game writes it, or null: the one nearest to today, or in the year of the city that it names. */
function dayOf(w, written, city) {
  const start = w.startYearBCE ?? 240, day = written.replace(/\s/g, ' '), middle = city ? w.day + (city - cityYear(civil(w.day, start))) * 360 : w.day;
  // Earlier saves used the old names even after the decrees. Accept those spellings too.
  const oldName = /Quinct|Sext/.test(day);
  for (let away = 0; away <= REACH; away++) for (const d of away ? [middle - away, middle + away] : [middle]) {
    if (d < 0) continue;
    const c = civil(d, start);
    if (city && cityYear(c) !== city) continue;
    if (romanDay(c, true, oldName) === day || romanDay(c, false, oldName) === day) return d;
  }
  return null;
}
/** The date written in `text` at a place in it: `{ from, to, day }`, or null. */
export function dateAt(w, text, at) {
  for (const m of text.matchAll(ROMAN)) if (at >= m.index && at <= m.index + m[0].length) {
    const day = dayOf(w, m[1] ? m[0].replace(/\s\d+\sAUC$/, '') : m[0], m[1] ? Number(m[1]) : 0); return day === null ? null : { from: m.index, to: m.index + m[0].length, day };
  }
  return null;
}
/** The date under a point of the page: `{ day, rect }`, or null. */
export function dateUnder(w, x, y) {
  const spot = document.caretPositionFromPoint?.(x, y) ?? document.caretRangeFromPoint?.(x, y), node = spot?.offsetNode ?? spot?.startContainer;
  if (node?.nodeType !== Node.TEXT_NODE) return null;
  const found = dateAt(w, node.data, spot.offset ?? spot.startOffset); if (!found) return null;
  const range = document.createRange(); range.setStart(node, found.from); range.setEnd(node, found.to);
  const rect = range.getBoundingClientRect(); return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom ? { day: found.day, rect } : null;
}
