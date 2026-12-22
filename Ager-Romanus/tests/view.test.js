import test from 'node:test';
import assert from 'node:assert/strict';
const module = await import('../src/view.js').catch(() => ({}));
test('dates are the Roman civil calendar: republican months, a month put in by the pontiffs, and no year zero', () => {
 assert.equal(typeof module.dateLabel, 'function');
 assert.equal(module.dateLabel(0), '1 March · 240 BCE');
 assert.equal(module.dateLabel(30), '31 March · 240 BCE');
 assert.equal(module.dateLabel(31), '1 April · 240 BCE');
 assert.equal(module.dateLabel(355), '1 March · 239 BCE', 'a common year has 355 days');
 assert.equal(module.dateLabel(0,218),'1 March · 218 BCE');
 assert.equal(module.dateLabel(298,218),'1 January · 217 BCE', 'January and February fall in the next year of the modern count');
 assert.equal(module.dateLabel(354,218),'28 February · 217 BCE');
 // 216 is the first year of that campaign in which the pontiffs put in a month: February stops at the Terminalia.
 assert.equal(module.dateLabel(710 + 349,218),'23 February · 215 BCE');
 assert.equal(module.dateLabel(710 + 350,218),'1 Intercalaris · 215 BCE');
 assert.equal(module.dateLabel(710 + 377,218),'1 March · 215 BCE');
 // The eclipse of 14 March 190 fell on 11 Quinctilis by the calendar (Livy 37.4): a campaign opening in spring 190 opens in late June by the calendar.
 assert.equal(module.dateLabel(0,190),'29 June · 190 BCE');
 assert.equal(module.dateLabel(0,45),'1 March · 45 BCE', 'Caesar’s calendar keeps step with the sun');
 assert.match(module.dateLabel(360*45,45), /1 CE/);
});
