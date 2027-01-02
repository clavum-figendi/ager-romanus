// The situational recordings: that each can be reached in the game, and that they are kept apart, in order and rare.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Soundscape } from '../src/audio.js';
import { RecordedScore } from '../src/recorded-score.js';
import { CLIPS, SOUNDS, districtClip } from '../src/city-sounds.js';
import { SITUATION_RECORDINGS } from '../src/situation-recordings.js';
import { CloseLook, DETAIL, SCORE, SELECT, TOWN, detailKey, earshot, selectKey, townKey } from '../src/sound-routing.js';
import { atSea, situationsOf } from '../src/situations.js';
import { getBuildings } from '../src/content.js';
import { bundledContent } from '../src/bundled-content.js';
import { createWorld, advance, stateHash } from '../src/sim.js';
import { startCampaign } from '../tools/start-campaign.mjs';
import { ATLAS_IDS, placeOfAtlas } from '../src/frontier-maps.js';

const settle = () => new Promise(resolve => setTimeout(resolve, 5));
/** A stand-in for Web Audio with a clock set by hand and gains that remember what they were told. */
function stage({ random = () => .5, manual = false } = {}) {
  const started = [], waiting = [];
  const param = () => ({ value: 1, calls: [], setTargetAtTime(v) { this.value = v; this.calls.push(['target', v]); }, setValueAtTime(v, t) { this.value = v; this.calls.push(['set', v, t]); }, linearRampToValueAtTime(v, t) { this.value = v; this.calls.push(['ramp', v, t]); }, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} });
  const node = () => ({ gain: param(), pan: { value: 0 }, frequency: {}, Q: {}, to: null, connect(n) { this.to = n; return n; }, disconnect() {} });
  const ctx = { currentTime: 0, state: 'running', sampleRate: 8000, createGain: node, createStereoPanner: node, createBiquadFilter: node,
    createBufferSource() { const s = { ...node(), buffer: null, loop: false, stopped: null, start(at = ctx.currentTime, offset = 0) { s.at = at || ctx.currentTime; s.offset = offset; started.push(s); }, stop(at = ctx.currentTime) { s.stopped = at; } }; return s; } };
  const sound = new Soundscape(); sound.ctx = ctx; sound.enabled = true; sound.random = random; sound.view = 'city';
  for (const bus of ['master', 'music', 'effects', 'ambience']) sound[bus] = node();
  const load = sound.clip.bind(sound), asked = [];
  sound.clip = key => { asked.push(key); if (sound.clips.has(key)) return load(key); const buffer = { key, duration: key.startsWith('ar-') ? 48 : 2 }; const p = manual ? new Promise(done => waiting.push(() => done(buffer))) : Promise.resolve(buffer); sound.clips.set(key, p); return load(key); };
  const score = sound.score = { held: false, playing: true, hold() { this.held = true; this.playing = false; }, release() { this.held = false; this.playing = true; }, setPlace() {}, setActive() {}, select() {}, choose(k) { this.key = k; } };
  const run = async (seconds, each = () => {}) => { for (const end = ctx.currentTime + seconds; ctx.currentTime < end - 1e-9;) { ctx.currentTime += .16; each(); sound.tick(); for (const s of started) if (!s.over && !s.loop && (s.stopped !== null && s.stopped <= ctx.currentTime || s.at + s.buffer.duration <= ctx.currentTime)) { s.over = true; s.onended?.(); } await settle0(); } };
  return { sound, ctx, started, waiting, asked, score, run, of: kind => started.filter(s => s.buffer.key.startsWith('ar-' + kind)) };
}
const settle0 = () => new Promise(resolve => setImmediate(resolve));
const running = { paused: false, weather: 'fair', inTown: true, hour: null };

// ── The recordings and the ways to them ──
test('67 recordings are embedded byte for byte, in one format, and none joins the regional music', () => {
  const { clips } = JSON.parse(readFileSync(new URL('../assets/situations/intake.json', import.meta.url), 'utf8'));
  assert.equal(Object.keys(clips).length, 67); assert.deepEqual(Object.keys(SITUATION_RECORDINGS).sort(), Object.keys(clips).sort());
  for (const [key, { file, sha256 }] of Object.entries(clips)) {
    const data = CLIPS[key](); assert.ok(data.startsWith('data:audio/ogg;base64,T2dnUw'), key);
    const bytes = Buffer.from(data.slice(22), 'base64'); assert.equal(createHash('sha256').update(bytes).digest('hex'), sha256, key); assert.ok(file.endsWith('.ogg'));
    assert.ok(!Object.hasOwn(SOUNDS, key), 'situational music never comes up in the rotation');
  }
});

