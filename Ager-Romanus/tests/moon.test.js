import test from 'node:test';
import assert from 'node:assert/strict';
import {julianDay,campaignJulianDay,moonAt,moonOf,moonName,moonSky,moonPath,moonIcon,SYNODIC_MONTH} from '../src/moon.js';
import {skyAt,DAY_SHARE} from '../src/roman-day.js';

const near = (value, target, within) => Math.abs(((value - target + 540) % 360) - 180) <= within;

test('Julian days of the proleptic Julian calendar', () => {
  // Meeus, Astronomical Algorithms, chapter 7: 27 January 333 at noon is JD 1842713.0; 1 January -4712 at noon is JD 0.
  assert.equal(julianDay(333, 1, 27.5), 1842713);
  assert.equal(julianDay(-4712, 1, 1.5), 0);
  assert.equal(julianDay(-584, 5, 28.63), 1507900.13);
});
test('the phase agrees with eclipses the annals record', () => {
  // The moon was eclipsed on the night before Pydna, 21 June 168 BCE (Livy 44.37): full.
  assert.ok(near(moonAt(julianDay(-167, 6, 21) + 19 / 24).elongation, 180, 1.5));
  // The sun was eclipsed on 14 March 190 BCE, which the Roman calendar called 11 Quinctilis (Livy 37.4.4): new.
  assert.ok(near(moonAt(julianDay(-189, 3, 14) + 6.5 / 24).elongation, 0, 1.5));
  // And again on 17 July 188 BCE (Livy 38.36.4).
  assert.ok(near(moonAt(julianDay(-187, 7, 17) + 6 / 24).elongation, 0, 1.5));
});
test('the phase agrees with modern almanacs', () => {
  assert.ok(near(moonAt(2451550.26).elongation, 0, .5), 'new moon of 6 January 2000, 18:14 UT');
  assert.ok(near(moonAt(2451564.697).elongation, 180, .5), 'full moon of 21 January 2000, 04:40 UT');
  const full = moonAt(2451564.697);
  assert.ok(full.illumination > .999 && Math.abs(full.age - SYNODIC_MONTH / 2) < .1);
});
test('a campaign day is laid on the solar year and the month runs its course', () => {
  const start = campaignJulianDay({ day: 0, startYearBCE: 240 });
  assert.equal(start, julianDay(-239, 3, 1) + .75);
  assert.ok(Math.abs(campaignJulianDay({ day: 360, startYearBCE: 240 }) - campaignJulianDay({ day: 0, startYearBCE: 239 })) < 1e-6, 'a game year later is 1 March of the next year');
  assert.ok(Math.abs(campaignJulianDay({ day: 360, startYearBCE: 240 }) - start - 365.25) < 1.01);
  // Twenty-nine or thirty campaign days bring the same phase round again.
  let news = 0, last = moonOf({ day: 0, startYearBCE: 240 }).elongation;
  for (let day = 1; day <= 360; day++) { const e = moonOf({ day, startYearBCE: 240 }).elongation; if (e < last) news++; last = e; }
  assert.ok(news === 12 || news === 13, `${news} new moons in a year`);
});
test('the farmer has a name and a rule for every moon', () => {
  const keys = new Set();
  for (let e = 0; e < 360; e += 3) { const m = moonName(e); assert.match(m.latin, /^Luna /); keys.add(m.key); }
  assert.equal(keys.size, 8);
  assert.equal(moonName(0).key, 'silens'); assert.equal(moonName(180).key, 'plena'); assert.equal(moonName(90).key, 'dimidiata');
  for (let day = 0; day < 60; day++) { const m = moonOf({ day, startYearBCE: 200 }); assert.ok(m.lore.length > 20 && m.note.includes(m.latin)); }
});
test('a young moon follows the sun down, the full moon rises as it sets, an old moon rises before dawn', () => {
  const lat = 41.9, day = 20, sunset = Math.PI / 2;
  const young = moonSky(lat, day, { elongation: 40, latitude: 0 }, sunset), full = moonSky(lat, day, { elongation: 180, latitude: 0 }, sunset), old = moonSky(lat, day, { elongation: 320, latitude: 0 }, -sunset);
  assert.ok(young.elevation > 10 && young.direction[0] < 0, 'the evening crescent stands in the west');
  assert.ok(Math.abs(full.elevation) < 3 && full.direction[0] > .9, 'the full moon is on the eastern horizon at sunset');
  assert.ok(old.elevation > 10 && old.direction[0] > 0, 'the old moon stands in the east at sunrise');
  for (const v of [young, full, old]) assert.ok(Math.abs(Math.hypot(...v.direction) - 1) < 1e-9);
});
test('the night is lit by the moon of the date, and the old full-moon night is kept without one', () => {
  const lat = 41.9, day = 110, midnight = DAY_SHARE + (1 - DAY_SHARE) / 2;
  const classic = skyAt(lat, day, midnight), full = skyAt(lat, day, midnight, { elongation: 180, illumination: 1, latitude: 0 }), dark = skyAt(lat, day, midnight, { elongation: 2, illumination: 0, latitude: 0 });
  assert.equal(classic.moonlight, 1); assert.equal(classic.moon, null);
  assert.ok(full.moonlight > .9 && Math.abs(full.sunPower - classic.sunPower) < .03, 'a full moon at midnight lights the town as before');
  assert.ok(dark.moonlight === 0 && dark.sunPower < full.sunPower * .2, 'the dark of the moon leaves starlight only');
  assert.ok(dark.grade.every((v, i) => v < full.grade[i]) && dark.grade[2] > .6, 'deeper, but not black');
  assert.ok(dark.direction[1] > .9, 'starlight falls from overhead');
  for (let p = 0; p < 1; p += .02) for (const e of [0, 90, 180, 270]) {
    const s = skyAt(lat, 290, p, { elongation: e, illumination: (1 - Math.cos(e * Math.PI / 180)) / 2, latitude: 4 });
    assert.ok(s.direction[1] >= .1 - 1e-9 && Math.abs(Math.hypot(...s.direction) - 1) < 1e-6);
    if (s.isDay && s.night === 0) assert.deepEqual(s.direction, skyAt(lat, 290, p).direction, 'the day is untouched by the moon');
  }
});
test('the moon is drawn lit on the right while it waxes', () => {
  assert.equal(moonPath(0), ''); assert.equal(moonPath(358), '');
  assert.match(moonPath(90, 24), /^M12 1A11 11 0 0 1 12 23A0\.00 11/);
  assert.match(moonPath(270, 24), /^M12 1A11 11 0 0 0 12 23/);
  assert.match(moonIcon(180), /<svg class="moon-icon"/);
  assert.ok(!moonIcon(0).includes('<path'));
});
