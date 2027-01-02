import test from 'node:test';
import assert from 'node:assert/strict';
import { archonOf, archonYear } from '../src/archons.js';
import { cityYear, civil, consularYear, dayText, gregorianDate, romanDay } from '../src/civil-calendar.js';
import { gregorian, julianDay, midsummer } from '../src/day-count.js';
import { dateAt, dateLines } from '../src/date-lines.js';
import { DICTATOR_YEARS, FASTI, SUFFECTS } from '../src/fasti.js';
import { translator } from '../src/translator.js';
import { dateLabel, dayLabel, fullDate } from '../src/view.js';

const plain = s => s.replaceAll('\u00a0', ' ');

test('Julian dates become Gregorian ones', () => {
  const of = (y, m, d) => gregorian(julianDay(y, m, d) + .75);
  assert.deepEqual(of(1582, 10, 5), [1582, 10, 15], 'the day the calendar was mended');
  assert.deepEqual(of(-189, 3, 14), [-189, 3, 11], 'the eclipse that Livy 37.4 records');
  assert.deepEqual(of(-43, 3, 15), [-43, 3, 13], 'the Ides of March of 44 BCE');
  assert.deepEqual(gregorian(midsummer(-199)).slice(1), [6, 23]); assert.deepEqual(gregorian(midsummer(2000)), [2000, 6, 21]);
});

test('Livy’s two eclipses tie the civil calendar to the sun, within three days', () => {
  // The sun was darkened on 14 March 190 by the Julian count, a.d. V Id. Quinct. (37.4); the moon on 21 June 168, on the night after 3 September (44.37).
  for (const [start, year, days, month, day] of [[197, 190, 13, 4, 11], [240, 190, 13, 4, 11], [197, 168, 110, 6, 3], [218, 168, 110, 6, 3]]) {
    const at = (start - year) * 360 + days, c = civil(at, start), off = (c.month - month) * 30 + c.day - day;
    assert.ok(Math.abs(off) <= 3, `${start}: ${romanDay(c)}`);
    assert.equal(gregorianDate(at, start).yearBCE, year);
  }
  assert.equal(gregorianDate((197 - 190) * 360 + 13, 197).short, '11 March');
});

test('the year of the city and the consuls change on the day the consuls enter office', () => {
  const on = (day, start) => { const c = civil(day, start); return [consularYear(c), cityYear(c)]; };
  assert.deepEqual(on(59, 240), [241, 513]); assert.deepEqual(on(60, 240), [240, 514], '1 May, probably, down to 223');
  assert.deepEqual(on(13, 218), [219, 535]); assert.deepEqual(on(14, 218), [218, 536], 'the Ides of March from 222');
  const turn = Array.from({ length: 720 }, (_, d) => d).filter(d => consularYear(civil(d, 153)) !== consularYear(civil(d + 1, 153))).map(d => romanDay(civil(d + 1, 153)));
  assert.deepEqual([...new Set(turn)], ['Kalendae Ianuariae'], 'and 1 January from 153');
  for (let year = 330; year >= 27; year--) {
    if (DICTATOR_YEARS.includes(year)) assert.equal(FASTI[year], undefined);
    else assert.equal(FASTI[year]?.length, year === 45 ? 1 : 2, `consuls of ${year}`);
  }
});

test('the two foundations use the early fasti and mark gaps and variant accounts', () => {
  assert.equal(consularYear(civil(119, 329)), 330);
  assert.equal(consularYear(civil(120, 329)), 329);
  assert.equal(romanDay(civil(120, 329)), 'Kalendae Quinctiles');
  assert.deepEqual(FASTI[329], ['Lucius Aemilius Mamercinus II', 'Gaius Plautius Decianus']);
  assert.deepEqual(FASTI[328], ['Publius Plautius Proculus', 'Publius Cornelius Scapula']);
  assert.match(dateLines(0, 329).join(' '), /Papirius Crassus II/);
  assert.match(dateLines(120, 329).join(' '), /Livy 8.20/);
  assert.match(dateLines(130, 328).join(' '), /Livy 8.22/);
  for (const year of [324, 309, 301]) assert.match(dateLines(130, year).join(' '), /No consuls.*disputed/);
  assert.match(dateLines(130, 322).join(' '), /Fabius Maximus Rullianus and Lucius Fulvius Curvus/);
  assert.match(SUFFECTS[305], /Fulvius Curvus Paetinus/);
  for (const year of [329, 328, 326, 324, 323, 309, 307, 306, 305]) {
    const words = dateLines(130, year, false).join(' ');
    assert.doesNotMatch(words, /consuls|Livy|Paetinus|dictator/i);
  }
});

