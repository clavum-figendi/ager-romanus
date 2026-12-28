import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign} from '../src/new-campaign.js';
import {stateHash} from '../src/sim.js';
import {district, offers, quote} from '../src/market-day.js';
import {NUNDINAE} from '../src/civil-calendar.js';
import {exchangePlan, merchantInfo, stockExchange} from '../src/scene-exchange.js';
import {sceneSignature} from '../src/scene-model.js';
import {weatherAt, weatherVector, setWeather} from '../src/scene-weather.js';
import {localDay} from '../src/local-weather.js';

const forum = w => w.map.tiles.find(t => t.building?.type === 'forum');
const plan = w => exchangePlan(w, forum(w));

test('the square shows the actual public lots without touching the campaign', () => {
  const w = startCampaign('corinth-44'), before = stateHash(w), sites = plan(w);
  assert.equal(sites.size, 4);
  for (const [id, site] of sites) {
    const t = w.map.tiles[id];
    assert.equal(site.culture, 'hellenic');
    assert.ok(!t.building && !t.road && t.terrain === 'grass' && t.owner !== 'sacred');
    assert.equal(Math.floor(site.x) + w.map.width * Math.floor(site.z), id);
    const q = quote(w, site.slot, false), info = merchantInfo(w, site.slot);
    assert.equal(info.icon, q.good);
    assert.equal(info.title, q.name);
    assert.ok(info.text.includes(q.fee + ' coins'));
    assert.equal(info.fairSlot, site.slot);
  }
  assert.equal(before, stateHash(w));

  const actors = [];
  const actor = (kind, x, z, fields) => {
    const a = {kind, x, z, parts: [], ...fields};
    actors.push(a);
    return a;
  };
  const part = a => { const p = {}; a.parts.push(p); return p; };
  const renew = stockExchange(sites, w, actor, () => {}, part);
  const counters = actors.filter(a => a.kind === 'merchant');
  const customers = () => actors.filter(a => a.kind === 'customer' && a.visible).length;
  assert.equal(customers(), 8);
  const seen = new Set();
  for (let day = 0; day < NUNDINAE * 7; day++) {
    const next = {...w, day};
    renew(next);
    assert.deepEqual(counters.map(a => a.goods), offers(next));
    assert.equal(counters[0].goods, district(w)[0]);
    for (const a of counters) {
      seen.add(a.goods);
      assert.ok(a.parts.some(p => p.goods.includes(a.goods)));
    }
    assert.equal(customers() === 8, day % NUNDINAE === 0);
  }
  assert.equal(seen.size, 8);
  assert.equal(before, stateHash(w));

  const market = w.map.tiles.find(t => t.building?.type === 'market');
  market.building.condition = 25;
  const open = sceneSignature(w);
  market.building.condition--;
  assert.notEqual(open, sceneSignature(w));
  assert.equal(plan(w).size, 1);
  assert.match(merchantInfo(w, 0).text, /working market/);
});

test('early towns can inspect a local sample, compact foundations leave roads and work sites free', () => {
  for (const name of ['lugdunum-43', 'generated-colony']) {
    const w = startCampaign(name), sites = plan(w);
    assert.ok(sites.size > 0, name);
    assert.equal(merchantInfo(w, 0).icon, district(w)[0]);
    for (const [id] of sites) {
      const t = w.map.tiles[id];
      assert.ok(!t.road && !t.building);
      t.road = true;
      assert.ok(!plan(w).has(id));
    }
  }
});

test('weather drives downwind movement in world and camera coordinates, snow and rain stay distinct', () => {
  const north = weatherVector({sky: 'storm', wind: 0, breeze: 3, rain: 22});
  const west = weatherVector({sky: 'rain', wind: 6, breeze: 2, rain: 10, snow: true});
  assert.ok(north.z > 0 && !north.x && north.wet && !north.snow);
  assert.ok(west.x > 0 && west.snow && !west.wet);
  const wind = [], uniforms = {wet: {}, snow: {}, crosswind: {}, wind: {value: {set: (...at) => wind.push(at)}}};
  const view = {matrixWorldInverse: {elements: [1]}};
  view.matrixWorldInverse.elements[8] = 0;
  setWeather(uniforms, view, west);
  assert.ok(uniforms.crosswind.value > 0);
  assert.deepEqual(wind.at(-1), [west.x, west.z]);
  view.matrixWorldInverse.elements[0] = -1;
  setWeather(uniforms, view, west);
  assert.ok(uniforms.crosswind.value < 0);
  const w = {day: 276, seed: 240, geography: {placeId: 'alba-fucens'}, options: {settlementRevision: 'settlement-v6'}};
  assert.deepEqual(weatherAt(w), weatherVector(localDay(w)));
});
