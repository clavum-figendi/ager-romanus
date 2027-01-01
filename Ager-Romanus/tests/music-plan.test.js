import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { MUSIC, SOUNDS } from '../src/city-sounds.js';
import { RecordedScore } from '../src/recorded-score.js';
import { CONCERT_ONLY, levelOf, playlist, SCENES, streetMusic, THEMED } from '../src/music-plan.js';
import { AUDIO_PACK } from '../src/audio-pack-data.js';
import { openingList } from '../tools/start-campaign.mjs';

const node = () => ({ gain: { value: 0, setTargetAtTime(v) { this.value = v; }, cancelScheduledValues() {}, setValueAtTime(v) { this.value = v; } }, connect() {}, disconnect() {} });
/** A player whose recordings begin at once and end when told. */
function player(options) {
  const media = []; class Audio { constructor() { this.paused = true; this.currentTime = 0; media.push(this); } pause() { this.paused = true; } load() { this.currentTime = 0; } async play() { this.paused = false; } }
  const ctx = { currentTime: 0, createGain: node, createMediaElementSource: node };
  return { media, ctx, score: new RecordedScore(ctx, node(), { Audio, ...options }) };
}
const settle = () => new Promise(done => setImmediate(done));

test('every town of the title page has pieces of its own, and every place there has at least three to choose from', () => {
  const towns = new Set(openingList().map(o => o.place ?? 'italia'));
  for (const town of towns) assert.ok(THEMED.includes(town), town);
  const openers = new Set(THEMED.map(town => playlist('title', town).join())); assert.equal(openers.size, THEMED.length, 'no two towns open on the same four');
  for (const town of THEMED) for (const scene of SCENES) {
    const list = playlist(scene, town); assert.ok(list.length >= 3 || scene === 'sea', `${town} ${scene}: ${list}`); assert.equal(new Set(list).size, list.length);
    for (const key of list) assert.ok(MUSIC.includes(key), key);
  }
  assert.deepEqual(MUSIC.filter(key => !THEMED.some(town => SCENES.some(scene => playlist(scene, town).includes(key)))).sort(), [...CONCERT_ONLY].sort());
  for (const key of CONCERT_ONLY) assert.ok(SOUNDS[key].url, key);
  assert.deepEqual(playlist('title', 'nowhere'), playlist('title', 'italia'));
});
test('the pieces of a people are heard in its own country', () => {
  const all = town => new Set(SCENES.flatMap(scene => playlist(scene, town)));
  assert.ok(all('lugdunum').has('celtica') && !all('ostia').has('celtica') && !all('lugdunum').has('helen'));
  assert.ok(all('corinth').has('lyre-at-dusk') && !all('cosa').has('lyre-at-dusk'));
  assert.ok(!all('carthage').has('celtica'));
  assert.equal(playlist('title', 'carteia')[0], 'pillars', 'Carteia lies at the Pillars of Hercules');
});
test('the pieces sound equally loud', async () => {
  const intake = JSON.parse(await readFile(new URL('../assets/audio-0ad/intake.json', import.meta.url), 'utf8')), lufs = new Map(intake.files.map(f => [f.path, f.lufs]));
  for (const [key, piece] of Object.entries(AUDIO_PACK)) if (piece.bus === 'music') assert.ok(Math.abs(lufs.get(piece.path) + 20 * Math.log10(levelOf(key) / .5) + 16) < .45, key);
  for (const key of MUSIC) assert.ok(levelOf(key) > .2 && levelOf(key) <= .95, key);
});
test('the first piece is never the one the last visit began with, and nothing is repeated while something else waits', async () => {
  const kept = []; let heard = [];
  for (let visit = 0; visit < 8; visit++) { const { score } = player({ heard, onHeard: list => { heard = list; } }); score.enter('title', 'cosa'); await score.setActive(true); kept.push(score.key); score.dispose(); }
  assert.equal(new Set(kept.slice(0, 4)).size, 4); assert.deepEqual(kept.slice(0, 4), kept.slice(4));
  const { score, media } = player(); score.enter('house', 'cosa'); await score.setActive(true); const seen = [score.key], list = playlist('house', 'cosa');
  while (seen.length < list.length) { score.deck.media.onended(); await score.pending; seen.push(score.key); }
  assert.deepEqual([...seen].sort(), [...list].sort()); assert.equal(media.length, 2, 'two streams, one for each side of a crossfade'); score.dispose();
});
test('each change of place changes the piece, a doorway crossed twice does not, and a place come back to takes its piece up again', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { score, ctx } = player({ random: () => 0 }), go = async (scene, town = 'cosa') => { score.enter(scene, town); t.mock.timers.tick(3000); await score.pending; await settle(); return score.key; };
  score.enter('title', 'cosa'); await score.setActive(true);
  const title = score.key, heard = [title];
  for (const scene of ['town', 'street', 'house', 'street', 'forum', 'country', 'world']) { const key = await go(scene); assert.notEqual(key, heard.at(-1), scene); heard.push(key); }
  const map = heard[1]; score.media.currentTime = 40; ctx.currentTime = 100;
  assert.equal(await go('town'), map); score.media.currentTime = 73; assert.notEqual(await go('country'), map); assert.equal(await go('town'), map); assert.equal(score.media.currentTime, 73);
  score.enter('street', 'cosa'); t.mock.timers.tick(200); score.enter('town', 'cosa'); t.mock.timers.tick(3000); await settle(); assert.equal(score.key, map, 'only passing through');
  ctx.currentTime = 5000; assert.notEqual(await go('country'), map); ctx.currentTime = 9000; const later = await go('town'); assert.equal(score.media.currentTime, 0, `after a long while it begins anew: ${later}`);
  score.dispose();
});
test('the title page keeps a piece two towns share, and otherwise changes with the town', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { score } = player({ random: () => 0, heard: ['etruscan-hills', 'salt-road', 'juno'] }); score.enter('title', 'cosa'); await score.setActive(true); assert.equal(score.key, 'mediterranean');
  const go = async town => { score.enter('title', town); t.mock.timers.tick(1000); await score.pending; await settle(); return score.key; };
  assert.equal(await go('narbo'), 'mediterranean'); assert.ok(playlist('title', 'corinth').includes(await go('corinth'))); score.dispose();
});
test('a piece chosen in the settings is played to its end wherever one goes; then the music follows the place again', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { score } = player(); score.enter('town', 'ostia'); await score.setActive(true); score.choose('helen'); await score.pending; assert.equal(score.key, 'helen');
  score.enter('country', 'ostia'); t.mock.timers.tick(3000); await settle(); assert.equal(score.key, 'helen');
  score.deck.media.onended(); await score.pending; assert.ok(playlist('country', 'ostia').includes(score.key)); assert.equal(score.asked, false);
  score.choose('helen'); await score.pending; score.choose(''); await score.pending; assert.ok(playlist('country', 'ostia').includes(score.key)); score.dispose();
});
test('in the street the nearest forum or temple gives the place its name', () => {
  const tiles = Array.from({ length: 100 }, () => ({ building: null })), map = { width: 10, height: 10, tiles }; tiles[33].building = { type: 'forum', progress: 100 }; tiles[37].building = { type: 'temple', progress: 100 }; tiles[88].building = { type: 'temple', progress: 40 };
  assert.equal(streetMusic(map, 3.5, 4.4), 'forum'); assert.equal(streetMusic(map, 7.2, 3.6), 'temple'); assert.equal(streetMusic(map, .5, 9.5), 'street'); assert.equal(streetMusic(map, 8.5, 8.4), 'street', 'a temple half built is a building yard');
});
test('without the file of later music beside the page, the pieces inside it are played', async () => {
  const piece = SOUNDS.mediterranean, own = Object.getOwnPropertyDescriptor(piece, 'url'), lost = ['mediterranean']; Object.defineProperty(piece, 'url', { get: () => Promise.reject(new Error('no such file')), configurable: true });
  try { const { score } = player({ heard: ['etruscan-hills', 'salt-road', 'juno'] }); score.enter('title', 'cosa'); assert.equal(await score.setActive(true), true); assert.ok(!lost.includes(score.key)); assert.equal(score.status, 'playing'); assert.ok(score.absent.has('mediterranean')); score.dispose(); }
  finally { Object.defineProperty(piece, 'url', own); }
});
