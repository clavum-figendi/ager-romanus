import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld } from '../src/sim.js';
import { immersiveContent } from '../src/immersive-campaign.js';
import { hinterlandActions, inspectorHTML } from '../src/hinterland-ui.js';
import { hinterlandModel } from '../src/hinterland-model.js';
import { PLATES } from '../src/plates.js';

const world = options => createWorld(240, { content: immersiveContent(), ...options });
const estates = html => [...html.matchAll(/data-rural-estate="(\d+)"/g)].map(m => Number(m[1]));
const offered = html => [...html.matchAll(/data-rural-action="([^"]+)"/g)].map(m => m[1]);

test('a holding has the painting of its farm, its facts, and a button for whatever can be done there', () => {
  const w = world(), pick = { kind: 'estate', id: 3 }, html = inspectorHTML(w, pick);
  assert.ok(html.includes(PLATES.farm)); assert.doesNotMatch(html, /style="/);
  for (const label of ['In the barn', 'In the fields', 'Next harvest', 'Soil', 'Hands', 'Owner']) assert.equal(html.split(`<b>${label}</b>`).length, 2, label);
  assert.match(html, /20 grain from its barn/);
  assert.deepEqual(offered(html).toSorted(), hinterlandActions(w, pick).map(a => a.id).toSorted());
});

test('a tenant is called by his name, and what he owes is a warning', () => {
  const w = world(), tenure = w.society.tenures[3], tenant = w.society.groups.find(g => g.tenure === 'tenant');
  Object.assign(tenure, { tenant: tenant.id, rent: 11, arrears: 22, expires: w.day + 300 });
  const html = inspectorHTML(w, { kind: 'estate', id: 3 });
  assert.match(html, new RegExp(`<b>Tenant</b> ${tenant.name} · 11 coins every 30 days`)); assert.match(html, /<li class="warn">(?:(?!<li).)*<b>Rent owed<\/b> 22 coins/);
  assert.doesNotMatch(html, new RegExp(`\\b${tenant.id}\\b`), 'no internal name');
});

test('a hamlet names each of its holdings once and leaves their own affairs to their cards', () => {
  const w = world(), offers = hinterlandModel(w).hamlets.flatMap(h => {
    const pick = { kind: 'hamlet', id: h.id }, html = inspectorHTML(w, pick);
    assert.ok(html.includes(PLATES.field)); assert.deepEqual(estates(html), h.members);
    return hinterlandActions(w, pick).filter(a => offered(html).includes(a.id)).map(a => a.picture);
  });
  assert.ok(offers.includes('road')); for (const own of ['crop', 'lease', 'title']) assert.ok(!offers.includes(own), own);
});

test('what cannot be done is folded away, under a reason that is said once', () => {
  const w = world({ rules: 'living', contractRevision: 'contracts-v1', evidenceProfile: 'mediterranean-v1' }), pick = { kind: 'estate', id: 3 }, html = inspectorHTML(w, pick);
  const shut = hinterlandActions(w, pick).filter(a => !a.enabled), [before, after] = html.split('<details class="more">');
  assert.ok(shut.length); assert.match(after, new RegExp(`Not possible now \\(${shut.length}\\)`));
  for (const a of shut) assert.ok(!before.includes(a.id) && after.includes(a.id), a.label);
  for (const reason of new Set(shut.map(a => a.reason))) assert.equal(html.split(reason).length, 2, reason);
});

test('a holding without a track says who carries its harvest, and why the town can lay none', () => {
  const w = world(), without = hinterlandModel(w).estates.filter(e => !e.connected).map(e => ({ kind: 'estate', id: e.id }));
  assert.ok(without.length);
  for (const pick of without) {
    const html = inspectorHTML(w, pick), track = hinterlandActions(w, pick).some(a => a.picture === 'road');
    assert.match(html, /Only mules carry its harvest/); assert.equal(/No open public land leads there/.test(html), !track);
  }
});
