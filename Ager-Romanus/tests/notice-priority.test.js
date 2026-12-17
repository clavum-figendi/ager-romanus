import test from 'node:test';
import assert from 'node:assert/strict';
import * as news from '../src/town-feedback.js';

const routine = { id: 4, title: 'Maintenance deferred', severity: 'significant', day: 65 };
const alarm = { id: 3, title: 'Flood', severity: 'urgent', day: 62 };
const gain = { id: 2, title: 'Marsh drained', severity: 'info', category: 'construction', day: 60 };
const request = { id: 1, title: 'The levy', text: 'Send men', severity: 'significant', day: 10 };
const town = { day: 65, events: [routine, alarm, gain, request], decisions: [{ title: request.title, text: request.text, expires: 100 }], petitionHistory: {} };

test('critical news leads, live petitions survive the cutoff and opportunities precede routine notices', () => {
  const before = structuredClone(town);
  assert.deepEqual(news.feedReports(town).map(e => e.id), [3, 1, 2, 4]);
  assert.equal(news.headline([routine, gain, request], () => true, town), request);
  assert.equal(news.headline([routine, request, alarm], () => true, town), alarm);
  assert.equal(news.priority(town, { ...gain, category: 'agriculture', title: 'Harvest gathered', severity: 'significant' }), 'routine');
  assert.deepEqual(town, before);
});

test('an unillustrated info opportunity cannot suppress a significant routine headline', () => {
  assert.equal(news.headline([gain, routine], () => false, town), routine);
  assert.equal(news.headline([routine, gain], () => false, town), routine);
  assert.equal(news.headline([routine, gain], ev => ev === gain, town), gain);
  assert.equal(news.headline([gain], () => false, town), gain);
});

test('repeated petitions do not reactivate old reports; only an open decision routes to council', () => {
  const latest = { ...request, id: 8, day: 65 };
  const w = { ...town, events: [latest, ...town.events], petitionHistory: { levy: 65 }, decisions: [{ ...town.decisions[0], kind: 'levy' }] };
  assert.equal(news.priority(w, latest), 'decision');
  assert.equal(news.priority(w, request), 'routine');
  assert.equal(news.priority({ ...w, decisions: [] }, latest), 'routine');
  assert.deepEqual(news.feedReports({...w, decisions: []}).map(e => e.id), [3, 2, 8, 4]);
});
