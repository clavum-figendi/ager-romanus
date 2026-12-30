import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { advance, command, validateWorld } from '../src/sim.js';
import { CONCERNS, SHARED, choicesFor, meeting, mindOf, passersBy } from '../src/polity/walkabout.js';
import { nextPoll } from '../src/polity/government.js';
import { INTERESTS, tie } from '../src/polity/people.js';
import { HOUSE, personOf } from '../src/polity/state.js';
import { inquestView } from '../src/polity/inquest.js';
import { rulings } from '../src/grain-case.js';

const before = () => { const w = startCampaign('cosa-218', { seed: 240, era: 1 }); while (nextPoll(w).day - w.day > 120) advance(w); return w; };
const round = (w, say) => ({ type: 'polity.walk', office: nextPoll(w).office, met: passersBy(w).map(p => ({ person: p.id, whispered: false, ...say(p) })) });
const own = p => Object.hasOwn(CONCERNS, p.interest) ? p.interest : 'landed';

test('every part of a town has something on its mind', () => { for (const k of Object.keys(INTERESTS)) assert.ok(CONCERNS[k], k); });
test('six come up, the same for everybody who looks, each with his own name and his own trouble among the choices', () => {
  const w = before(), held = JSON.stringify(w), list = passersBy(w); assert.equal(list.length, 6); assert.deepEqual(passersBy(w).map(p => p.id), list.map(p => p.id)); assert.ok(list.every(p => p.household !== HOUSE));
  for (const p of list) { const { names, words } = choicesFor(w, p); assert.equal(names.length, 4); assert.equal(new Set(names.map(n => n.name)).size, 4); assert.ok(names.includes(p)); assert.equal(words.length, 3); assert.ok(words.includes(own(p))); }
  assert.equal(JSON.stringify(w), held, 'looking changes nothing');
});
test('the right name and the right word win people, the wrong name loses them, a whisper is worth less', () => {
  const w = before(), p = passersBy(w)[0], good = meeting(w, p, { named: p.id, word: own(p) }), whispered = meeting(w, p, { named: p.id, word: own(p), whispered: true }), wrong = meeting(w, p, { named: 'x', word: own(p) }); assert.ok(good.gain > whispered.gain && whispered.gain > 0 && wrong.gain < 0);
  const known = before(), mistaken = before(), ties = passersBy(known).map(q => [q.id, tie(q, HOUSE)]);
  assert.ok(command(known, round(known, q => ({ named: q.id, word: own(q) }))).ok); assert.ok(command(mistaken, round(mistaken, q => ({ named: choicesFor(mistaken, q).names.find(n => n.id !== q.id).id, word: own(q) }))).ok);
  for (const [id, was] of ties) { assert.ok(tie(personOf(known, id), HOUSE) > was); assert.ok(tie(personOf(mistaken, id), HOUSE) < was); } validateWorld(known); validateWorld(mistaken);
});
test('it takes a part of the day, once a day, near a vote, and only those who are there', () => {
  const w = before(), c = round(w, p => ({ named: p.id, word: own(p) })), early = startCampaign('cosa-218', { seed: 240, era: 1 });
  assert.equal(command(early, round(early, p => ({ named: p.id, word: own(p) }))).ok, false, 'too early'); assert.equal(command(w, { ...c, met: [{ ...c.met[0], person: 'p999' }] }).ok, false); assert.equal(command(w, { ...c, met: [c.met[0], c.met[0]] }).ok, false);
  const free = w.agenda.length; assert.ok(command(w, c).ok); assert.equal(w.agenda.length, free + 1); assert.equal(command(w, c).ok, false, 'once a day'); advance(w); validateWorld(w);
});
test('whoever had something to do with you wants to be asked about that, and the old question still pleases', () => {
  const w = before(), p = passersBy(w)[0];
  assert.equal(mindOf(w, p).key, own(p));
  // A sale that you looked into, and rightly: whoever wrote it down remembers it.
  const { file, parties } = inquestView(w), c = { type: 'polity.inquest', file: 0, act: 'judge', index: file.cause, amount: file.size * 16, ruling: Object.keys(rulings[file.cause])[0] };
  w.journal.push({ day: w.day - 3, command: c }); const clerk = personOf(w, parties.clerk), mind = mindOf(w, clerk); assert.equal(mind.key, 'sale'); assert.equal(mind.ask, SHARED.sale[0]); assert.equal(mind.said, SHARED.sale[1].clerk);
  const { words } = choicesFor(w, clerk); assert.ok(words.includes('sale') && !words.includes(own(clerk)) && new Set(words).size === 3);
  for (const word of ['sale', own(clerk)]) assert.ok(meeting(w, clerk, { named: clerk.id, word }).minded, word); assert.ok(!meeting(w, clerk, { named: clerk.id, word: 'quarrel' }).minded);
  w.journal.at(-1).day = w.day - 400; assert.equal(mindOf(w, clerk).key, own(clerk), 'after a year it is forgotten');
});
