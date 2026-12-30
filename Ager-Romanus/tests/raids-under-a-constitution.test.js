// A raid in a governed town: put to those who decide, told when it is seen, when it is there and when it is over, and with
// a part for everybody that changes how it ends or what it costs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { scenarios, startCampaign } from '../tools/start-campaign.mjs';
import { advance, command, loadWorld, saveWorld, validateCommand } from '../src/sim.js';
import { atTheWall, fightOf, fromTheLine } from '../src/battle.js';
import { resolve } from '../src/combat.js';
import { raiseRaid } from '../src/settlement-world.js';
import * as desk from '../src/polity/desk.js';
import { mayLead, partOf, raidStage, toYou } from '../src/polity/raids.js';
import { raidPanel } from '../src/raid-ui.js';
import { you } from '../src/polity/state.js';

const PARTS = ['raid', 'raid-gate'], decide = (w, c, id) => { w.agenda = []; return command(w, { type: 'polity.case', case: c.id, way: 'decide', option: id, person: '' }); };
test('no raid begins or ends unseen, and every one is put to those who must decide', () => {
  let raids = 0;
  for (const [id, era] of [...scenarios].map(s => [s, undefined]).concat([['cosa-218', 1], ['tarraco-218', 1], ['alba-fucens-303', 1], ['narbo-118', 1]])) {
    let w; try { w = startCampaign(id, { seed: 7, ...(era === undefined ? {} : { era }) }); } catch { continue; } if (!w.constitution) continue; const seen = new Map();
    for (let d = 0; d < 1080; d++) {
      const before = w.settlement.world.threats[0]?.id; advance(w, 1); const t = w.settlement.world.threats[0], s = raidStage(w);
      if (t && t.id !== before) { assert.equal(w.constitution.raid.id, t.id, `${id}: a raid is written down on the day it is seen`); assert.ok(w.decisions.some(x => x.kind === 'threat') || w.desk.cases.some(c => c.data.kind === 'threat'), `${id}: it is put to somebody`); assert.ok(!w.events.some(e => /too busy/.test(e.text))); }
      if (s) { const [n, at] = s.split(':'); if (!seen.has(n)) seen.set(n, []); if (seen.get(n).at(-1) !== at) seen.get(n).push(at); }
    }
    for (const [n, stages] of seen) { if (stages.at(-1) !== 'over') continue; raids++; assert.ok(stages.length === 3 || w.constitution.raid.over?.how === 'gone' || stages.includes('here'), `${id} raid ${n}: ${stages}`); assert.equal(stages[0], 'seen', `${id} raid ${n}`); }
    if (w.constitution.raid) { assert.ok(raidPanel(w, () => '').includes('pl')); loadWorld(saveWorld(w)); }
  }
  assert.ok(raids > 12, `${raids} raids`);
});
/** The same raid on the same day, for whatever is done about it. */
function played(first, last, { seed = 240 } = {}) {
  const w = startCampaign('cosa-218', { seed, era: 1 }); while (!w.settlement.world.threats.length) advance(w, 1);
  const purse = () => w.society.groups.find(g => g.id === w.society.actors.find(a => a.id === w.society.player).group).wealth, start = [w.treasury, w.grain, purse()], options = [];
  for (const [kind, which] of [['raid', first], ['raid-gate', last]]) {
    let c; while (!(c = desk.openCases(w).find(x => x.kind === kind))) advance(w, 1); const list = desk.view(w, c).options.filter(o => validateCommand(w, { type: 'polity.case', case: c.id, way: 'decide', option: o.id, person: '' }).ok); options.push(list.map(o => o.id)); const before = [w.treasury, w.grain, purse()];
    assert.ok(decide(w, c, list[which % list.length].id).ok); start.push(...[w.treasury, w.grain, purse()].map((n, i) => n - before[i]));
  }
  const fight = fightOf(w, w.settlement.world.threats[0]); while (!w.constitution.raid.over) advance(w, 1); return { w, options, print: JSON.stringify([start.slice(3), fight.town, w.constitution.raid.over]) };
}
test('what is said of somebody after a raid is said to him in the second person', () => {
  for (const [of, to] of [['was brave, and had them in the wrong place.', 'You were brave, and had them in the wrong place.'], ['held them, and has slept since then for a night and a day.', 'You held them, and have slept since then for a night and a day.'], ['stood in the line like everybody else, and was as frightened.', 'You stood in the line like everybody else, and were as frightened.'], ['answers for the chest, and the chest stood open.', 'You answer for the chest, and the chest stood open.'], ['sent men of his own to the wall.', 'You sent men of your own to the wall.'], ['had been told in time, and called nobody.', 'You had been told in time, and called nobody.']]) assert.equal(toYou(of), to);
});
test('a quaestor has two choices or more each time, and each changes the result or the price', () => {
  const base = played(0, 0); assert.equal(base.w.constitution.raid.over.day >= 90, true); assert.ok(base.options.every(l => l.length >= 2), JSON.stringify(base.options));
  const prints = new Set([base.print, played(1, 0).print, played(2, 0).print, played(0, 1).print, played(0, 2).print]); assert.equal(prints.size, 5);
});
test('whoever has no command does not command, and may see it from the line', () => {
  const w = startCampaign('cosa-218', { seed: 240, era: 1 }); assert.equal(partOf(w), 'quaestor'); assert.ok(!mayLead(w));
  while (!(w.settlement.world.threats[0] && w.settlement.world.threats[0].arrives - w.day === 1)) advance(w, 1);
  assert.equal(atTheWall(w), null); assert.equal(fromTheLine(w), null); const t = w.settlement.world.threats[0], c = desk.openCases(w).find(x => x.kind === 'raid-gate'); assert.ok(decide(w, c, 'line').ok);
  assert.equal(fromTheLine(w).id, t.id); assert.ok(!validateCommand(w, { type: 'battle.fight', threat: t.id, orders: [[0, 'militia', 'charge']] }).ok, 'he gives no orders');
  const shown = resolve(fightOf(w, t), []); assert.ok(command(w, { type: 'battle.fight', threat: t.id, orders: [] }).ok); const { over } = w.constitution.raid; assert.equal(over.foe, shown.foeDead); assert.equal(over.town, shown.dead); assert.ok(over.said.some(s => s.who === you(w) && s.good)); loadWorld(saveWorld(w));
});
test('a chief magistrate asks the council before he arms anybody', () => {
  const w = startCampaign('cosa-218', { seed: 12, era: 1 }); let g = w.constitution, asked = 0;
  for (let d = 0; d < 1500 && !asked; d++) {
    advance(w, 1); const chief = g.offices['chief-magistrate']; if (d === 20) { chief[0].holder = you(w); chief[1].holder = you(w); for (const o of ['quaestor']) g.offices[o] = g.offices[o].filter(h => h.holder !== you(w)); }
    const c = desk.openCases(w).find(x => x.data.kind === 'threat' && x.owner === you(w)); if (!c) continue; assert.equal(partOf(w), 'chief'); decide(w, c, 'muster'); const a = g.answers.at(-1); assert.ok(a.vote && a.vote.for + a.vote.against > 10); asked++;
  }
  assert.ok(asked, 'he was asked');
});
test('a raid is put to them even when four other petitions are waiting', () => {
  const w = startCampaign('cosa-218', { seed: 3, era: 1 }); while (w.decisions.length < 1) advance(w, 1);
  while (w.decisions.length < 5) w.decisions.push({ ...w.decisions[0], id: `petition-x${w.decisions.length}`, kind: ['debt', 'festival', 'woodland', 'crowding', 'harvest'][w.decisions.length] });
  w.settlement.world.threats = []; const calls = []; raiseRaid(w, 'pirates', 'sea', 30, { report: (...a) => calls.push(a), addDecision: kind => { calls.push(kind); w.decisions.push({ id: 'petition-y', kind }); } }); assert.ok(calls.includes('threat')); assert.ok(!calls.some(c => /too busy/.test(String(c[2]))));
});
