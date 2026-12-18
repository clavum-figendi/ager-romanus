import test from 'node:test';
import assert from 'node:assert/strict';
import {comitiaCount,standingLine,declaration,votingManner,lastPoll} from '../src/election-day.js';
import {comitiaPanel,comitiaSteps} from '../src/election-day-ui.js';

const ballot = (actor, people, landowners, priests, own) => ({ actor, votes: people + landowners + priests + own, factions: { people, landowners, priests } });
function town(ballots, { house = true, day = 355 } = {}) {
  const sorted = [...ballots].sort((a, b) => b.votes - a.votes);
  return {
    startYearBCE: 240, day: day + 2,
    society: {
      player: 'aelia', primaryOffice: 'magistrate', offices: [{ id: 'magistrate', name: 'Colonial magistrate' }],
      actors: [['aelia', 'Aulus Aelius Secundus'], ['naevia', 'Lucius Naevius'], ['lucilia', 'Publius Lucilius'], ['cartilia', 'Gaius Cartilius']].map(([id, name]) => ({ id, name })),
      elections: [{ day, office: 'magistrate', winner: sorted[0].actor, ballots: sorted }]
    },
    settlement: house ? { realm: { house: { members: [{ id: 0, name: 'Marcus Aelius Secundus', sex: 'm', born: -14400, tie: 'head', served: true, terms: 0 }], head: 0, candidate: -1, last: 0, alliances: [] } } } : undefined
  };
}
const close = [ballot('aelia', 84, 264, 110, 55), ballot('naevia', 86, 324, 129, 61), ballot('lucilia', 151, 159, 118, 62), ballot('cartilia', 166, 105, 81, 37)];

test('no poll, no count', () => {
  assert.equal(comitiaCount({ society: { elections: [], offices: [], actors: [] } }), null);
  assert.equal(lastPoll({}), null);
  assert.match(comitiaPanel({ society: { elections: [], offices: [], actors: [] } }, 0), /No vote has been held/);
});
test('the count adds up to the recorded poll and never changes its result', () => {
  const w = town(close), before = JSON.stringify(w), c = comitiaCount(w);
  assert.equal(JSON.stringify(w), before, 'reading the count leaves the world untouched');
  assert.equal(c.steps.length, 4);
  assert.deepEqual([...c.steps.map(s => s.id)].sort(), ['landowners', 'own', 'people', 'priests']);
  for (const cand of c.candidates) {
    assert.equal(c.steps.at(-1).totals[cand.actor], cand.total, 'the last step shows the recorded votes');
    assert.equal(Object.values(cand.parts).reduce((a, b) => a + b, 0), cand.total);
  }
  assert.deepEqual(c.final, ['naevia', 'aelia', 'lucilia', 'cartilia']);
  assert.deepEqual(c.elected, ['naevia', 'aelia']);
  assert.equal(c.standing, 'colleague'); assert.equal(c.place, 2); assert.equal(c.margin, 513 - 490);
  assert.equal(c.steps.at(-1).ranking.join(), c.final.join());
  assert.deepEqual(comitiaCount(w), c, 'the reading is deterministic');
});
test('the group that separates the candidates most is read last, so the result stays open', () => {
  const c = comitiaCount(town(close));
  assert.equal(c.steps.at(-1).id, 'landowners');
  assert.equal(c.steps[0].id, 'own');
  // Before the landed families are read the player's house is outside both seats.
  assert.ok(c.steps[2].ranking.indexOf('aelia') >= 2);
  assert.match(standingLine(c, 2), /needs \d+ more to take a seat/);
  assert.match(standingLine(c, 0), /leads|level/);
});
test('the three outcomes for the house are told apart', () => {
  const first = comitiaCount(town([ballot('aelia', 111, 285, 129, 67), ballot('naevia', 84, 315, 128, 28), ballot('lucilia', 148, 159, 116, 56)]));
  assert.equal(first.standing, 'first'); assert.match(declaration(first).verdict, /first place/);
  assert.match(declaration(first).text, /Marcus Aelius Secundus and Lucius Naevius are declared elected/);
  const out = comitiaCount(town([ballot('aelia', 40, 100, 60, 10), ...close.slice(1)]));
  assert.equal(out.standing, 'defeated'); assert.ok(out.margin < 0); assert.match(declaration(out).verdict, /out of office/);
  const single = comitiaCount(town(close, { house: false }));
  assert.equal(single.seats, 1); assert.deepEqual(single.elected, ['naevia']); assert.equal(single.standing, 'defeated');
  assert.equal(single.candidates.find(x => x.you).name, 'Aulus Aelius Secundus', 'without a house the actor stands in his own name');
});
test('votes are given aloud before the ballot law of 139 BCE and on tablets after it', () => {
  assert.equal(votingManner(240), 'voice'); assert.equal(votingManner(140), 'voice');
  assert.equal(votingManner(139), 'tablet'); assert.equal(votingManner(44), 'tablet');
  assert.equal(comitiaCount(town(close)).yearBCE, 240);
  assert.equal(comitiaCount(town(close, { day: 361 })).yearBCE, 239);
  assert.match(comitiaPanel(town(close), 0), /aloud to a teller/);
  assert.match(comitiaPanel({ ...town(close), startYearBCE: 118 }, 0), /waxed tablet/);
});
test('the panel walks from the assembly to the declaration and escapes names', () => {
  const w = town(close); w.society.actors[1].name = 'Lucius <b>Naevius</b>';
  assert.equal(comitiaSteps(w), 5);
  const start = comitiaPanel(w, 0), mid = comitiaPanel(w, 2), end = comitiaPanel(w, 5);
  assert.match(start, /Begin the reading/); assert.ok(!start.includes('comitia-verdict'));
  assert.match(mid, /Read the next group/); assert.equal((mid.match(/class="new"/g) ?? []).length, 4, 'one growing segment per candidate');
  assert.match(comitiaPanel(w, 4), /Hear the declaration/);
  assert.match(end, /comitia-verdict colleague/); assert.match(end, /Leave the voting ground/); assert.ok(!end.includes('comitia-next'));
  assert.equal((end.match(/comitia-row [^"]*elected/g) ?? []).length, 2);
  for (const html of [start, mid, end]) { assert.ok(!html.includes('<b>Naevius')); assert.ok(html.includes('&lt;b&gt;Naevius')); }
  assert.match(end, /lex Gabinia of 139 BCE/);
});