test('every one of the 67 is reached by a town, a situation, a building near by or a building chosen', () => {
  const reached = new Set();
  const places = new Set(ATLAS_IDS.map(placeOfAtlas).filter(Boolean));
  assert.equal(places.size, 26); for (const place of places) { assert.equal(townKey(place), 'ar-town-' + place); reached.add(townKey(place)); }
  reached.add(townKey('a colony of no recorded name'));
  for (const name of SCORE.order) { const { sound } = stage(); const leave = sound.enterScene(name); assert.equal(sound.situations.active(name).waits, false); leave(); assert.equal(sound.situations.active(name), null); reached.add('ar-score-' + name); }
  const buildings = getBuildings(startCampaign('colony'));
  for (const [type, def] of Object.entries(buildings)) { const clip = districtClip(type, def.visual); if (detailKey(clip)) reached.add(detailKey(clip)); reached.add(selectKey(clip)); }
  assert.deepEqual(Object.keys(SITUATION_RECORDINGS).filter(k => !reached.has(k)), []);
  for (const key of reached) assert.ok(Object.hasOwn(CLIPS, key), key);
});

test('each situation of the town itself is read from the record, and reading it changes nothing', () => {
  const w = createWorld(240, { content: bundledContent() }), hash = stateHash(w);
  const base = { day: 100, stats: { harvestHistory: [] }, settlement: { world: { epidemic: null }, realm: { voyages: [] } }, decisions: [], festivalUntil: 0 };
  const names = (more, ui) => Object.keys(situationsOf({ ...base, ...more }, { rate: .2, ...ui }));
  assert.deepEqual(names(), []);
  assert.deepEqual(names({ fires: [{ tile: 1 }] }), ['fire']); assert.deepEqual(names({ festivalUntil: 103 }), ['festival']);
  assert.deepEqual(names({ settlement: { world: { epidemic: { until: 160 } } } }), ['plague']);
  assert.deepEqual(names({ stats: { harvestHistory: [{ day: 95 }] } }), ['harvest']); assert.deepEqual(names({ stats: { harvestHistory: [{ day: 80 }] } }), [], 'an old crop is no news');
  assert.deepEqual(names({ stats: { harvestHistory: [{ day: 80 }] } }, { panel: 'fields' }), ['harvest'], 'but it is what the survey is about');
  assert.deepEqual(names({}, { matter: 'dry-week' }), ['harvest']); assert.deepEqual(names({}, { matter: 'hearing' }), ['senate']);
  assert.deepEqual(names({}, { panel: 'comitia' }), ['election']); assert.deepEqual(names({}, { canvassing: true }), ['canvass']);
  assert.deepEqual(names({}, { panel: 'quarter' }), ['night']); assert.deepEqual(names({}, { night: 40 }), ['night']); assert.deepEqual(names({}, { night: 40, panel: 'economy' }), []);
  assert.deepEqual(names({}, { combat: 4 }), ['raid']);
  const ship = { settlement: { world: null, realm: { voyages: [{ mode: 'sea', returns: 130 }] } } };
  assert.deepEqual(names(ship), []); assert.deepEqual(names(ship, { view: 'world' }), ['voyage'], 'a ship followed on the map');
  const visit = v => ({ peers: { visit: { to: 6, left: 98, arrive: 110, home: null, ...v } } });
  assert.equal(atSea({ ...base, ...visit() }), 10); assert.equal(atSea({ ...base, ...visit({ arrive: 100 }) }), null, 'ashore'); assert.equal(atSea({ ...base, ...visit({ arrive: 90, home: 104 }) }), 4);
  const minerva = { ...w, day: 18 }, heard = more => Object.keys(situationsOf({ ...minerva, ...more }, { rate: .2 }));
  assert.deepEqual(heard({}), ['festival'], 'the five days of Minerva'); assert.deepEqual(heard(visit({ left: 16, arrive: 30 })), ['voyage'], 'which nobody hears at sea');
  assert.deepEqual(situationsOf({ ...base, festivalUntil: 103 }, { rate: 40 }).festival, { seconds: 3 / 40, waits: true });
  situationsOf(w, { rate: 1, night: 30 }); assert.equal(stateHash(w), hash);
});

