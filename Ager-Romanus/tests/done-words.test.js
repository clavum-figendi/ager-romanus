import test from 'node:test'; import assert from 'node:assert/strict';
import { doneWords } from '../src/done-words.js'; import { answerHTML } from '../src/answer-ui.js'; import { shut } from '../src/ask-instead.js'; import { brokerPanel } from '../src/civic-ui.js'; import { animalsPanel } from '../src/settlement-world-ui.js'; import { neighboursPanel } from '../src/gate-ui.js'; import { validateCommand } from '../src/sim.js'; import { startCampaign } from '../tools/start-campaign.mjs';

test('an accepted order is confirmed in words of its own, or in those that stood on its button', () => {
  const w = startCampaign('cosa-218');
  assert.equal(doneWords(w, { type: 'tax', rate: 7 }), 'The tax stands at 7 in the hundred.');
  assert.equal(doneWords(w, { type: 'settlement.exports', enabled: false }), 'The surplus stays in the town.');
  assert.match(doneWords(w, { type: 'build', building: 'well', tile: 0 }), /: work begins\.$/);
  assert.equal(doneWords(w, { type: 'society.landSale', estate: 3, buyer: 'g3', offer: 120 }), `${w.estates[3].name} belongs to your family.`);
  assert.equal(doneWords(w, { type: 'polity.unheard' }, 'Leave it to Philo'), 'Done: leave it to Philo.'); assert.equal(doneWords(w, { type: 'polity.unheard' }), 'Done.');
  for (const c of [{ type: 'furrow', estate: 0 }, { type: 'field', estate: 999 }, { type: 'society.lease', estate: 2 }, { type: 'logistics.crop', estate: 1, crop: 'barley' }, { type: 'logistics.purchaseProduct', estate: 1 }, { type: 'logistics.extract', tile: 0, workers: 4 }, { type: 'construction.set', tile: 0, priority: 3, crew: 0 }, { type: 'realm.garrison', size: 0 }]) assert.doesNotMatch(doneWords(w, c), /undefined|NaN|\[object/);
});
test('an answer without a deed has no line of its own for it', () => {
  const w = startCampaign('cosa-218'), a = { title: 'Set down for another day', did: '', said: 'Today is full.', name: '', heard: '', price: '', vote: null };
  assert.doesNotMatch(answerHTML(w, a), /said-did/); assert.match(answerHTML(w, { ...a, did: 'You ask him' }), /said-did">You ask him\.</);
});
test('a button that the town would refuse is shut with its reason, and only such a button', () => {
  const w = startCampaign('harbor'), mules = { type: 'settlement.mules', count: 5 }, verdict = validateCommand(w, mules); assert.equal(verdict.ok, false);
  assert.match(shut(w, mules), /^disabled title=".+"$/); assert.equal(shut(w, mules, 'Another reason.'), 'disabled title="Another reason."');
  assert.match(animalsPanel(w), /data-action="buy-mules" disabled title="/);
  const free = startCampaign('cosa-218', { constitution: false }); assert.match(animalsPanel(free), /data-action="buy-mules" >/); assert.match(neighboursPanel(free), /data-diplomacy="gift" data-neighbor="0" >/);
  // Whatever is open among the bargains and the neighbours' buttons, the town would accept.
  for (const town of [w, free]) { for (const [, seller, off] of brokerPanel(town).matchAll(/data-action="bid" data-seller="(\d)" data-off="(\d+)" >/g)) assert.ok(validateCommand(town, { type: 'civic.bid', neighbor: +seller, discount: +off }).ok); for (const [, action, id] of neighboursPanel(town).matchAll(/data-diplomacy="(\w+)" data-neighbor="(\d)" >/g)) assert.ok(validateCommand(town, { type: 'diplomacy', neighbor: +id, action }).ok); }
});
