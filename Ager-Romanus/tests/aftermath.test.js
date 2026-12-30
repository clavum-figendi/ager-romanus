// What becomes of a ruling, a bargain or a finding: somebody comes about it some weeks later, once, with a result that differs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { advance, command, exportReplay, loadWorld, playReplay, saveWorld, stateHash, validateWorld } from '../src/sim.js';
import { AFTERMATHS, aftermaths } from '../src/polity/aftermath.js';
import { PRIVATE_MATTERS } from '../src/polity/private-matters.js';
import { MATTERS } from '../src/polity/matters.js';
import { hearingList } from '../src/polity/local-testimony.js';
import { STORY_MATTERS, readied } from '../src/polity/matters-stories.js';
import { playedAs } from '../src/polity/played-as.js';
import { atHome, isYours, open, openCases, view } from '../src/polity/desk.js';
import { hearingView, ruled } from '../src/polity/hearing.js';
import { bargained, sealPhase, sealView } from '../src/polity/seal.js';
import { inquestView } from '../src/polity/inquest.js';
import { rulings } from '../src/grain-case.js';
import { FRESH, toldOf } from '../src/polity/tales.js';
import { HOUSE, personOf, purse, you } from '../src/polity/state.js';
import { owe, tie } from '../src/polity/people.js';
import { nextPoll } from '../src/polity/government.js';
import { outcome } from '../src/outcome.js';
import { sceneOf } from '../src/coram.js';

const cosa = (seed = 5) => startCampaign('cosa-218', { era: 1, seed });
const answer = (c, option) => ({ type: 'polity.case', case: c.id, way: 'decide', option, person: '' });
/** A lot that is the same in every run, for whoever plays by chance. */
const lots = seed => n => { seed = seed * 48271 % 2147483647; return seed % n; };
/** One day of somebody who answers everybody by chance: hearings, bargains and sales, and whatever waits on the desk. */
function live(w, lot, met) {
  for (const c of openCases(w).filter(c => isYours(w, c))) {
    met(c); const options = view(w, c)?.options.filter(o => !o.closed && !o.present) ?? []; if (options.length) command(w, answer(c, options[lot(options.length)].id));
  }
  const heard = hearingView(w)?.choices?.filter(x => x.command && !x.blocked) ?? []; if (heard.length) command(w, heard[lot(heard.length)].command);
  if (sealPhase(w)?.phase === 'offer') { const v = sealView(w), ways = [...(v?.clues ?? []).filter(x => !x.text), ...(v?.choices ?? [])].filter(x => !x.issue); if (ways.length) command(w, ways[lot(ways.length)].order); }
  const sale = inquestView(w); if (sale?.next < 4 && toldOf(w, 'missing-sack')) { const i = lot(4), r = Object.keys(rulings[i]); if (!lot(3) && sale.clues.size && sale.round === sale.next) command(w, { type: 'polity.inquest', file: sale.next, act: 'judge', index: i, amount: sale.file.size * 16, ruling: r[lot(r.length)] }); else command(w, { type: 'polity.inquest', file: sale.next, act: 'read', index: lot(4) }); }
  advance(w, 1);
}