test('the archon’s year begins with the first new moon after midsummer', () => {
  assert.equal(archonYear(julianDay(-196, 6, 1)), 198); assert.equal(archonYear(julianDay(-196, 8, 10)), 197);
  // Epicurus died in the archonship of Pytharatos, in the second year of the 127th Olympiad (Diogenes Laertius 10.15).
  assert.deepEqual(archonOf(271), { years: '271/0', name: 'Pytharatos', doubt: '' });
  assert.deepEqual(archonOf(240), { years: '240/39', name: 'Polystratos', doubt: 'place' });
  assert.deepEqual(archonOf(200), { years: '200/199', name: 'Nikophon', doubt: '' });
  assert.equal(archonOf(88).doubt, 'none'); assert.equal(archonOf(198).name, null); assert.equal(archonOf(152).doubt, 'person'); assert.equal(archonOf(199).doubt, 'damage');
  assert.equal(archonOf(320), null);
});

test('a date names its consuls and its archon, and nobody where history goes its own way', () => {
  const lines = dateLines(130, 197);
  assert.deepEqual(lines, ['Year 557 of the city, by Varro’s count', 'Consuls at Rome: Gaius Cornelius Cethegus and Quintus Minucius Rufus', 'Archon at Athens in 197/6: Ankylos', '8 July 197 BCE in the Gregorian calendar']);
  assert.deepEqual(dateLines(130, 197, false), [lines[0], lines[3]]);
  assert.ok(dateLines(0, 197).includes('No archon at Athens is known for 198/7'));
  assert.ok(dateLines(150, 88).some(line => /without an archon/.test(line)));
  // Dolabella took Caesar's place only when he was dead.
  assert.ok(!dateLines(13, 44).some(line => /Dolabella/.test(line))); assert.ok(dateLines(14, 44).some(line => /Dolabella/.test(line)));
  assert.ok(dateLines(800, 303).some(line => line.startsWith('No consuls at Rome')), 'the dictator year 301');
});

test('a date written on a page is found again under the pointer', () => {
  for (const start of [329, 328, 303, 218, 197, 154, 91, 47, 46, 44]) for (let day = 0; day < 4320; day += 11) {
    const w = { day: Math.max(0, day - 90), startYearBCE: start };
    for (const text of [dayText(w, day), dayLabel(w, day), fullDate(w, day), dateLabel(day, start)]) {
      const found = dateAt(w, `Due ${text}.`, 6); assert.ok(found, `${start} ${day} ${text}`);
      assert.equal(romanDay(civil(found.day, start)), romanDay(civil(day, start)), text);
    }
  }
  assert.equal(dateAt({ day: 0, startYearBCE: 197 }, 'Nothing is said of a day.', 4), null);
});

test('a Roman date is the same in every language, and the Gregorian one is told in the reader’s', async () => {
  const w = { day: 0, startYearBCE: 197 };
  for (const [code, heading, sentence] of [
    ['fr', 'a.d. VIII Kal. Iun. 557 AUC · 27 février 197 av. J.-C.', 'pridie Non. Oct. (8 juillet)'],
    ['es', 'a.d. VIII Kal. Iun. 557 AUC · 27 de febrero de 197 a. C.', 'pridie Non. Oct. (8 de julio)'],
    ['de', 'a.d. VIII Kal. Iun. 557 a. u. c. · 27. Februar 197 v. Chr.', 'pridie Non. Oct. (8. Juli)']]) {
    const tell = translator(code, (await import(`../src/locales/${code}.js`)).default);
    assert.equal(plain(tell(dateLabel(0, 197))), heading);
    assert.equal(plain(tell(dayLabel(w, 130))), sentence);
  }
});
