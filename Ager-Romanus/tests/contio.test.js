// The speech in the forum: what may be said comes from the town, a false tally is thrown back, the voice tires, and a
// promise is held against the speaker half a year later.
import assert from 'node:assert/strict';
import test from 'node:test';
import { startCampaign, scenarios } from '../tools/start-campaign.mjs';
import { advance, command, saveWorld, loadWorld, stateHash, playReplay, exportReplay, validateWorld } from '../src/sim.js';
import { SPEECH_ORDER, PARTS, linesFor, weighSpeech, chargeFor, tallies, pledgeRunning, speechIssue, PLEDGE_DAYS } from '../src/contio.js';

const speak = (w, extra = {}) => command(w, { type: SPEECH_ORDER, lines: '00000', voices: '00112', heard: '99999', ...extra });

test('every town gives three lines in each part, and a charge to answer', () => {
  for (const id of scenarios) {
    const w = startCampaign(id);
    for (let part = 0; part < PARTS.length; part++) {
      const lines = linesFor(w, part, '0'.repeat(part));
      assert.equal(lines.length, 3, id);
      for (const l of lines) { assert.ok(l.title && l.say.length > 40); assert.equal(l.effect.length, 3); assert.doesNotMatch(l.say, /undefined|NaN/); }
    }
    assert.doesNotMatch(chargeFor(w, '00').text, /undefined|NaN/);
    assert.ok(tallies(w).rival);
  }
});

test('a boast the tallies do not bear out is thrown back at the speaker', () => {
  const w = startCampaign('colony');
  const works = linesFor(w, 1)[1];
  assert.ok(works.boast, 'nothing has been built on the first day');
  assert.match(chargeFor(w, '01').text, /built for you/);
  const caught = weighSpeech(w, { lines: '01010', voices: '00112', heard: '99999' }), honest = weighSpeech(w, { lines: '01000', voices: '00112', heard: '99999' });
  const sum = r => r.total.reduce((a, b) => a + b);
  assert.ok(sum(honest) > sum(caught), 'granting it beats calling for tablets that prove him wrong');
});

test('the right voice in the right part, and a throat that gives out', () => {
  const w = startCampaign('colony'), of = c => weighSpeech(w, { lines: '00000', heard: '99999', ...c });
  const sum = r => r.total.reduce((a, b) => a + b);
  assert.ok(sum(of({ voices: '00112' })) > sum(of({ voices: '22222' })));
  assert.ok(of({ voices: '22222' }).parts.at(-1).hoarse);
  assert.ok(sum(of({ voices: '00112' })) > sum(of({ voices: '00112', heard: '22222' })), 'half-heard words are worth less');
});

test('a speech is heard once a season, survives a save and a replay, and the promise comes due', () => {
  const w = startCampaign('colony');
  assert.equal(speechIssue(w), '');
  assert.equal(speak(w).ok, true);
  assert.equal(speak(w).ok, false);
  assert.equal(pledgeRunning(w).key, 'bread');
  const back = loadWorld(saveWorld(w));
  assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
  for (const x of [w, back]) { advance(x, PLEDGE_DAYS); validateWorld(x); }
  assert.equal(stateHash(back), stateHash(w));
  assert.ok(w.events.some(e => /You kept your word|He promised us/.test(e.title)));
  assert.equal(pledgeRunning(w), null);
});

test('malformed speeches are refused', () => {
  const w = startCampaign('colony');
  for (const c of [{ lines: '0000' }, { voices: '00300' }, { heard: 'abcde' }, { lines: 0 }]) assert.equal(speak(w, c).ok, false);
});
