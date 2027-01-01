// The feasts of the year: which town keeps which, on what day, and what is seen, worn and heard on them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { startCampaign as free } from './helpers/free-town.mjs';
import { stateHash } from '../src/sim.js';
import { FERIAE, feria } from '../src/house.js';
import { FEAST_NAMES, FERIA_RITES, VOTED, feastNow, feastOn } from '../src/feasts.js';
import { FEAST_SCENES } from '../src/scene-feasts.js';
import { FESTIVE_KINDS, dyed, festive } from '../src/stage/festive.js';
import { CITY_MEDIA } from '../src/city-media.js';

const year = w => { const found = new Map(); for (let d = 0; d < 366; d++) { const f = feastOn(w, d); if (f && !found.has(f.name)) found.set(f.name, f); } return found; };

test('a colony keeps the Roman year and a Greek city its own, and nobody has to be a magistrate for it', () => {
  const latin = year(startCampaign('cosa-218')), greek = year(startCampaign('sicily-agyrium')), ungoverned = year(free('cosa-218'));
  assert.equal(latin.size, 22); assert.deepEqual([...greek.keys()].sort(), ['the games of Heracles', 'the homecoming of Kore', 'the sowing feast of Demeter']);
  assert.deepEqual([...ungoverned.keys()].sort(), [...latin.keys()].sort()); assert.deepEqual([...new Set([...latin.keys(), ...greek.keys()])].sort(), [...FEAST_NAMES].sort());
  for (const f of FERIAE) assert.ok(VOTED.has(f[2]) && latin.has(f[2]), f[2]);
});
test('the feasts of the rules fall on the same days as before', () => {
  const w = startCampaign('cosa-218'); for (let d = 0; d < 366; d++) { const f = feria(w, d); if (f) assert.equal(feastOn(w, d).name, f[2]); }
});
test('every feast says what is done and who says so, and has a scene and a picture of its own', () => {
  const pictures = new Set(), scenes = new Set();
  for (const w of [startCampaign('cosa-218'), startCampaign('sicily-agyrium')]) for (const f of year(w).values()) {
    assert.match(f.text, /\([A-Z][^)]*\d[^)]*\)\.$/, f.name); assert.equal(f.text, FERIA_RITES[f.name]);
    assert.ok(['festival', 'vintage', 'mourning'].includes(f.sound), f.name); assert.ok(Object.keys(f.wear).every(k => ['wreath', 'ivy', 'cap', 'white', 'gay', 'dark'].includes(k)), f.name);
    assert.match(CITY_MEDIA['scene-' + f.art] ?? '', /^data:image\/webp/, f.art); pictures.add(CITY_MEDIA['scene-' + f.art]);
    // The ghosts are sent away at midnight, behind a shut door: there is nothing to see in the street.
    if (f.scene) { assert.ok(FEAST_SCENES[f.scene], f.scene); scenes.add(f.scene); } else assert.equal(f.name, 'the Lemuria');
  }
  assert.equal(pictures.size, FEAST_NAMES.length); assert.equal(scenes.size, Object.keys(FEAST_SCENES).length);
});
test('a feast lasts as many days as it did, the newest is the one that is kept, and looking changes nothing', () => {
  const w = startCampaign('cosa-218'), hash = stateHash(w), first = [...year(w).values()].find(f => f.name === 'the Parentalia');
  for (const [after, name] of [[0, 'the Parentalia'], [8, 'the Parentalia'], [9, undefined]]) { w.day = first.day + after; assert.equal(feastNow(w)?.name, name, `${after} days`); }
  w.day = 0; assert.equal(stateHash(w), hash); assert.equal(feastNow({ map: {}, day: 1 }), null, 'a world without a calendar has no feasts');
});
test('a cancelled sacrifice gives the street neither festive dress nor sound, even after a same-day report', () => {
  const w = startCampaign('cosa-218'), f = year(w).get('the Consualia');
  w.day = f.day;
  w.settlement.realm.sacra = 'lavish';
  assert.equal(feastNow(w)?.name, f.name);
  w.events.unshift({day: w.day, title: f.title + ' unkept'});
  assert.equal(feastNow(w), null);
  assert.equal(feastOn(w, w.day).name, f.name);
  w.events.shift();
  w.settlement.realm.sacra = 'lean';
  assert.equal(feastNow(w), null);
  const town = free('cosa-218');
  town.day = year(town).get('the Consualia').day;
  assert.equal(feastNow(town)?.name, f.name);
});
test('what is worn is tied to the head or the neck, and a dye leaves the rest of the dress alone', () => {
  for (const kind of FESTIVE_KINDS) { const g = festive(kind), bones = new Set(g.attributes.bone?.array ?? g.attributes.skin?.array ?? []); assert.ok(g.attributes.position.count > 20, kind); assert.ok(!bones.size || [...bones].every(b => Number.isFinite(b)), kind); g.dispose(); }
  const wear = ['#111111', '#222222', '#333333', '#444444'], white = dyed(wear, 'white', 7); assert.notEqual(white[0], wear[0]); assert.deepEqual(white.slice(2), wear.slice(2)); assert.equal(dyed(wear, null, 7), wear);
});