test('the simulation comes out the same whether or not anything was heard', async () => {
  const quiet = createWorld(7, { content: bundledContent() }), loud = createWorld(7, { content: bundledContent() }), s = stage({ random: Math.random });
  s.sound.setPlace('ostia');
  for (let i = 0; i < 40; i++) { advance(quiet, 5); advance(loud, 5); s.sound.setAmbience({ ...running, weather: loud.weather }); s.sound.setSituations(situationsOf(loud, { rate: .2, night: 30 })); await s.run(.5); }
  assert.equal(stateHash(loud), stateHash(quiet));
});

// ── The bed of the town ──
test('one bed for each town, over the whole recording, crossing over three seconds to the next', async () => {
  const s = stage({ random: () => .25 });
  s.sound.setPlace('ostia'); s.sound.setAmbience(running); await s.run(.5);
  const [first] = s.of('town'); assert.equal(first.buffer.key, 'ar-town-ostia'); assert.equal(first.loop, true); assert.equal(first.offset, 12); assert.equal(first.loopStart, undefined, 'the overlap is in the file');
  for (let i = 0; i < 30; i++) { s.sound.setPlace('ostia'); s.sound.setScene('city'); s.sound.setAmbience(running); await s.run(.16); }
  assert.equal(s.of('town').length, 1, 'refreshing the page does not start it again');
  s.sound.setPlace('cosa'); await settle(); const [, second] = s.of('town'); assert.equal(second.buffer.key, 'ar-town-cosa');
  assert.deepEqual(first.to.gain.calls.at(-1), ['ramp', 0, s.ctx.currentTime + 3]); assert.deepEqual(second.to.gain.calls.at(-1), ['ramp', 1, s.ctx.currentTime + 3]);
  assert.ok(!s.sound.clips.has('ar-town-ostia'), 'the departed town is not kept');
  s.sound.town.stop();
});
test('a bed still being decoded for a town already left never plays; coming straight back revives the one fading', async () => {
  const s = stage({ manual: true });
  s.sound.setAmbience(running); for (const town of ['ostia', 'cosa', 'narbo']) s.sound.setPlace(town);
  while (s.waiting.length) s.waiting.pop()(); await settle(); assert.deepEqual(s.of('town').map(x => x.buffer.key), ['ar-town-narbo']);
  s.sound.setScene('world'); s.sound.syncTown(); assert.equal(s.sound.town.key, null); s.sound.setScene('city'); s.sound.syncTown(); await settle();
  assert.equal(s.of('town').length, 1); assert.deepEqual(s.of('town')[0].to.gain.calls.at(-1).slice(0, 2), ['ramp', 1]);
  s.sound.town.stop();
});
test('the bed is low at night, in rain and under a scene, all but gone in a storm, silent at a pause, and gone when it is muted or left', async () => {
  const s = stage(), level = more => { s.sound.setAmbience({ ...running, ...more }); return +s.sound.town.aim.toFixed(3); };
  s.sound.setPlace('ostia'); assert.equal(level({}), 1); assert.equal(level({ hour: { night: 1 } }), TOWN.night); assert.equal(level({ weather: 'storm' }), TOWN.storm); assert.equal(level({ weather: 'rain' }), TOWN.rain); assert.equal(level({ roofed: true }), TOWN.roofed);
  const leave = s.sound.enterScene('haggle'); assert.equal(level({ hour: null, roofed: false }), TOWN.scene); leave();
  assert.equal(level({ paused: true }), 0); assert.equal(level({ paused: true, fighting: true }), 1, 'a fight is heard though the calendar stands'); assert.equal(level({ fighting: false }), 1);
  await settle(); assert.equal(s.of('town').length, 1, 'all on one source');
  s.sound.setAmbience({ ...running, inTown: false }); assert.equal(s.sound.town.key, null, 'nothing over another player’s town');
  s.sound.setAmbience(running); s.sound.setMix({ ambience: 0 }); assert.equal(s.sound.town.beds.size, 0); s.sound.syncTown(); assert.equal(s.sound.town.key, null);
  s.sound.setMix({ ambience: .4 }); s.sound.syncTown(); s.sound.setScene('title'); s.sound.setPlace(null); assert.equal(s.sound.town.key, null); s.sound.town.stop();
});
test('no wave, river, harbour or farm bed of the street is laid over the town’s own', async () => {
  const s = stage({ random: () => .1 }); s.sound.setPlace('ostia');
  s.sound.setAmbience({ ...running, district: [{ clip: 'port', near: 1, pan: 0 }, { clip: 'waves', near: 1, pan: 0 }] }); await s.run(60);
  assert.deepEqual(s.started.filter(x => !x.loop), []); s.sound.town.stop();
});

