import test from 'node:test';
import assert from 'node:assert/strict';
import { localBed } from '../src/sound-routing.js';
import { CLIPS, MUSIC } from '../src/city-sounds.js';
import { FOLEY_MEDIA } from '../src/foley-media.js';

const town = { view: 'city', inTown: true, district: [] };
const listener = { afoot: true };
const market = { clip: 'market', near: .8, pan: -.45 };
const port = { clip: 'port', near: .77, pan: .6 };

test('each local sound has its own lazy audio clip and stays out of the score', () => {
  const keys = ['grove', 'night', 'forum', 'quay', 'hearth', 'rainroof'].map(name => 'local-' + name)
    .concat(['stone', 'earth', 'boards', 'grass'].map(name => 'sandals-' + name));
  assert.deepEqual(Object.keys(FOLEY_MEDIA).sort(), keys.sort());
  const data = keys.map(key => CLIPS[key]());
  assert.equal(new Set(data).size, keys.length);
  assert.ok(keys.every(key => !MUSIC.includes(key)));
  assert.ok(data.every(url => url.startsWith('data:audio/mpeg;base64,')));
});

test('local sound follows the district and keeps a small margin at the boundary', () => {
  const at = (more, previous) => localBed({ ...town, district: [market, port], ...more }, listener, null, previous);
  const before = at({});
  assert.equal(before.key, 'local-forum');
  assert.ok(before.pan < 0);
  assert.equal(at({}, 'local-quay').key, 'local-quay');
  const after = at({ district: [market, { ...port, near: 1 }] }, before.key);
  assert.equal(after.key, 'local-quay');
  assert.ok(after.pan > 0 && after.level > before.level);
  for (const change of [{ weather: 'rain' }, { fighting: true }, { view: 'world' }, { inTown: false }, { roofed: true }]) {
    assert.equal(at(change), null);
  }
  const water = { clip: 'waves', near: .31, pan: .3 };
  assert.equal(at({ district: [water] }).key, 'local-quay');
  assert.equal(at({ district: [{ ...water, near: .08 }] }), null);
});

test('the market closes, boats remain, and cold nights are quiet', () => {
  const afterDark = (warm, district) => localBed({ ...town, hour: { night: 1, warm }, district }, listener);
  assert.equal(afterDark(true, [market, port]).key, 'local-quay');
  assert.equal(afterDark(true, [market]).key, 'local-night');
  assert.equal(afterDark(false, [market]), null);
  assert.equal(localBed({ ...town, hour: { dawn: true } }, listener).key, 'local-grove');
  const country = { view: 'hinterland', district: [{ clip: 'songbirds', pan: 0, near: .7 }] };
  assert.equal(localBed(country).key, 'local-grove');
});

test('a real lit fire moves with the listener, and rain falls on the roof in wet weather', () => {
  const prop = { type: 'hearth', x: 2, z: 1, lit: true };
  const inside = { x: 0, z: 1, heading: 0, plan: { props: [prop] } };
  const listen = (move, weather = 'fair') => localBed({ ...town, roofed: true, weather }, null, { ...inside, ...move });
  const first = listen(), turned = listen({ heading: Math.PI });
  assert.equal(first.key, 'local-hearth');
  assert.ok(first.pan < 0 && turned.pan > 0);
  assert.ok(listen({ x: 1 }).level > first.level);
  assert.equal(listen({ x: -10 }), null);
  assert.equal(listen({ plan: { props: [{ ...prop, lit: false }] } }), null);
  assert.equal(listen({}, 'rain').key, 'local-rainroof');
  assert.ok(listen({}, 'storm').level > listen({}, 'rain').level);
});
