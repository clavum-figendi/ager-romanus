import test from 'node:test';
import assert from 'node:assert/strict';
import { scenarios, startCampaign } from '../tools/start-campaign.mjs';
import { advance, command, loadWorld, saveWorld, stateHash, validateCommand } from '../src/sim.js';
import { CHARTERS } from '../src/founding.js';
import { TOWNS } from '../src/towns.js';
import { getBuildings } from '../src/content.js';
import { book, freeParts } from '../src/polity/desk.js';
import { mannersOf } from '../src/local-life.js';
import { figureStyle } from '../src/interior-figures.js';
import { portraitSubject } from '../src/face-picture.js';
import { you } from '../src/polity/state.js';
import { happenings, meetAt } from '../src/happenings.js';
import { roundStops, gathering, arrangeMeeting } from '../src/street-rounds.js';
import { walkGround, arrival } from '../src/walk-path.js';

test('each opening has an audience on the ground, at no cost until a player acts', () => {
  for (const id of scenarios) {
    const versions = id === 'generated-colony' ? Object.keys(CHARTERS).map(charter => ({ charter })) :
      [{}, ...(TOWNS[id]?.eras ?? []).map((_, i) => ({ era: i + 1 }))];
    for (const opts of versions) {
      const w = startCampaign(id, opts), defs = getBuildings(w), before = stateHash(w);
      const stops = roundStops(w), ground = walkGround(w.map, defs), start = arrival(w.map, defs, ground);
      assert.ok(stops.some(s => s.choices.some(c => validateCommand(w, c.command).ok)), id);
      for (const s of stops) {
        assert.ok(s.title && s.place && s.choices.length, id);
        try {
          const target = arrangeMeeting(w, defs, s, ground);
          assert.ok(target, id + ' ' + s.place);
          const h = happenings(w, defs).find(a => a.scene === 'meeting');
          assert.ok(h, id + ' ' + s.place);
          assert.ok(h.guests.length >= s.named.length, 'the people of the matter come with their likenesses');
          if (s.named[0]) assert.deepEqual(h.guests[0], figureStyle(w.seed, mannersOf(w), portraitSubject(w, s.named[0])),
            'the first speaker uses the campaign seed and the portrait model');
          const { x, z, faceX, faceZ } = target;
          assert.ok(Math.abs(Math.hypot(x - faceX, z - faceZ) - .24) < .001);
          assert.ok(ground.route([start.x, start.z], [x, z]), id);
        } finally { meetAt(null); }
      }
      assert.equal(stateHash(w), before, id);
    }
  }
});

test('one visit reveals testimony and permits an answer in person even after a reload', () => {
  const w = startCampaign('cosa-218', { era: 1 });
  const first = roundStops(w)[0];
  assert.equal(first.choices[0].command.way, 'go');
  assert.equal(gathering(w, getBuildings(w), first).people[1], 'child');
  assert.equal(command(w, first.choices[0].command).ok, true);
  assert.equal(freeParts(w), 3);
  assert.ok(roundStops(w)[0].notes.length);
  assert.equal(command(w, roundStops(w)[0].choices[0].command).ok, true);
  assert.ok(!roundStops(w).some(s => s.id === first.id));
  assert.equal(freeParts(w), 3);
  advance(w, 1);
  const chest = roundStops(w).find(s => s.where === 'granary');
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
  const w = startCampaign('cosa-218', { era: 1 }), first = roundStops(w)[0];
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
