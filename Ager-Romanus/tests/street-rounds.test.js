import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { scenarios, startCampaign } from '../tools/start-campaign.mjs';
import { advance, command, loadWorld, saveWorld, stateHash, validateCommand } from '../src/sim.js';
import { CHARTERS } from '../src/founding.js';
import { TOWNS } from '../src/towns.js';
import { getBuildings } from '../src/content.js';
import { book, freeParts } from '../src/polity/desk.js';
import { mannersOf } from '../src/local-life.js';
import { figureStyle } from '../src/interior-figures.js';
import { guiseOf } from '../src/guise.js';
import { you } from '../src/polity/state.js';
import { hearingList } from '../src/polity/local-testimony.js';
import { happenings, meetAt, venueTile } from '../src/happenings.js';
import { roundStops, gathering, arrangeMeeting, parcelApproach, atVenue } from '../src/street-rounds.js';
import { ownHouse } from '../src/interior-plan.js';
import { createWalk } from '../src/scene-walk.js';
import { createRounds } from '../src/rounds-ui.js';

/** The first stop of this kind on your round: nobody waits for you on the morning on which a campaign begins. */
function until(w, fits) { for (let d = 0; d < 400; d++) { const s = roundStops(w).find(fits); if (s) return s; advance(w, 1); } assert.fail('nobody came'); }
const atDoor = s => s.id.startsWith('case-') && s.where === 'own' && s.choices[0].command.way === 'go', inStore = s => s.id.startsWith('case-') && s.where === 'granary';
/** Two households have brought their dispute, and you have begun to hear it. */
const beginHearing = w => assert.equal(command(w, { type: 'polity.hearing', kind: hearingList(w)[0], act: 'brief', revision: 2 }).ok, true);

test('every opening can be walked, step by step, with no change to the record', t => {
  let time = 0;
  t.mock.method(performance, 'now', () => time);
  for (const id of scenarios) {
    const versions = id === 'generated-colony' ? Object.keys(CHARTERS).map(charter => ({ charter })) :
      [{}, ...(TOWNS[id]?.eras ?? []).map((_, i) => ({ era: i + 1 }))];
    for (const opts of versions) {
      const w = startCampaign(id, opts), defs = getBuildings(w); beginHearing(w); const before = stateHash(w);
      const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0, 1, 100);
      const walker = createWalk({ world: w, definitions: defs, scene, materialSet: { time: { value: 0 } },
        width: 1280, height: 800, materials: {}, ground: () => 0 });
      assert.ok(walker.enter());
      const ground = walker.ground, stops = roundStops(w);
      assert.ok(stops.some(s => s.private && s.named.length === 2), id);
      function walkTo({ x, z }, label) {
        let at = walker.info();
        assert.ok(walker.routeTo(x, z, true), label);
        assert.deepEqual(walker.info(), at, 'planning a route does not move anyone');
        walker.stopGuide();
        time += 100; walker.update();
        assert.deepEqual([walker.info().x, walker.info().z], [at.x, at.z], 'cancelling a leg leaves the walker in place');
        assert.ok(walker.routeTo(x, z, true), label);
        walker.hurry(true);
        for (let frame = 0; walker.guided && frame < 1000; frame++) {
          time += 100; walker.update();
          const next = walker.info();
          assert.ok(Math.hypot(next.x - at.x, next.z - at.z) <= .381, label);
          assert.ok(!ground.blocked(next.x, next.z), label);
          at = next;
        }
        assert.ok(Math.hypot(at.x - x, at.z - z) < .09, label + ' reached');
      }
      assert.ok(stops.some(s => s.choices.some(c => validateCommand(w, c.command).ok)), id);
      for (const s of stops) {
        assert.ok(s.title && s.place && s.choices.length, id);
        try {
          // From where the walker stands, as the game asks it: the nearest field of Buthrotum lies across the water.
          const target = arrangeMeeting(w, defs, s, ground, walker.info());
          assert.ok(target, id + ' ' + s.place);
          const h = happenings(w, defs).find(a => a.scene === 'meeting');
          assert.ok(h, id + ' ' + s.place);
          assert.ok(h.guests.length >= s.named.length, 'the people of the matter come with their likenesses');
          if (s.named[0]) assert.deepEqual(h.guests[0], figureStyle(w.seed, mannersOf(w), guiseOf(w, s.named[0])),
            'the first speaker uses the campaign seed and the portrait model');
          const { x, z, faceX, faceZ } = target;
          assert.ok(Math.abs(Math.hypot(x - faceX, z - faceZ) - .24) < .001);
          walkTo(target, id + ' ' + s.id);
        } finally { meetAt(null); }
      }
      for (const tile of [ownHouse(w, defs), w.map.tiles.find(t => t.building?.type === 'granary')?.id]) {
        if (tile == null) continue;
        const to = parcelApproach(w, defs, tile, ground, walker.info());
        assert.ok(to, id + ' entrance'); walkTo(to, id + ' door ' + tile);
      }
      walker.dispose();
      assert.equal(stateHash(w), before, id);
    }
  }
});

