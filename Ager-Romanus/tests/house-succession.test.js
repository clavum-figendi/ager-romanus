// Succession order: who heads the household, who succeeds under existing rules, who can stand, who is away.
// Pure logic extracted from house.js succeed() so the UI and tests agree on the same succession order.
import test from 'node:test';
import assert from 'node:assert/strict';
import {realmPanel, setRealmTab} from '../src/realm-ui.js';
import {appointed} from '../src/civic-year.js';
import * as sim from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { successorOrder, heirOf, mayStand, ageOf, standing, houseRunner, MAJORITY, OFFICE_AGE, SERVED_AGE, SERVICE_YEARS } from '../src/house.js';

const content = expandedContent(frontierContent(bundledContent()));
const RULES = { rules: 'living', contractRevision: 'contracts-v1', chronicleRevision: 'local-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' };
const town = (scenario = 'cosa-218', seed = 3, extra = {}) => sim.createWorld(seed, { scenario, content, ...RULES, ...extra });

test('successorOrder returns the living kin in succession order: eldest grown son, then brother, then widow, then all remaining kin in age order', () => {
  const w = town(), h = w.settlement.realm.house;
  // Opening house: head(40), wife(33), brother(34, served), son(16), daughter(13), boy(6)
  const order = successorOrder(w);
  assert.deepEqual(order.map(m=>m.id),[0,2,1,3,4,5]);
  assert.equal(order[0].id, h.head, 'the head is first');
  // The brother is the grown son-equivalent (no grown son yet), so he is next
  const brother = h.members.find(m => m.tie === 'brother');
  assert.equal(order[1].id, brother.id, 'the brother succeeds before the widow or children');
});

test('heirOf returns the person who would succeed if the head died today', () => {
  const w = town(), h = w.settlement.realm.house;
  const heir = heirOf(w);
  assert.equal(heir.id, h.members.find(m => m.tie === 'brother').id, 'the brother is heir while the son is a minor');
});

test('when the son comes of age he becomes the heir ahead of the brother', () => {
  const w = town('cosa-218', 5);
  // Advance until the son is 17 (majority)
  sim.advance(w, (MAJORITY - 16) * 360);
  const heir = heirOf(w);
  const son = w.settlement.realm.house.members.find(m => m.tie === 'son' && ageOf(w, m) >= MAJORITY);
  assert.equal(heir.id, son.id, 'a grown son succeeds before a brother');
  const brother = w.settlement.realm.house.members.find(m => m.tie === 'brother');
  assert.ok(brother && heirOf(w).id !== brother.id, 'the brother is no longer heir');
});

test('the widow precedes minor children but a guardian never inherits from herself', () => {
  const w = town('cosa-218',7), h=w.settlement.realm.house;
  h.members=h.members.filter(m=>m.tie!=='brother');
  const widow=h.members.find(m=>m.tie==='wife');
  assert.equal(heirOf(w).id,widow.id);
  h.members=h.members.filter(m=>m.id!==h.head);h.head=widow.id;
  assert.equal(heirOf(w).id,h.members.find(m=>m.tie==='son').id);
  h.members=[widow];assert.equal(heirOf(w),null);
});

test('all grown sons precede a brother, and viewing the order leaves a campaign unchanged',()=>{
 const w=town(),h=w.settlement.realm.house;w.day=360*13;
 const before=structuredClone(h);
 assert.deepEqual(successorOrder(w).map(m=>m.id),[0,3,5,2,1,4]);assert.deepEqual(h,before);
});

test('a son is ineligible to stand when serving in the army', () => {
  const w = town(), h = w.settlement.realm.house;
  const head = h.members.find(m => m.tie === 'head');
  assert.ok(mayStand(w, head), 'the head can stand at the opening');
  // Advance until the son is 17 (majority) and can serve
  sim.advance(w, (MAJORITY - 16) * 360);
  const son = h.members.find(m => m.tie === 'son' && ageOf(w, m) >= MAJORITY && !m.served);
  assert.ok(son, 'the son is now 17 and can serve');
  // Send the son to serve
  sim.command(w, { type: 'realm.house', act: 'serve', member: son.id, house: '' });
  assert.ok(!mayStand(w, son), 'a man with the army cannot stand');
  // The runner changes to the next eligible man
  const runner = houseRunner(w);
  assert.ok(runner && runner.id !== son.id, 'the serving son is not the runner');
  // After service ends, the son can stand at 20+
  sim.advance(w, SERVICE_YEARS * 360);
  const sonBack = h.members.find(m => m.id === son.id);
  assert.ok(sonBack?.served, 'the son has returned from service');
  assert.ok(mayStand(w, sonBack), 'the son at 20+ with service can now stand');
});

test('successorOrder excludes members away with the army from standing but includes them in succession', () => {
  const w = town(), h = w.settlement.realm.house;
  // Advance until the son is 17 (majority) and can serve
  sim.advance(w, (MAJORITY - 16) * 360);
  const son = h.members.find(m => m.tie === 'son' && ageOf(w, m) >= MAJORITY && !m.served);
  assert.ok(son, 'the son is now 17 and can serve');
  // Send the son to serve
  sim.command(w, { type: 'realm.house', act: 'serve', member: son.id, house: '' });
  const order = successorOrder(w);
  assert.ok(order.some(m => m.id === son.id), 'the serving son is still in succession order');
  assert.ok(!mayStand(w, son), 'but he cannot stand while away');
  // The runner should be someone else
  const runner = houseRunner(w);
  assert.ok(runner && runner.id !== son.id, 'the serving son is not the runner');
});

test('the house purse and citizenship are visible in the succession view', () => {
  const w = town();
  const h = w.settlement.realm.house;
  assert.ok(h.citizenship === 'latin' || h.citizenship === 'roman', 'the house has a citizenship');
  const purse = w.society.groups.find(g => g.id === w.society.actors.find(a => a.id === w.society.player).group);
  assert.ok(purse.wealth >= 0, 'the family purse has a non-negative wealth');
});

test('Tarraco (appointed civic-v1) does not show a nominee or election candidate', () => {
  const w = town('tarraco-218', 3,{civicRevision:'civic-v1'});
  assert.equal(appointed(w),true);setRealmTab('house');
  const html=realmPanel(w).replace(/<[^>]*>/g,' ');
  assert.doesNotMatch(html,/may stand|will stand|votes|name him to stand|stands for office|poll|candidate|named to stand/i);
  assert.match(html,/appoint/i);assert.match(html,/succession/i);
  const legacy=realmPanel(town('tarraco-218',3));assert.ok(legacy.includes('Name him to stand'));
});

test('successorOrder is deterministic and stable across calls', () => {
  const w = town('cosa-218', 11);
  const first = successorOrder(w);
  const second = successorOrder(w);
  assert.deepEqual(first.map(m => m.id), second.map(m => m.id), 'the same order each call');
});

test('heirOf returns null when the house has no members (extinct)', () => {
  const w = town('cosa-218', 13);
  const h = w.settlement.realm.house;
  // Clear members to simulate extinction
  h.members = [];
  h.head = -1;
  assert.equal(heirOf(w), null, 'no heir when the house is extinct');
});