// ── Music for what is going on ──
test('a scene has its piece once: the regional score goes first, and comes back after a silence', async () => {
  const s = stage(); s.sound.setAmbience({ paused: true });
  const leave = s.sound.enterScene('race'); await s.run(.2);
  assert.equal(s.score.held, true); const [race] = s.of('score'); assert.equal(race.buffer.key, 'ar-score-race'); assert.ok(race.at >= 1.2, 'begins when the other has faded');
  assert.equal(race.to.to, s.sound.music, 'on the music bus');
  await s.run(50); assert.equal(s.sound.situations.playing, null); assert.equal(s.score.held, true, 'breathing room'); await s.run(8); assert.equal(s.score.held, false);
  await s.run(120); assert.equal(s.of('score').length, 1, 'not again while the scene goes on'); leave();
  assert.ok(!s.sound.clips.has('ar-score-race'));
});
test('leaving early fades the piece in a second and a half; opening and closing a panel does not bring it back', async () => {
  const s = stage(); let leave = s.sound.enterScene('haggle'); await s.run(5); const [piece] = s.of('score'), at = s.ctx.currentTime;
  leave(); await s.run(.16); assert.ok(Math.abs(piece.stopped - at - .16 - SCORE.fadeOut - .05) < 1e-6); assert.equal(piece.to.gain.calls.at(-1)[1], 0);
  for (let i = 0; i < 12; i++) { leave = s.sound.enterScene('haggle'); await s.run(3); leave(); await s.run(1); }
  assert.equal(s.of('score').length, 1); await s.run(SCORE.scenes.haggle.rest);
  leave = s.sound.enterScene('haggle'); await s.run(2); assert.equal(s.of('score').length, 2, 'another bargain on another day'); leave();
});
test('a glance at a panel shorter than the dwell starts nothing', async () => {
  const s = stage(); const leave = s.sound.enterScene('canvass'); await s.run(1); leave(); await s.run(5); assert.equal(s.of('score').length, 0); assert.equal(s.score.held, false);
});
test('an emergency cuts in and never plays over another piece; what it displaced is not taken up again', async () => {
  const s = stage(); const leave = s.sound.enterScene('festival'); await s.run(6);
  s.sound.setSituations({ fire: { seconds: Infinity, waits: false } }); await s.run(1.2);
  const [festival, fire] = s.of('score'); assert.equal(fire.buffer.key, 'ar-score-fire'); assert.ok(festival.stopped - .06 <= fire.at, 'the one is out before the other begins');
  const raid = s.sound.enterScene('raid'); await s.run(1); assert.equal(s.of('score')[2].buffer.key, 'ar-score-raid'); assert.ok(fire.stopped - .06 <= s.of('score')[2].at);
  s.sound.setSituations({ fire: { seconds: Infinity, waits: false }, plague: { seconds: 200, waits: true } }); await s.run(10); raid(); await s.run(80);
  assert.equal(s.of('score').length, 3, 'neither the feast nor the fire begins again, and a pestilence an hour old is not queued'); leave();
});
test('the order of precedence is the one the pack proposes, and each lower one gives way', async () => {
  assert.deepEqual([...SCORE.order], ['raid', 'fire', 'race', 'comedy', 'tragedy', 'mourning', 'vintage', 'festival', 'senate', 'haggle', 'canvass', 'election', 'voyage', 'plague', 'harvest', 'night']); assert.deepEqual(Object.keys(SCORE.scenes).sort(), [...SCORE.order].sort());
  const s = stage(), leave = [...SCORE.order].reverse().map(name => s.sound.enterScene(name)); await s.run(.2); assert.equal(s.sound.situations.playing, 'raid'); await s.run(30); assert.equal(s.of('score').length, 1); for (const f of leave) f();
});
test('the quieter situations wait for a running clock, and one that would flash past at speed is let go', async () => {
  const s = stage(); s.sound.setAmbience({ paused: true }); s.sound.setSituations({ plague: { seconds: Infinity, waits: true } }); await s.run(10); assert.equal(s.of('score').length, 0);
  s.sound.setAmbience({ paused: false }); await s.run(1); assert.equal(s.sound.situations.playing, 'plague');
  const fast = stage(); fast.sound.setAmbience({ paused: false });
  for (let i = 0; i < 40; i++) { fast.sound.setSituations(i % 3 ? { harvest: { seconds: 3, waits: true } } : {}); await fast.run(.4); } assert.equal(fast.of('score').length, 0);
});
test('with the music at nothing no situation plays, a piece under way stops, and it is not made up for later', async () => {
  const s = stage(); s.sound.setMix({ music: 0 }); const leave = s.sound.enterScene('election'); await s.run(20); assert.equal(s.of('score').length, 0);
  s.sound.setMix({ music: .5 }); await s.run(5); assert.equal(s.of('score').length, 0); leave();
  const race = s.sound.enterScene('race'); await s.run(4); s.sound.setMix({ music: 0 }); await s.run(.2); assert.ok(s.of('score')[0].stopped !== null); assert.equal(s.sound.situations.playing, null); race();
});
test('a piece decoded after its scene has ended stays silent, and one that cannot be decoded gives the music back', async () => {
  const s = stage({ manual: true }); const leave = s.sound.enterScene('senate'); await s.run(1); leave(); await s.run(.5); s.waiting.pop()(); await settle(); assert.equal(s.of('score').length, 0);
  const t = stage(); t.sound.clip = async () => null; t.sound.enterScene('race'); await t.run(1); assert.equal(t.score.held, false);
});
test('choosing a piece in the soundtrack menu ends the situation’s own', async () => {
  const s = stage(); s.sound.enterScene('election'); await s.run(3); s.sound.chooseScore('juno'); assert.equal(s.score.key, 'juno'); assert.equal(s.score.held, false); await s.run(20); assert.equal(s.of('score').length, 1); assert.equal(s.score.held, false);
});
test('the regional score holds its place while it waits, through a mute, and goes on with the same piece', async () => {
  const media = [], node = () => ({ gain: { setTargetAtTime() {}, cancelScheduledValues() {}, setValueAtTime() {} }, connect() {}, disconnect() {} });
  class Audio { constructor() { this.paused = true; this.loads = 0; media.push(this); } pause() { this.paused = true; } load() { this.loads++; } async play() { this.paused = false; } }
  const score = new RecordedScore({ currentTime: 0, createGain: node, createMediaElementSource: node }, node(), { Audio });
  await score.setActive(true); const { key } = score; assert.equal(score.playing, true);
  score.hold(); assert.equal(score.playing, false); assert.equal(media[0].paused, false, 'fading'); await new Promise(r => setTimeout(r, 1700)); assert.equal(media[0].paused, true);
  score.setActive(false); assert.equal(await score.setActive(true), false, 'still waiting'); assert.equal(media[0].paused, true);
  score.release(); await score.pending; assert.equal(score.playing, true); assert.equal(score.key, key); assert.equal(media[0].loads, 1, 'taken up where it was'); score.dispose();
});