test('only the right house, public venue or current stop counts as being present', () => {
  const w = startCampaign('cosa-218', { era: 1 }), defs = getBuildings(w); beginHearing(w);
  const caller = until(w, atDoor), home = ownHouse(w, defs), store = venueTile(w, defs, 'granary');
  assert.ok(home != null && store != null);
  const inside = (id, tile, type) => atVenue(w, defs, id, { indoors: { tile, type } });
  const rounds = createRounds({ world: () => w, definitions: () => defs });
  assert.ok(rounds.interiorLinks({ tile: home, type: 'domus' }).includes(`data-action="on-site" data-case="${caller.id}"`));
  assert.equal(rounds.interiorLinks({ tile: home + 1, type: 'domus' }), '');
  assert.ok(inside(caller.id, home, 'domus'));
  assert.ok(!inside(caller.id, home + 1, 'domus'));
  const hearing = roundStops(w).find(s => s.private);
  const last = { ...hearing, target: { x: 8, z: 6 } };
  assert.ok(atVenue(w, defs, hearing.id, last.target, last));
  assert.ok(!atVenue(w, defs, hearing.id, { x: 9, z: 6 }, last));
  assert.ok(!atVenue(w, defs, hearing.id, last.target, { ...last, step: 'different' }));
  assert.ok(!atVenue(w, defs, hearing.id, { ...last.target, raised: true }, last));
  const other = startCampaign('cosa-218', { era: 1 }), chest = until(other, inStore), within = tile => atVenue(other, defs, chest.id, { indoors: { tile, type: 'horreum' } });
  assert.ok(within(store));
  assert.ok(!within(store + 1));
});

test('a change of day leaves the waiting party in the same doorway', () => {
  const w = startCampaign('cosa-218', { era: 1 }), defs = getBuildings(w), s = until(w, atDoor);
  const party = () => {
    const { x, z, turn, tile } = happenings(w, defs).find(a => a.scene === 'meeting');
    return { x, z, turn, tile };
  };
  try {
    assert.ok(arrangeMeeting(w, defs, s, { blocked: () => false, clear: () => true }));
    const start = party();
    assert.equal(start.tile, ownHouse(w, defs));
    advance(w, 1);
    assert.deepEqual(party(), start);
  } finally { meetAt(null); }
});

test('one visit reveals testimony and permits an answer in person even after a reload', () => {
  // Who comes in the first year is different in every campaign: here it must be the father with his boy.
  const [w, first] = (() => {
    for (let seed = 1; seed < 40; seed++) { const w = startCampaign('cosa-218', { era: 1, seed }); for (let d = 0; d < 200; d++) { const s = roundStops(w).find(s => w.desk.cases.find(c => c.id === s.id)?.kind === 'caller-boy'); if (s) return [w, s]; advance(w, 1); } }
    return assert.fail('he never comes');
  })(), own = s => roundStops(w).find(x => x.id === s.id), free = freeParts(w);
  assert.equal(first.choices[0].command.way, 'go');
  assert.equal(gathering(w, getBuildings(w), first).people[1], 'child');
  assert.equal(command(w, first.choices[0].command).ok, true);
  assert.equal(freeParts(w), free - 1);
  assert.ok(own(first).notes.length);
  assert.equal(command(w, own(first).choices[0].command).ok, true);
  assert.ok(!own(first));
  assert.equal(freeParts(w), free - 1);
});

