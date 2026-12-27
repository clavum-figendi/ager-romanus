// Every answer is answered, and every visit shows something. The words are looked up as the desk looks them up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { advance, command, loadWorld, saveWorld, validateCommand } from '../src/sim.js';
import { MATTERS } from '../src/polity/matters.js';
import { REALM_PETITIONS } from '../src/realm.js';
import { WORLD_PETITIONS } from '../src/settlement-world.js';
import { PEER_PETITIONS } from '../src/peers.js';
import { LIVING_PETITIONS } from '../src/living.js';
import { STORY_PETITIONS } from '../src/settlement-story.js';
import { DOCKET } from '../src/docket.js';
import { CALLERS } from '../src/polity/callers.js';
import { TOWN_MATTERS } from '../src/polity/matters-town.js';
import { SAID, TOLD } from '../src/polity/said.js';
import { wordsFor } from '../src/polity/answers.js';
import { VIEWS } from '../src/polity/voices.js';
import { PURPOSES } from '../src/polity/purposes.js';
import * as desk from '../src/polity/desk.js';
import { you } from '../src/polity/state.js';

const cosa = seed => startCampaign('cosa-218', { seed, era: 1 }), PEOPLE = { cosa: cosa(3), kese: startCampaign('tarraco-218', { seed: 3 }), ostia: startCampaign('colony', { seed: 3 }) };
/** Whatever a caller or a town can be told: every scene, after every answer to the one before, whichever way it turned out. */
function* told() {
  for (const [kind, m] of Object.entries({ ...CALLERS, ...TOWN_MATTERS })) {
    const w = PEOPLE[kind.split('-')[0]] ?? PEOPLE.cosa, man = w.people.find(p => p.sex === 'm' && p.roles.includes('broker')).id, at = (stage, was, good) => { try { return m.options(w, { data: { stage, was, man, good } }); } catch { return []; } }, first = at(0, null, 0);
    for (const o of first) yield [kind, 0, o]; for (let stage = 1; stage < 4; stage++) for (const was of first.map(o => o.id)) for (const good of [0, 1]) for (const o of at(stage, was, good)) yield [kind, stage, o];
  }
}
test('no choice in any matter is without an answer of its own', () => {
  const missing = [], check = (where, words) => { if (!words) missing.push(where); };
  for (const [kind, m] of Object.entries(MATTERS)) if (!m.tale) for (const [i, s] of (m.steps ?? [m]).entries()) if (Array.isArray(s.options)) for (const o of s.options) check(`${kind}/${i}/${o.id}`, wordsFor(kind, i, o.id, { text: m.afterwards ? o.text : '' }));
  for (const [kind, stage, o] of told()) check(`${kind}/${stage}/${o.id}`, wordsFor(kind, stage, o.id, { text: o.text }));
  for (const T of [REALM_PETITIONS, WORLD_PETITIONS, PEER_PETITIONS]) for (const [kind, p] of Object.entries(T)) for (const o of p.choices) check(`petition/${kind}/${o.id}`, wordsFor('petition', 0, o.id, { petition: kind }));
  for (const T of [LIVING_PETITIONS, STORY_PETITIONS]) for (const [kind, ids] of Object.entries(T)) for (const id of ids) check(`petition/${kind}/${id}`, wordsFor('petition', 0, id, { petition: kind }));
  for (const site of [...Object.keys(DOCKET), 'camp', 'survey', 'granary']) for (const step of [1, 2]) for (const side of ['people', 'council']) check(`street/${site}/${step}/${side}`, wordsFor('street', step, side, { site, side }));
  assert.deepEqual(missing, []);
});
test('no two answers say the same, and none repeats what was chosen', () => {
  const all = [...Object.entries(SAID), ...Object.entries(TOLD)], seen = new Map();
  for (const [k, text] of all) { assert.ok(!seen.has(text), `${k} and ${seen.get(text)}`); seen.set(text, k); assert.ok(text.length > 12 && text.length < 260, `${k}: ${text.length}`); }
  for (const id of Object.keys(PURPOSES)) assert.equal(VIEWS[id]?.length, 3, `a voice for, a voice against and a wish: ${id}`);
});
test('every word before a vote and every greeting is answered', () => {
  const w = cosa(11); let asked = 0; const says = c => { if (!validateCommand(w, c).ok) return; const mark = w.constitution.nextAnswer; assert.ok(command(w, c).ok); if (w.agenda.some(a => a.order)) { w.agenda = []; return; } asked++; assert.ok(w.constitution.answers.some(a => a.id >= mark && a.said.length > 12 && a.name), JSON.stringify(c)); };
  for (let d = 0; d < 200; d++) {
    if (d % 6 === 0) {
      const free = () => { w.agenda = w.agenda.filter(a => a.day !== w.day); }, purpose = Object.keys(PURPOSES)[d / 6 % 28 | 0], terms = { purpose, budget: 40, limit: 0, fund: 'public' };
      free(); says({ type: 'polity.propose', ...terms }); free(); for (const p of w.people.slice(d % 30, d % 30 + 3)) { free(); says({ type: 'polity.ask', ...terms, person: p.id }); }
      const m = w.constitution.motions.at(-1), town = w.people.filter(p => p.where === 'town' && p.id !== you(w));
      for (const [i, how] of ['reason', 'promise', 'gift', 'favour'].entries()) { const p = town[(d + i * 7) % town.length]; free(); if (m) says({ type: 'polity.persuade', motion: m.id, person: p.id, how, against: i % 2 === 1 }); free(); says({ type: 'polity.canvass', person: town[(d + 3 + i * 5) % town.length].id, office: 'chief-magistrate', how: how === 'reason' ? 'greet' : how }); }
    }
    advance(w, 1);
  }
  assert.ok(asked > 100, `${asked} words were spoken`); loadWorld(saveWorld(w));
});
test('a visit always adds something, and nothing is charged for one that would not', () => {
  let visits = 0, refused = 0;
  for (const w of [cosa(5), startCampaign('tarraco-218', { seed: 9 }), startCampaign('colony', { seed: 9 }), startCampaign('narbo-118', { seed: 9 })]) for (let d = 0; d < 700; d++) {
    for (const c of desk.openCases(w)) if (!c.seen) {
      w.agenda = []; const go = { type: 'polity.case', case: c.id, way: 'go', option: '', person: '' }, r = validateCommand(w, go), worth = desk.worthGoing(w, c); if (!worth) { refused++; assert.ok(!r.ok, `${c.kind} charges for nothing`); continue; }
      if (!r.ok) continue; assert.ok(command(w, go).ok); visits++; assert.ok(desk.seenByYou(w, c).length, `${c.kind}/${c.data.kind ?? c.step} shows nothing`);
    }
    advance(w, 1);
  }
  assert.ok(visits > 150, `${visits} visits, ${refused} not offered`);
});
test('whoever can be answered only on the spot can be visited', () => {
  for (const [kind, m] of Object.entries(MATTERS)) if (!m.tale && !m.steps && Array.isArray(m.options) && m.options.some(o => o.present)) {
    const w = PEOPLE.cosa, c = { id: 'case-x', kind, step: 0, data: { man: w.people[20].id, who: w.people[21].id }, facts: [], seen: false, witnesses: [], petitioner: null, state: 'open' }; let worth; try { worth = desk.worthGoing(w, c); } catch { continue; } assert.ok(worth, kind);
  }
});