// ── Work close by ──
const view = (x = 10.5, z = 10.5, span = 14) => ({ center: { x, z }, span, right: { x: 1, z: 0 } });
const town = (...list) => ({ tiles: list.map(([id, x, y, type, progress = 100]) => ({ id, x, y, building: { type, progress } })) });
const look = (s, map, context, more = {}) => { const { district, works } = earshot(map, context, t => districtClip(t.building.type)); s.sound.setAmbience({ ...running, district: [], camera: context, works, ...more }); void district; };

test('only finished buildings in view count, and a house counts though it is quiet in the street', () => {
  const map = town([1, 10, 10, 'housing'], [2, 11, 10, 'smithy', 60], [3, 14, 10, 'market']), scan = seen => earshot(map, view(), t => districtClip(t.building.type), seen);
  const { district, works } = scan(); assert.deepEqual(works.map(w => w.clip), ['hearth', 'market']); assert.ok(works[0].close >= DETAIL.enterNear && works[0].near < DETAIL.enterNear); assert.equal(district.find(d => d.clip === 'hearth').near, works[0].near);
  assert.deepEqual(scan(id => id !== 1).works.map(w => w.clip), ['market']); assert.deepEqual(earshot(map, view(10.5, 10.5, 45), () => 'market'), { district: [], works: [] });
});
test('the camera must rest on one building for 850 ms; it is heard once, and again only on a fresh approach', async () => {
  const s = stage(), map = town([1, 10, 10, 'smithy']); let context = view(); const each = () => look(s, map, context);
  s.ctx.currentTime = 100; await s.run(.8, each); assert.equal(s.of('detail').length, 0); await s.run(.6, each); assert.equal(s.of('detail').length, 1); assert.equal(s.of('detail')[0].buffer.key, 'ar-detail-forge');
  await s.run(120, each); assert.equal(s.of('detail').length, 1, 'staying is not approaching');
  context = view(10.5, 10.5, 30); await s.run(1, each); context = view(); await s.run(3, each); assert.equal(s.of('detail').length, 2);
});
test('a wheel turned to and fro over a crowded forum plays nothing', async () => {
  const s = stage(), map = town([1, 10, 10, 'market'], [2, 11, 10, 'temple'], [3, 10, 11, 'smithy'], [4, 11, 11, 'well']); let i = 0;
  s.ctx.currentTime = 100; await s.run(20, () => look(s, map, view(10.5 + (i % 5) * .3, 10.5, 12 + (i++ % 7)))); assert.equal(s.of('detail').length, 0);
});
test('close-ups keep 9 to 21 seconds apart and 24 between two of a kind, on the clock of the street', async () => {
  const s = stage({ random: () => 0 }), map = town([1, 10, 10, 'smithy'], [2, 30, 10, 'smithy'], [3, 50, 10, 'market']), stops = [10.5, 50.5, 30.5]; let n = 0; const times = [];
  s.ctx.currentTime = 100; for (n = 0; n < 24; n++) { const from = s.of('detail').length; await s.run(4, () => look(s, map, view(stops[n % 3]))); for (const x of s.of('detail').slice(from)) times.push([x.at, x.buffer.key]); }
  assert.ok(times.length >= 3); for (let i = 1; i < times.length; i++) assert.ok(times[i][0] - times[i - 1][0] >= DETAIL.interval[0]);
  for (const kind of ['ar-detail-forge', 'ar-detail-market']) { const own = times.filter(t => t[1] === kind); for (let i = 1; i < own.length; i++) assert.ok(own[i][0] - own[i - 1][0] >= DETAIL.cooldown, kind); }
  assert.ok(s.sound.nextStreet >= times.at(-1)[0] + DETAIL.interval[0], 'it took the street’s own turn');
});
test('the close-up is louder nearer, panned gently, and fades in 350 ms when the camera goes', async () => {
  const heard = async (x, more) => { const s = stage(), map = town([1, 10, 10, 'market']); s.ctx.currentTime = 100; await s.run(1.5, () => look(s, map, view(x, 10.5, 18), more)); return { s, source: s.of('detail')[0], gain: s.of('detail')[0]?.to.to }; };
  const near = await heard(10.5), off = await heard(7.5); const peak = g => Math.max(...g.gain.calls.map(c => c[1])); assert.ok(peak(near.gain) > peak(off.gain)); assert.ok(peak(near.gain) <= DETAIL.gain); assert.ok(off.gain.to.pan.value > 0 && off.gain.to.pan.value <= DETAIL.pan);
  const { s, source, gain } = near; look(s, town([1, 10, 10, 'market']), view(10.5, 10.5, 32)); assert.deepEqual(gain.gain.calls.at(-1), ['ramp', 0, s.ctx.currentTime + DETAIL.fadeOut]); assert.ok(source.stopped > s.ctx.currentTime);
  assert.equal((await heard(10.5, { hour: { night: 1 } })).source, undefined, 'a closed workshop is quiet at night'); assert.equal((await heard(10.5, { paused: true })).source, undefined); assert.equal((await heard(10.5, { weather: 'storm' })).source, undefined); assert.equal((await heard(10.5, { roofed: true })).source, undefined);
});
test('a fountain, a shrine and the watch are heard at night', () => { for (const clip of DETAIL.night) assert.ok(detailKey(clip)); assert.ok(!DETAIL.night.includes('forge')); });
test('settling is counted afresh whenever the view moves', () => {
  const c = new CloseLook(), works = [{ tile: 1, clip: 'forge', close: .9, near: .9, pan: 0 }]; c.look(0, view(), works); c.look(.4, view(), works); assert.equal(c.settled(.8), null); c.look(.8, view(10.7), works); assert.equal(c.settled(1.6), null); c.look(1.2, view(10.7), works); assert.ok(c.settled(1.7)); c.heard.add(1); assert.equal(c.settled(9), null);
});

