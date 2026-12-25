// Bedding, tools, washing and children follow the family, the hour and the season, and never stand in anybody's way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { getBuildings } from '../src/content.js';
import { builtTiles } from '../src/built.js';
import { interiorPlan, standable, walkable } from '../src/interior-plan.js';
import { childrenOf } from '../src/interior-use.js';

const NOON = { night: false, index: 5 }, NIGHT = { night: true, index: 3 };
const plans = (w, hour) => builtTiles(w).filter(t => t.building.type === 'housing').map(t => interiorPlan(w, getBuildings(w), t.id, { hour })).filter(Boolean);
test('by day the bedding is rolled and children play; by night they sleep under it', () => {
  const w = startCampaign('fregellae-209', { seed: 11 }), day = plans(w, NOON), night = plans(w, NIGHT), all = (list, type) => list.flatMap(p => p.props.filter(x => x.type === type));
  assert.ok(day.length > 20); assert.ok(all(day, 'pallet').length > 3 && all(day, 'pallet').every(p => p.rolled)); assert.ok(all(night, 'pallet').every(p => p.asleep > 0)); assert.ok(all(night, 'bed').every(p => p.asleep === 2)); assert.equal(all(night, 'washing').length, 0);
  assert.ok(day.some(p => p.people.some(x => x.act === 'play'))); assert.ok(night.every(p => !p.people.some(x => x.role === 'child')));
});
test('nobody and nothing stands where somebody else is', () => {
  for (const id of ['fregellae-209', 'placentia-218', 'corinth-44']) for (const p of plans(startCampaign(id, { seed: 240 }), NOON)) {
    const kids = p.people.filter(x => x.role === 'child'), areas = walkable(p); for (const k of kids) { assert.ok(areas.some(a => k.x >= a.x0 - .3 && k.x <= a.x1 + .3 && k.z >= a.z0 && k.z <= a.z1), `${id} ${p.type} ${k.x},${k.z}`); for (const o of p.people) if (o !== k && o.role !== 'child') assert.ok(Math.hypot(o.x - k.x, o.z - k.z) > .55, `${p.type} ${o.id}`); }
    assert.ok(standable(p, p.start.x, p.start.z), `${id} ${p.type}: the way in is clear`);
  }
});
test('the tools by the door are those of the season, and most are out by day', () => {
  const w = startCampaign('fregellae-209', { seed: 11 }), tools = hour => plans(w, hour).flatMap(p => p.props.filter(x => x.type === 'tools'))[0].list; w.day = 130; assert.deepEqual(tools(NIGHT), ['sickle', 'sickle', 'rake']); assert.deepEqual(tools(NOON), ['sickle']); w.day = 270; assert.ok(tools(NIGHT).includes('spade'));
});
test('the children of your own house are your family’s, by name', () => {
  const w = startCampaign('fregellae-209', { seed: 11 }), members = w.settlement.realm.house.members, kids = childrenOf(w, { own: true, members }); for (const c of kids) assert.ok(c.age < 14 && members.some(m => m.name.startsWith(c.name)));
});