test('what was read in the store can be told there, and in no other place', () => {
  const w = startCampaign('cosa-218', { era: 1 }), chest = until(w, inStore);
  assert.deepEqual(chest.notes, []);
  assert.equal(command(w, chest.choices[0].command).ok, true);
  const back = loadWorld(saveWorld(w)), seen = roundStops(back).find(s => s.id === chest.id);
  assert.match(seen.notes.join(' '), /tablet/);
  const choice = seen.choices.find(c => c.command.option === 'repay');
  assert.equal(command(back, choice.command).ok, true);
  assert.equal(freeParts(back), 2);
});

test('a magistrate can bring a proposal, then a different member can be persuaded either way', () => {
  for (const against of [false, true]) {
    const w = startCampaign('cosa-218', { era: 1 });
    const offer = roundStops(w).find(s => s.id === 'bring-feast');
    const order = offer.choices[0].command;
    assert.equal(order.type, 'polity.ask');
    assert.equal(command(w, order).ok, true);
    const debate = roundStops(w).find(s => s.debate);
    assert.notEqual(order.person, debate.named[0].id);
    const appeal = { ...debate.choices[0].command, against };
    assert.equal(command(w, appeal).ok, true);
    assert.equal(Math.sign(w.constitution.motions[0].pledges[appeal.person]), against ? -1 : 1);
    assert.ok(!roundStops(w).some(s => s.id === debate.id));
    assert.equal(freeParts(w), 2);
  }
});

test('a later appointment removes the invitation until its scheduled visit', () => {
  const w = startCampaign('cosa-218', { era: 1 }), first = until(w, atDoor);
  book(w, you(w), w.day, 4, 'polity.inspect');
  assert.equal(command(w, first.choices[0].command).ok, true);
  assert.ok(!roundStops(w).some(s => s.id === first.id));
  advance(w, 1);
  assert.ok(roundStops(w).find(s => s.id === first.id).notes.length);
});

test('the public store uses the existing ration order in a town without offices', () => {
  const w = startCampaign('colony', { constitution: false });
  const store = roundStops(w).find(s => s.id === 'ration');
  const before = !!w.ration;
  assert.equal(command(w, store.choices[0].command).ok, true);
  assert.equal(w.ration, !before);
});

test('a hurried walk through Cosa takes every collision step between slow pictures', t => {
  let time = 0;
  t.mock.method(performance, 'now', () => time);
  const world = startCampaign('cosa-218', {seed:240, era:1}), definitions = getBuildings(world);
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0, 1, 100);
  const walker = createWalk({ world, definitions, scene, materialSet: { time: { value: 0 } },
    width: 1280, height: 800, materials: {}, ground: () => 0 });
  t.after(() => walker.dispose());
  assert.ok(walker.enter());
  const door = world.map.tiles.find(t => t.building?.type === 'housing');
  const ground = walker.ground, to = parcelApproach(world, definitions, door.id, ground, walker.info());
  assert.ok(to && walker.routeTo(to.x, to.z, true));
  const step = ground.step.bind(ground);
  let count = 0;
  t.mock.method(ground, 'step', (x,z,dx,dz) => {
    assert.ok(Math.hypot(dx,dz) <= .381);
    count++;
    return step(x,z,dx,dz);
  });
  walker.hurry(true);
  for (let i = 0; i < 44 && walker.guided; i++) {
    const before = walker.info(); time += 2500; walker.update();
    const next = walker.info();
    assert.ok(Math.hypot(next.x - before.x, next.z - before.z) <= .951);
    assert.ok(!ground.blocked(next.x, next.z));
  }
  assert.ok(count > 44);
  assert.ok(!walker.guided);
  assert.ok(Math.hypot(walker.info().x - to.x, walker.info().z - to.z) < .09);
});