// ── Buildings chosen ──
test('a chosen building answers with one quiet touch, three in a second with no more than the lock allows', async () => {
  const s = stage(); assert.equal(s.sound.select('forge'), true); assert.equal(s.sound.select('hearth'), false); assert.equal(s.sound.cue('open'), false, 'one touch for one gesture'); s.ctx.currentTime = .3; assert.equal(s.sound.select('hearth'), false); s.ctx.currentTime = .5; assert.equal(s.sound.select(null), true); await settle();
  assert.deepEqual(s.started.map(x => x.buffer.key), ['ar-select-bronze', 'ar-select-seal']); assert.ok(s.started.every(x => x.to.to.to.to === s.sound.effects));
  s.sound.setMix({ effects: 0 }); s.ctx.currentTime = 9; assert.equal(s.sound.select('forge'), false);
});
test('a choice puts a close-up off for a second and a half, and an alarm silences both', async () => {
  const s = stage(), map = town([1, 10, 10, 'market']), each = () => look(s, map, view()); s.ctx.currentTime = 100; await s.run(.7, each); s.sound.select('market'); await s.run(1.2, each); assert.equal(s.of('detail').length, 0); await s.run(.8, each); assert.equal(s.of('detail').length, 1);
  const { stopped } = s.of('detail')[0]; assert.equal(stopped, null); s.sound.cue('alarm'); assert.ok(s.of('detail')[0].stopped !== null); s.ctx.currentTime += 1; assert.equal(s.sound.select('market'), false); s.ctx.currentTime += SELECT.alarm; assert.equal(s.sound.select('market'), true);
});
test('switching the sound off and on leaves nothing behind', async () => {
  const s = stage(); s.ctx.suspend = async () => { s.ctx.state = 'suspended'; }; s.ctx.resume = async () => { s.ctx.state = 'running'; };
  s.sound.setPlace('ostia'); s.sound.setAmbience(running); const leave = s.sound.enterScene('race'); await s.run(3); await s.sound.setEnabled(false);
  assert.ok(s.started.every(x => x.stopped !== null)); assert.equal(s.sound.town.beds.size, 0); assert.equal(s.sound.situations.playing, null);
  await s.sound.setEnabled(true); clearInterval(s.sound.timer); await s.run(2); assert.equal(s.of('town').length, 2); assert.equal(s.of('score').length, 1, 'the race is not begun again'); leave(); s.sound.town.stop();
});
test('a background tab starts nothing', async () => { const s = stage(); s.sound.setPlace('ostia'); s.ctx.state = 'suspended'; s.sound.setAmbience(running); s.sound.enterScene('race'); await s.run(5); assert.equal(s.started.length, 0); });

