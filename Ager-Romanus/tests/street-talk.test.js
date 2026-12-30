// What is said in the street (src/street-talk.js): nothing before its time, sayings with their place, no gap left open, and the record untouched.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXCHANGES, GREEK_SAYINGS, REMARKS, SAYINGS, everyLine, exchange, placeKind, remark, saying, talkOf } from '../src/street-talk.js';
import { StreetVoices } from '../src/street-voices.js';
import { advance, stateHash } from '../src/sim.js';
import { FASTI } from '../src/fasti.js';
import { scenarios, startCampaign } from '../tools/start-campaign.mjs';

test('sayings stand in Latin or Greek with an author, and a poet’s line waits for the poet', () => {
  for (const [text, own, source] of SAYINGS) { assert.match(own, /^[A-Za-z,.:;?! ]+$/, text); assert.match(source, /^[A-Z]/); }
  for (const [text, own] of GREEK_SAYINGS) assert.match(own, /[\u0370-\u03ff\u1f00-\u1fff]/u, text);
  const may = (text, year) => SAYINGS.find(s => s[0].startsWith(text))[3]({ year, season: 'Summer' });
  assert.ok(!may('I am a man', 164) && may('I am a man', 163)); assert.ok(!may('The Roman wins', 217) && may('The Roman wins', 200)); assert.ok(!may('Even a single hair', 48) && may('Even a single hair', 45));
});
test('news is told in its year and not before or long after', () => {
  const told = (text, year) => EXCHANGES.find(x => x.lines[0].startsWith(text)).when({ year });
  for (const [text, first, late] of [['An ox has spoken', 192, 180], ['In the cattle market an ox', 218, 200], ['There is a sundial', 262, 160], ['At Rome they have a Greek', 219, 150], ['The Lyre', 45, 40]]) { assert.ok(!told(text, first + 1), text); assert.ok(told(text, first), text); assert.ok(!told(text, late), text); }
  const man = (text, year) => REMARKS.find(r => r[2].startsWith(text))[0]({ year }); assert.ok(man('I was at Cannae', 210) && !man('I was at Cannae', 217)); assert.ok(man('I saw King Perseus', 167) && !man('I saw King Perseus', 168));
});
test('in every town somebody has something to say, whole, short, and the same if asked again on the same day', () => {
  for (const id of scenarios) {
    const w = startCampaign(id, { seed: 11 }), before = stateHash(w), talk = talkOf(w), heard = new Set();
    for (let i = 0; i < 60; i++) {
      const who = { id: i * 13, woman: i % 2 === 1, nth: i % 4, at: [null, 'site', 'well', 'harbour'][i % 4], tongue: talk.greek ? 'greek' : 'latin' }, said = remark(w, talk, who); heard.add(said.text); assert.deepEqual(remark(w, talk, who), said);
      assert.doesNotMatch(said.text, /[{}]|undefined|null/); if (talk.greek && said.own) assert.ok(said.greek, `${id}: ${said.text}`);
      const pair = exchange(w, talk, { women: [i % 3 === 0, i % 3 === 0], key: i }); assert.ok(pair.lines.length >= 2 && pair.lines.every(l => l && !/[{}]|undefined/.test(l)), id);
    }
    assert.ok(heard.size > 17, `${id}: ${heard.size}`); assert.equal(stateHash(w), before);
  }
});
test('the talk follows the price, the feast, the vote and the consuls', () => {
  const w = startCampaign('cosa-218', { seed: 4 }), talk = talkOf(w); assert.deepEqual(talk.nowConsuls, FASTI[talk.year].slice(0, 2).map(n => n.replace(/ [IVX]+$/, '')));
  const all = c => { const s = new Set(); for (let i = 0; i < 500; i++) s.add(remark(w, c, { id: i, woman: i % 2 === 1 }).text); return s; }, dear = all({ ...talk, price: 160 }), cheap = all({ ...talk, price: 70 });
  assert.ok(dear.has('Wheat costs more than it did at the last market. It is the same wheat.') && !cheap.has('Wheat costs more than it did at the last market. It is the same wheat.')); assert.ok(cheap.has('With wheat at this price I ought to have sown turnips.'));
  let feast = null; for (let i = 0; i < 380 && !feast; i++) { advance(w, 1); feast = talkOf(w).feastName; } assert.ok(feast, 'a feast comes round');
  assert.equal(placeKind({ type: 'tavern', progress: 40 }), 'site'); assert.equal(placeKind({ type: 'fountain', progress: 100 }), 'well'); assert.equal(placeKind(null), null);
});
test('every line is short enough to be read in passing, and a saying shows its own words once', () => {
  const lines = everyLine(); assert.ok(new Set(lines).size > 190); for (const l of lines) assert.ok(l.length <= 112, l);
  assert.equal((saying({ text: 'a <b>', own: 'x', source: 'y' }).match(/&lt;b&gt;/g) ?? []).length, 1); assert.doesNotMatch(saying({ text: 'a' }), /cite/);
});
test('two who stand together are heard in turn, and nobody while a page is open', () => {
  const made = () => ({ style: {}, classList: { toggle() {} }, setAttribute() {}, offsetWidth: 100, offsetHeight: 30, hidden: true, innerHTML: '' }); globalThis.document = { createElement: made };
  try {
    const w = startCampaign('cosa-218', { seed: 4 }), figure = (x, z, extra) => ({ kind: 'citizen', seed: x * 9, matrix: { elements: { 12: x, 13: 0, 14: z } }, ...extra }), a = figure(5, 5), b = figure(5.5, 5.2), far = figure(30, 30);
    const renderer = { width: 800, height: 600, activity: { actors: [far, a, b, figure(5.1, 5, { kind: 'cart' })] }, screenFor: () => ({ x: 400, y: 300, z: .5 }) }, voices = new StreetVoices({ appendChild: x => Object.assign(x, made()) }, { random: () => .5 });
    const at = { on: true, afoot: true, at: { x: 5, z: 5.4 } }; voices.tick(5, w, renderer, at); assert.deepEqual(voices.now.people, [a, b]); assert.ok(!voices.box.hidden); const { lines } = voices.now, seen = [];
    for (let t = 5; t < 60 && voices.now; t += .25) { voices.tick(t, w, renderer, at); if (voices.now && seen.at(-1) !== voices.box.innerHTML) seen.push(voices.box.innerHTML); } assert.equal(seen.length, lines.length); assert.ok(voices.box.hidden); assert.ok(voices.after > 5);
    voices.after = 0; voices.tick(70, w, renderer, at); assert.ok(voices.now); voices.tick(70.1, w, renderer, { ...at, on: false }); assert.equal(voices.now, null); voices.after = 0; voices.tick(80, w, renderer, { ...at, at: { x: 90, z: 90 } }); assert.equal(voices.now, null, 'nobody is near');
  } finally { delete globalThis.document; }
});
