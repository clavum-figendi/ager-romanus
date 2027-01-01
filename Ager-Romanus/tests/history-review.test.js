// Checks for the source review in docs/HISTORICAL-REVIEW.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { civil, romanDay } from '../src/civil-calendar.js';
import { dateAt, dateLines } from '../src/date-lines.js';
import { CHRONICLE, LOCAL_CHRONICLE } from '../src/living.js';
import { chronicleClaim } from '../src/chronicle-evidence.js';
import { landBetween } from '../src/hinterland-geo.js';
import { roadsFrom, romanRoads } from '../src/roman-roads.js';
import { REMARKS, SAYINGS } from '../src/street-talk.js';
import { EMPORIA, portNote } from '../src/realm.js';
import { monthOf } from '../src/view.js';

const findDay = (start, year, month, date) => {
  for (let i = 0; i < 800; i++) {
    const c = civil(i, start);
    if (c.yearBCE === year && c.month === month && c.day === date) return i;
  }
  assert.fail(`Missing date ${year}/${month}/${date} from ${start}`);
};
test('month decrees reach the long forms, inclusive counts and old written dates', () => {
  assert.equal(romanDay(civil(121, 45)), 'Kalendae Quinctiles');
  assert.equal(romanDay(civil(120, 44)), 'pridie Kal. Iul.');
  assert.equal(romanDay(civil(121, 44)), 'Kalendae Iuliae');
  for (const [year, name] of [[9, 'Sextiles'], [8, 'Augustae']]) {
    const d = findDay(year, year, 5, 1);
    assert.equal(romanDay(civil(d, year)), 'Kalendae ' + name);
  }
  for (const name of ['Kalendae Quinctiles', 'Kalendae Iuliae', 'Kal. Iul.', 'Kal. Quinct.']) {
    assert.equal(dateAt({ day: 122, startYearBCE: 44 }, name, 1)?.day, 121, name);
  }
});

test('the short month takes its new name with the decree, as an English month like the ten others', () => {
  const w = start => ({ startYearBCE: start, options: { constitutionRevision: 1 } });
  assert.equal(monthOf(w(45), 121), 'Quin'); assert.equal(monthOf(w(44), 121), 'Jul');
  assert.equal(monthOf(w(9), findDay(9, 9, 5, 1)), 'Sext'); assert.equal(monthOf(w(8), findDay(8, 8, 5, 1)), 'Aug');
});

test('the suffect of 176 still dates the first fortnight of March 175', () => {
  const suffect = (year, month, day) => dateLines(findDay(176, year, month, day), 176).some(line => line.startsWith('Suffect:'));
  assert.ok(!suffect(176, 5, 2) && suffect(176, 5, 3));
  assert.ok(suffect(175, 0, 1) && suffect(175, 0, 14) && !suffect(175, 0, 15));
});

test('a reconstructed foundation is distinguished from an attested naval operation', () => {
  const events = [...CHRONICLE, ...LOCAL_CHRONICLE];
  const claim = id => chronicleClaim(events.find(e => e.id === id));
  for (const id of ['palma-founded', 'sinope-colony', 'equestris-founded', 'popilian-road', 'turris-founded']) {
    assert.equal(claim(id).classification, 'scholarly-reconstruction', id);
  }
  assert.match(claim('paestum-ships').statement, /escort supplies.*Roman garrison/);
  assert.equal(claim('paestum-ships').citations[0].passage, '26.39.1–5');
  assert.match(claim('puteoli-founded').statement, /men each to Puteoli, Volturnum and Liternum\./);
  assert.match(claim('carteia-founded').statement, /who wish to stay/);
  assert.equal(claim('istrian-war').geography, 'Istria');
});

test('Flaminia and Aemilia meet at Ariminum only after the second road opens', () => {
  const junction = year => roadsFrom({ lon: 12.568, lat: 44.06 }, year).map(w => w.road.id).sort();
  assert.deepEqual(junction(221), []);
  assert.deepEqual(junction(188), ['flaminia']);
  assert.deepEqual(junction(187), ['aemilia', 'flaminia']);
});

test('atlas road segments stay on the land mask between stations', () => {
  const land = landBetween(35, 48);
  for (const { id, lines } of romanRoads(30)) for (const line of lines) for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i];
    const intervals = Math.max(1, Math.ceil(Math.hypot((ax - bx) * 80, (ay - by) * 110) * 3));
    for (let j = 0; j <= intervals; j++) {
      const x = ax + (bx - ax) * j / intervals, y = ay + (by - ay) * j / intervals;
      if (!land(x, y)) assert.fail(`${id} drawn in water at ${x}, ${y}`);
    }
  }
});

test('port status waits for the alliance and drops away during occupation', () => {
  const extra = (name, year) => { const e = EMPORIA.find(p => p.name === name); return portNote(e, year).slice(e.note.length); };
  assert.equal(extra('Syracuse', 303), '');
  assert.match(extra('Syracuse', 234), /Hiero/);
  assert.equal(extra('Syracuse', 214), '');
  assert.match(extra('Tarentum', 218), /ally/);
  assert.equal(extra('Tarentum', 211), '');
  assert.equal(extra('Carthage', 122), '');
  assert.equal(extra('Alexandria', 30), '');
  // Demetrius held Tyre until about 287, Antiochus III from 219 until after Raphia, and Massalia stood a siege in 49.
  for (const year of [295, 287, 219, 218, 217]) assert.equal(extra('Tyre', year), '', `Tyre in ${year}`);
  for (const year of [286, 220, 216, 201]) assert.match(extra('Tyre', year), /Ptolemies/, `Tyre in ${year}`);
  assert.equal(extra('Massalia', 49), ''); assert.match(extra('Massalia', 50), /ally/); assert.match(extra('Massalia', 48), /Caesar/);
});

test('local jokes stay local, historical anecdotes respect the campaign mode and Terence waits for his play', () => {
  const active = line => REMARKS.find(([, , text]) => text.startsWith(line))[0];
  const child = active('My son has three slings');
  assert.ok(child({ place: 'palma' }) && !child({ place: 'cosa' }));
  assert.ok(!active('I was at Cannae')({ year: 210, counterfactual: true }));
  const play = SAYINGS.find(([, , source]) => source === 'Terentius, Adelphoe 537')[3];
  assert.ok(!play({ year: 161 }) && play({ year: 160 }));
});
