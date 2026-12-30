import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, command, exportReplay, playReplay, validateWorld, stateHash, loadWorld, saveWorld } from '../src/sim.js';
import { startCampaign } from '../src/new-campaign.js';
import { DAY_SHARE } from '../src/roman-day.js';
import { partName, booked, completed, elapsedOrder, phaseAt, solarPhase } from '../src/business-clock.js';
import { freeParts, book, PARTS } from '../src/polity/desk.js';
import { entry } from '../src/polity/entries.js';
import { you } from '../src/polity/state.js';
import { hearingView } from '../src/polity/hearing.js';
import { hearingList } from '../src/polity/local-testimony.js';
import { petitionOrder } from '../src/petition-ui.js';

test('civic parts map monotonically into daylight and leave a night before tomorrow', () => {
  for (let i=0; i<=4; i++) {
    assert.equal(completed(phaseAt(i)), i);
    assert.equal(partName(phaseAt(i)), PARTS[i] ?? 'Night');
    if (i) assert.equal(completed(phaseAt(i)-.00001), i-1);
  }
  assert.equal(phaseAt(4), DAY_SHARE);
  let sky = 0;
  for (let i = 0; i < 1000; i++) {
    const value = solarPhase(i/1000);
    assert.ok(value > sky && value < 1);
    sky = value;
  }
});

test('the same day is spent once, even across a hearing, passive hours, orders, saving and replay', () => {
  const w = startCampaign('sinope-45');
  assert.equal(command(w,{type:'polity.hearing',kind:hearingList(w)[0],act:'first',revision:2}).ok, true);
  assert.equal(booked(w), 1);
  assert.equal(elapsedOrder(w, phaseAt(1)), null);
  const passage = elapsedOrder(w, phaseAt(3));
  assert.ok(entry(w, 'order:' + passage.type));
  assert.equal(command(w,passage).ok, true);
  assert.equal(freeParts(w),1);
  assert.equal(command(w,passage).ok,false);
  assert.equal(command(w,{...passage, through:5}).ok,false);
  const inspect = hearingView(w).choices.find(a=>a.id==='inspect');
  assert.equal(command(w,inspect.command).ok,true);
  assert.equal(booked(w),4);
  assert.equal(freeParts(w),0);
  assert.equal(command(w,hearingView(w).choices[0].command).code,'NO_TIME');
  assert.equal(hearingView(w).stage,'plea');
  const restored = loadWorld(saveWorld(w));
  assert.equal(booked(restored),4);
  advance(w,1);
  assert.equal(booked(w),0);
  assert.equal(command(w,hearingView(w).choices[0].command).ok,true);
  assert.equal(booked(w),1);
  validateWorld(w);
  assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});

test('a later appointment sets the earliest hour of that date and never spends today', () => {
  const w = startCampaign('sicily-agyrium');
  book(w,you(w),w.day+1,2,'polity.inspect');
  assert.equal(booked(w),0);
  advance(w,1);
  assert.equal(booked(w),2);
  assert.equal(partName(phaseAt(booked(w))),'Afternoon');
  assert.equal(elapsedOrder(w, .33),null);
});

test('a registered petition has one order through the desk and the atrium', () => {
  const k = { id:'case-3', data:{ decision:'abc' }, state:'waiting' };
  const w = {constitution:{}, desk:{cases:[k]}};
  assert.deepEqual(petitionOrder(w,'abc','yes'), {type:'polity.case',case:'case-3',person:'',way:'decide',option:'yes'});
  assert.deepEqual(petitionOrder({},'abc','yes'), {type:'decide',id:'abc',choice:'yes'});
});
