import test from 'node:test';
import assert from 'node:assert/strict';
import {dayLength,skyAt,romanHour,hourNote,phaseOfHourAngle,halfDay,AFTERNOON,DAY_SHARE} from '../src/roman-day.js';
import {solarDirection} from '../src/scene-scale.js';

const ROME = 41.9;
test('a Roman hour follows the season: about 75 minutes at midsummer and 45 at midwinter at Rome', () => {
  // Day 20 and 200 are the equinoxes of the game year, 110 the summer solstice, 290 the winter one.
  assert.ok(Math.abs(dayLength(ROME, 20).hours - 12) < .01);
  assert.ok(Math.abs(dayLength(ROME, 200).hours - 12) < .01);
  const summer = dayLength(ROME, 110), winter = dayLength(ROME, 290);
  assert.ok(summer.hours > 15 && summer.hours < 15.2, 'longest day a little over fifteen hours');
  assert.ok(winter.hours > 8.8 && winter.hours < 9, 'shortest day a little under nine');
  assert.equal(Math.round(summer.hourMinutes), 75);
  assert.equal(Math.round(winter.hourMinutes), 45);
  assert.ok(Math.abs(summer.hourMinutes + summer.nightHourMinutes - 120) < 1e-9, 'a day hour and a night hour together make two of ours');
  assert.ok(dayLength(45.77, 110).hours > dayLength(36.2, 110).hours, 'Aquileia has a longer summer day than Carteia');
});
test('the turning light passes through the classic afternoon exactly', () => {
  for (const day of [0, 77, 110, 200, 290, 359]) {
    const world = { day }, phase = phaseOfHourAngle(41.76, day, AFTERNOON), sky = skyAt(41.76, day, phase), classic = solarDirection(world);
    for (let i = 0; i < 3; i++) assert.ok(Math.abs(sky.direction[i] - classic[i]) < 1e-9, `day ${day} axis ${i}`);
    assert.equal(sky.night, 0); assert.equal(sky.lamps, 0);
  }
});
test('the sun rises in the east, stands south at noon and sets in the west', () => {
  const dawn = skyAt(ROME, 20, .02), noon = skyAt(ROME, 20, DAY_SHARE / 2), dusk = skyAt(ROME, 20, DAY_SHARE - .02);
  assert.ok(dawn.direction[0] > .8 && dusk.direction[0] < -.8, 'east is +X, west is -X');
  assert.ok(Math.abs(noon.direction[0]) < 1e-9 && noon.direction[2] > 0, 'at noon the sun stands due south (+Z)');
  assert.ok(Math.abs(noon.elevation - (90 - ROME)) < .2, 'equinox noon altitude is the co-latitude');
  assert.ok(dawn.dawn && !dusk.dawn && dawn.low > .9 && dusk.low > .9 && noon.low === 0);
  assert.ok(dusk.grade[0] > dusk.grade[2], 'evening light is warm');
});
test('night falls, lamps are lit and the light never points below the ground', () => {
  const night = skyAt(ROME, 110, .9);
  assert.equal(night.night, 1); assert.equal(night.lamps, 1); assert.equal(night.isDay, false);
  assert.ok(night.grade[2] > night.grade[0], 'night is blue');
  assert.ok(night.sunPower < .3);
  for (let p = 0; p < 1; p += .01) {
    const s = skyAt(ROME, 290, p), len = Math.hypot(...s.direction);
    assert.ok(s.direction[1] >= .1 - 1e-9 && Math.abs(len - 1) < 1e-9, `phase ${p.toFixed(2)}`);
    assert.ok(s.grade.every(v => v > .3 && v < 1.2) && s.sunPower > .15 && s.sunPower <= 1);
  }
  assert.equal(skyAt(ROME, 110, .4).lamps, 0, 'no lamps at midday');
});
test('hours are counted the Roman way: twelve of the day, four watches of the night', () => {
  assert.equal(romanHour(ROME, 20, 0).label, 'Hora I');
  assert.equal(romanHour(ROME, 20, DAY_SHARE / 2 - .001).latin, 'hora sexta');
  assert.equal(romanHour(ROME, 20, DAY_SHARE / 2 + .001).latin, 'hora septima');
  assert.equal(romanHour(ROME, 20, DAY_SHARE - .001).label, 'Hora XII');
  assert.deepEqual([.8, .86, .91, .96].map(p => romanHour(ROME, 20, p).label), ['Vigilia I', 'Vigilia II', 'Vigilia III', 'Vigilia IV']);
  assert.equal(new Set(Array.from({ length: 12 }, (_, i) => romanHour(ROME, 20, (i + .5) * DAY_SHARE / 12).index)).size, 12);
  assert.match(hourNote(ROME, 110, .5), /about 75 minutes/);
  assert.match(hourNote(ROME, 290, .9), /four watches/);
  assert.equal(romanHour(ROME, 20, 1.05).label, romanHour(ROME, 20, .05).label, 'the phase wraps');
  assert.ok(halfDay(ROME, 110) > Math.PI / 2 && halfDay(ROME, 290) < Math.PI / 2);
});
