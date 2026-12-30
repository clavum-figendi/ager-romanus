import test from 'node:test';
import assert from 'node:assert/strict';
const module = await import('../src/view.js').catch(() => ({}));
/** A heading with ordinary spaces: `Kalendae Martiae 513 AUC`, without the Gregorian date. */
const roman = (day, start) => module.dateLabel(day, start).replaceAll('\u00a0', ' ').split(' · ')[0];
test('dates are the Roman civil calendar: republican months, a month put in by the pontiffs, and the year of the city', () => {
 assert.equal(typeof module.dateLabel, 'function');
 assert.equal(roman(0), 'Kalendae Martiae 513 AUC');
 assert.equal(roman(30), 'pridie Kal. Apr. 513 AUC');
 assert.equal(roman(31), 'Kalendae Apriles 513 AUC');
 assert.equal(roman(355), 'Kalendae Martiae 514 AUC', 'a common year has 355 days');
 assert.equal(roman(0,218),'Kalendae Martiae 535 AUC');
 assert.equal(roman(14,218),'Idus Martiae 536 AUC','the year of the city turns with the consuls');
 assert.equal(roman(298,218),'Kalendae Ianuariae 536 AUC');
 assert.equal(roman(354,218),'pridie Kal. Mart. 536 AUC');
 // 216 is the first year of that campaign in which the pontiffs put in a month: February stops at the Terminalia.
 assert.equal(roman(710 + 349,218),'pridie Kal. Interc. 538 AUC');
 assert.equal(roman(710 + 350,218),'Kalendae Intercalares 538 AUC');
 assert.equal(roman(710 + 377,218),'Kalendae Martiae 538 AUC');
 // The eclipse of 14 March 190 fell on 11 Quinctilis by the calendar (Livy 37.4): a campaign opening in spring 190 opens in late June by the calendar.
 assert.equal(roman(0,190),'pridie Kal. Quinct. 564 AUC');
 assert.equal(roman(0,45),'Kalendae Martiae 709 AUC', 'Caesar’s calendar keeps step with the sun');
});
test('beside it stands the Gregorian date, which has no year zero', () => {
 const gregorian = (day, start) => module.dateLabel(day, start).split(' · ')[1];
 assert.equal(gregorian(0), '25 February 240 BCE');
 assert.equal(gregorian(0,190), '26 February 190 BCE');
 assert.equal(gregorian(0,45), '28 February 45 BCE');
 assert.match(gregorian(360*45,45), / 1 CE$/);
 const w = {day:0,startYearBCE:218};
 assert.equal(module.dayLabel(w,14).replaceAll('\u00a0',' '), 'Id. Mart. (11 March)');
 assert.equal(module.fullDate(w,14).replaceAll('\u00a0',' '), 'Id. Mart. 536 AUC (11 March 218 BCE)');
});
