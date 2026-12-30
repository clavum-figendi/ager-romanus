// Single sounds of the street and the fields (src/street-calls.js), the music of the stage and of the solemn feasts, and who may hear what.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Soundscape } from '../src/audio.js';
import { CALLS, CALL_CLIPS, callKey, fieldCalls, figureCall, greeting, tileCall } from '../src/street-calls.js';
import { CLIPS, MUSIC, SOUNDS } from '../src/city-sounds.js';
import { SCORE, earshot, streetSources } from '../src/sound-routing.js';
import { STAGE_MUSIC } from '../src/stage-music.js';

const digest = url => createHash('sha256').update(Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')).digest('hex');
const pinned = new Set([...JSON.parse(readFileSync(new URL('../assets/audio-0ad/intake.json', import.meta.url))).files.map(f => f.sha256), ...Object.values(JSON.parse(readFileSync(new URL('../assets/stage-music/intake.json', import.meta.url))).clips).map(c => c.sha256)]);

test('every take of every family is there, byte for byte as pinned, and none is left over', () => {
  const wanted = Object.entries(CALLS).flatMap(([family, { takes }]) => Array.from({ length: takes }, (_, i) => callKey(family, i)));
  assert.deepEqual(wanted.sort(), Object.keys(CALL_CLIPS).sort());
  for (const key of wanted) { assert.ok(pinned.has(digest(CALL_CLIPS[key]())), key); assert.equal(CLIPS[key], CALL_CLIPS[key]); }
  for (const [key, url] of Object.entries(STAGE_MUSIC)) assert.ok(pinned.has(digest(url)), key);
});
test('each occasion has a piece of its own, which is not among those of the places', () => {
  for (const name of ['comedy', 'tragedy', 'mourning', 'vintage']) { assert.ok(SCORE.order.includes(name) && SCORE.scenes[name], name); assert.match(CLIPS[`ar-score-${name}`](), /^data:audio/); assert.ok(!MUSIC.includes(`ar-score-${name}`)); }
  assert.equal(CLIPS['ar-score-vintage'](), SOUNDS['harvest-moon'].url, 'the vintage borrows one');
});
test('a saw is heard in strokes, a second or so apart, and no take follows itself', () => {
  const sound = new Soundscape(), heard = []; let n = 0; sound.random = () => (n = (n * 7 + 3) % 97) / 97; sound.sample = async (key, o) => { heard.push([key, o.delay, o.level]); return true; };
  for (let i = 0; i < 12; i++) sound.strokes('saw', { level: .3 });
  let last = null, runs = 0; for (const [key, delay, level] of heard) { assert.notEqual(key, last?.[0]); if (delay === 0) runs++; else assert.ok(delay - last[1] >= .97 && delay - last[1] <= 1.21); assert.ok(level > 0 && level <= .3 * CALLS.saw.trim); last = [key, delay]; }
  assert.equal(runs, 12); assert.ok(heard.length >= 48 && heard.length <= 96);
  heard.length = 0; sound.strokes('market', { level: .3 }); assert.deepEqual(heard.map(h => h[0]), ['market'], 'an ordinary clip is heard once');
});
test('builders, beasts and the work of the season give the ear something of their own', () => {
  assert.ok(['mallet', 'saw', 'chisel'].includes(tileCall({ id: 4, building: { type: 'temple', progress: 40 } }))); assert.equal(tileCall({ id: 4, building: { type: 'temple', progress: 100 } }), null);
  assert.equal(tileCall({ id: 1, building: { type: 'quarry', progress: 100, condition: 90 } }), 'chisel'); assert.equal(tileCall({ id: 1, building: { type: 'farm', progress: 100, condition: 0 } }), null, 'nothing in a ruin');
  assert.equal(figureCall({ kind: 'cargo', beasts: [{ kind: 'ox' }] }), 'cattle'); assert.equal(figureCall({ kind: 'person' }), null);
  assert.deepEqual(fieldCalls({ labor: 2, grazing: [] }, 'Summer').map(c => c[0]), ['sickle']); assert.deepEqual(fieldCalls({ labor: 0, grazing: [{ species: 'cattle', count: 4 }] }, 'Summer').map(c => c[0]), ['cattle']);
  assert.equal(greeting('latin', 'f'), 'latin-f'); assert.equal(greeting('greek', 'm'), 'greek-m'); assert.equal(greeting('punic', 'm'), null, 'nobody has recorded Punic');
  const site = { id: 7, x: 3, y: 3, building: { type: 'housing', progress: 30 } }, map = { width: 8, height: 8, tiles: [] }; map.tiles[3 * 8 + 3] = site;
  const at = { afoot: true, center: { x: 3.4, z: 4 }, right: { x: 1, z: 0 }, span: 8 }, near = streetSources(map, at, []); assert.equal(near[0].clip, tileCall(site));
  const seen = earshot({ tiles: [site] }, at, () => 'hearth'); assert.deepEqual(seen.district.map(d => d.clip), [tileCall(site)], 'nobody cooks in a house without a roof');
});
