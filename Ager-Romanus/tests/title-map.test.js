import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES, PITCH, project, titleMapSVG, titleMapCrop, placeOf } from '../src/title-map.js';
import { TOWNS } from '../src/towns.js';

const pins = svg => [...svg.matchAll(/<g class="pin[^"]*" data-place="([^"]+)"[^>]*transform="translate\(([-\d.]+),([-\d.]+)\)"/g)].map(m => ({ id: m[1], x: +m[2], y: +m[3] }));
const box = svg => svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);

test('the title map shows the whole Mediterranean, with every campaign town on it in its true place', () => {
  const svg = titleMapSVG('carthage'), [, , width, height] = box(svg), drawn = pins(svg);
  assert.ok(width / height > 1.8 && width / height < 2.4, 'a wide sea, not a tall peninsula');
  assert.equal(drawn.length, PLACES.length); assert.equal(new Set(drawn.map(p => p.id)).size, PLACES.length);
  for (const place of PLACES) {
    const pin = drawn.find(p => p.id === place.id), [x, y] = project(...place.at);
    assert.ok(pin.x > 8 && pin.x < width - 8 && pin.y > 8 && pin.y < height - 8, `${place.id} is inside the frame`);
    assert.ok(Math.hypot(pin.x - x, pin.y - y) < 4.5, `${place.id} stands where it lies`);
    assert.ok(typeof PITCH[place.scenarios[0]] === 'string' && placeOf(place.scenarios[0]) === place, place.id);
  }
  for (const a of drawn) for (const b of drawn) if (a.id < b.id) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 10.5, `${a.id} and ${b.id} can both be pressed`);
  assert.ok(drawn.at(-1).id === 'carthage', 'the chosen town is drawn over its neighbours');
  for (const far of ['carteia', 'sinope', 'lugdunum', 'corinth', 'palma']) assert.ok(drawn.some(p => p.id === far), far);
  assert.equal(/inset|class="box"/.test(svg), false, 'no town is set apart in a box');
  for (const name of ['Hispania', 'Africa', 'Mare Internum', 'Pontus Euxinus', 'Alexandria', 'Massilia']) assert.ok(svg.includes(`>${name}<`), name);
  assert.equal(Object.values(TOWNS).some(t => t.title && ('box' in t.title || 'inset' in t.title || 'nudge' in t.title)), false);
});
test('the coast is drawn once, thinned to the scale of the map, and a crop keeps to the town', () => {
  const svg = titleMapSVG(null), land = svg.match(/<path d="([^"]+)" class="land"\/>/)[1];
  assert.ok(land.length > 8000 && land.length < 60000, `coast path is ${land.length} characters`);
  assert.ok((land.match(/M/g) ?? []).length >= 12, 'mainland and the islands');
  assert.equal(titleMapSVG('ostia').match(/<path d="([^"]+)" class="land"\/>/)[1], land);
  const [x, y, w, h] = box(titleMapCrop('sinope')), [px, py] = project(35.15, 42.03);
  assert.ok(Math.abs(x + w / 2 - px) < 1 && Math.abs(y + h / 2 - py) < 1 && w / h > 1.5);
  assert.ok(box(titleMapCrop('nowhere')).every(Number.isFinite));
});

test('the Region button contains a decorative map without clipped names or extra tab stops', () => {
  const crop = titleMapCrop('ostia');
  assert.match(crop, /aria-hidden="true"/);
  assert.doesNotMatch(crop, /<text|tabindex|data-place|role="button"/);
  assert.match(crop, /class="pin on"/);
});