test('something comes of what you ruled, bought and found, to your own door, each thing once, and new callers still come', () => {
  const kinds = new Set(), ends = new Map();
  for (const [scenario, era, seed] of [['cosa-218', 1, 3], ['narbo-118', 0, 8], ['sicily-agyrium', 0, 3], ['corinth-44', 0, 8]]) {
    const w = startCampaign(scenario, { era, seed }), lot = lots(seed), came = [], about = new Set(); let callers = 0;
    for (let d = 0; d < 1080; d++) live(w, lot, c => {
      if (c.opened !== w.day) return; if (Object.hasOwn(PRIVATE_MATTERS, c.kind)) callers++; if (!Object.hasOwn(AFTERMATHS, c.kind)) return;
      came.push(c); kinds.add(c.kind); assert.ok(atHome(c)); assert.ok(sceneOf(w, c), 'it can be heard face to face');
      const { title, text } = view(w, c); assert.ok(title && text && !/undefined|null|\[object/.test(title + text), text); assert.notEqual(personOf(w, c.data.man), undefined);
      const what = `${c.kind}/${c.data.about}/${c.data.man}/${c.data.debt}`; assert.ok(!about.has(what), 'nothing comes twice'); about.add(what);
    });
    for (const c of came) if (c.outcome?.option) { const { after, text } = view(w, c).options.find(o => o.id === c.outcome.option), key = `${c.kind}/${c.outcome.option}`; (ends.get(key) ?? ends.set(key, new Set()).get(key)).add(after ?? text); }
    assert.ok(came.length >= 5 && came.length <= 24, `${scenario}: ${came.length} in three years`); assert.ok(callers > came.length * .7, `${scenario}: ${callers} callers, ${came.length} aftermaths`);
    for (const [i, c] of came.entries()) for (const x of came.slice(i + 1)) assert.ok(x.kind !== c.kind || x.opened - c.opened >= FRESH, `${c.kind} was told twice within two years`);
    validateWorld(w); assert.equal(stateHash(loadWorld(saveWorld(w))), stateHash(w)); assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
  }
  assert.ok(kinds.size >= 9, `${kinds.size} kinds came`); assert.ok([...ends.values()].some(s => s.size > 1), 'the same answer does not always end in the same way');
});

test('every kind can be answered in every way, keeps how it fell out, and leaves a town that can be saved', () => {
  const base = cosa(); advance(base, 30); const [man, other] = base.people.filter(p => p.household !== HOUSE && p.where === 'town' && p.roles.includes('broker')).map(p => p.id); owe(base, man, you(base), 'support'); const debt = base.obligations.at(-1).id;
  const told = new Map();
  for (const kind of Object.keys(AFTERMATHS)) for (const turn of [0, 1, 2, 3]) for (const lot of [1, 2, 3, 4, 5, 6]) {
    // How it falls out goes by the number of the matter.
    const start = structuredClone(base); start.constitution.nextCase += lot; start.desk.cases.length = 0;
    open(start, kind, { man, other, about: 'Half a roof', turn, coins: 24, debt }, { report() {} });
    const [first] = openCases(start), page = view(start, first); assert.equal(page.options.length, 3, kind);
    for (const o of page.options) {
      assert.equal(o.text, '', `${kind}/${o.id} does not give away what comes of it`); const w = structuredClone(start), [c] = openCases(w), money = purse(w).wealth, r = command(w, answer(c, o.id));
      if (o.closed) { assert.equal(r.ok, false); continue; } assert.ok(r.ok, `${kind}/${o.id}: ${r.message}`); const after = view(w, c).options.find(x => x.id === o.id).after; assert.ok(after.length > 8 && !/undefined|null/.test(after), after);
      (told.get(`${kind}/${o.id}`) ?? told.set(`${kind}/${o.id}`, new Set()).get(`${kind}/${o.id}`)).add(after); if (o.family) assert.ok(purse(w).wealth !== money || after.includes('two days'), 'it is paid for');
      if (lot === 1) { validateWorld(w); assert.equal(stateHash(loadWorld(saveWorld(w))), stateHash(w)); }
    }
  }
  assert.equal(told.size, Object.keys(AFTERMATHS).length * 3); const both = [...told].filter(([, s]) => s.size > 1).map(([k]) => k); assert.ok(both.length >= 13, `two ends for ${both.length} answers: ${both}`);
});

test('before you answer you are told how likely each end is, and nothing that nobody can know', () => {
  const w = cosa(); advance(w, 30); const [man, other] = w.people.filter(p => p.household !== HOUSE && p.where === 'town' && p.roles.includes('broker')).map(p => p.id);
  w.desk.cases.length = 0; open(w, 'after-ham', { man, other, about: 'Half a roof', turn: 0, coins: 12, debt: null }, { report() {} }); const [c] = openCases(w), told = outcome(w, answer(c, 'take')); assert.ok(told.ok);
  const theirs = told.moves.find(m => m.key === `p:${other}`); assert.ok(!theirs || theirs.odds < 100, 'whether the other household smells it is not known beforehand'); assert.equal(c.data.well, undefined);
});

test('a debt that is paid is gone, and a voice that is promised counts at the next vote', () => {
  const w = cosa(); while (!nextPoll(w)) advance(w, 1); w.desk.cases.length = 0; const voice = w.people.find(p => p.household !== HOUSE && p.where === 'town' && p.roles.includes('broker') && !w.constitution.agreements[p.id]).id, silent = w.people.find(p => p.household !== HOUSE && p.where === 'town' && !p.roles.some(r => ['broker', 'council'].includes(r)))?.id;
  owe(w, voice, you(w), 'support'); const debt = w.obligations.at(-1); open(w, 'after-debt', { man: voice, other: null, about: '', turn: 0, coins: 12, debt: debt.id }, { report() {} });
  if (silent) { const v = structuredClone(w); openCases(v)[0].data.man = silent; assert.equal(view(v, openCases(v)[0]).options.find(o => o.id === 'voice').closed, true, 'nobody listens to him'); }
  assert.ok(command(w, answer(openCases(w)[0], 'voice')).ok); assert.equal(debt.settled ?? w.obligations.find(o => o.id === debt.id).settled, w.day); assert.ok(w.constitution.agreements[voice]); assert.match(view(w, w.desk.cases.at(-1)).options.find(o => o.id === 'voice').after, /gives you a hand on it/);
});

test('who was wronged comes about that, who was reconciled asks to a wedding, and nobody comes at once', () => {
  const w = cosa(); advance(w, 1); const lot = lots(11); let settled = null;
  for (let d = 0; d < 400 && !settled; d++) { live(w, lot, () => {}); settled = ruled(w).at(-1) ?? null; } assert.ok(settled); const { right, wrong, day } = settled; assert.ok(personOf(w, right) && personOf(w, wrong) && day <= w.day);
  assert.ok(!aftermaths(w).some(x => x.about === `after/${settled.id}`), 'not on the day itself'); assert.ok(bargained(w).every(x => x.man && x.title));
});

test('the three long stories are told in governed towns: an act after an act, each made by the answer before it', () => {
  const ways = new Map(Object.keys(STORY_MATTERS).map(kind => [kind, new Set()]));
  for (const [scenario, story] of [['harbor', 'across-the-bar'], ['corinth-44', 'price-of-bread'], ['fregellae-209', 'twelve-colonies']]) for (const seed of [2, 5, 9]) {
    const w = startCampaign(scenario, { seed }), lot = lots(seed), acts = new Map();
    for (let d = 0; d < 900; d++) { live(w, lot, () => {}); for (const c of w.desk.cases) if (c.kind === story && !acts.has(c.id)) acts.set(c.id, { stage: c.data.stage, was: c.data.was, day: c.opened, options: view(w, c).options.map(o => o.id) }); }
    const list = [...acts.values()]; if (!list.length) continue; assert.deepEqual(list.map(a => a.stage), list.map((_, i) => i), `${scenario}/${seed}`);
    for (const [i, a] of list.entries()) { assert.ok(a.options.every(o => o.length === i + 1 && (!i || o.startsWith(a.was))), 'an answer is named by the whole way to it'); if (i) { assert.equal(a.was.length, i); assert.ok(a.day - list[i - 1].day >= 7 && a.day - list[i - 1].day <= 40, 'the next act comes in a week or two'); } }
    if (story === 'twelve-colonies' && list.length === 3 && w.constitution.told[story].was) assert.ok(readied(w).words, 'what was made ready is known when Rome asks');
    ways.get(story).add(toldOf(w, story).was ?? list.at(-1).was); validateWorld(w); assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
  }
  for (const [story, set] of ways) assert.ok(set.size > 1, `${story}: ${[...set]}`);
});

test('the journals of 6.0 to 6.3 are played on with their own callers and with nobody who came later, and older ones without any', () => {
  const came = (release, days = 420) => { const w = startCampaign('corinth-44', { seed: 8 }), lot = lots(8), kinds = new Set(), run = () => { for (let d = 0; d < days; d++) live(w, lot, c => kinds.add(c.kind)); }; if (release) playedAs(w, release, run); else run(); return kinds; };
  const has = (kinds, list) => Object.keys(list).some(k => kinds.has(k));
  const now = came(null), before = came('5.2.0'); assert.ok(has(now, PRIVATE_MATTERS) && has(now, AFTERMATHS)); assert.ok(!has(before, PRIVATE_MATTERS) && !has(before, AFTERMATHS));
  for (const release of ['6.0.0', '6.1.0', '6.3.0']) { const then = came(release); assert.ok(has(then, PRIVATE_MATTERS) && !has(then, AFTERMATHS) && !has(then, STORY_MATTERS), release); }
  // Six callers and six disputes came with 6.1: a journal of 6.0 names its matters by number and must not meet them.
  const w = startCampaign('cosa-218', { seed: 8 }), comes = () => ['caller-wager', 'caller-dice', 'caller-curse'].some(kind => MATTERS[kind].ready(w, kind)), hears = () => ['oxen', 'rain', 'lantern'].some(kind => hearingList(w).includes(kind));
  for (const [release, there] of [['5.2.0', false], ['6.0.0', false], ['6.1.0', true], ['6.3.0', true], ['6.10.0', true]]) assert.deepEqual(playedAs(w, release, () => [comes(), hears()]), [there, there], release); assert.ok(comes() && hears());
});