test('wheel input between identical district snapshots postpones the close-up', async () => {
  const s = stage(), map = town([1, 10, 10, 'smithy']);
  await s.run(3, () => { look(s, map, view()); s.sound.cameraMoved(); });
  assert.equal(s.of('detail').length, 0);
  await s.run(1, () => look(s, map, view()));
  assert.equal(s.of('detail').length, 1);
});

test('a town retries a failed download after a quiet interval', async () => {
  const s = stage(), load = s.sound.clip;
  let calls = 0;
  s.sound.clip = key => ++calls === 1 ? Promise.resolve(null) : load(key);
  s.sound.setPlace('ostia'); s.sound.setAmbience(running);
  await s.run(25); assert.equal(calls, 1);
  await s.run(7); assert.equal(s.of('town').length, 1);
});

test('Pages fetches only the primary clip unless the request or decoding fails', async t => {
  const { loadClip } = await import('../src/audio.js');
  const requested = [];
  t.mock.method(globalThis, 'fetch', async path => {
    requested.push(path);
    return { ok: path !== 'missing', arrayBuffer: async () => path };
  });
  const ctx = { async decodeAudioData(data) { if (data === 'broken') throw Error(); return data; } };
  for (const name of ['good', 'broken', 'missing']) {
    assert.equal(await loadClip(ctx, () => name, 'alternate'), name === 'good' ? name : 'alternate');
  }
  assert.deepEqual(requested, ['good', 'broken', 'alternate', 'missing', 'alternate']);
});
