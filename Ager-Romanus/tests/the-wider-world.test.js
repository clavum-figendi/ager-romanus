import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { startCampaign, scenarios } from '../tools/start-campaign.mjs';
import { advance, command, stateHash, validateWorld, playReplay, exportReplay } from '../src/sim.js';
import { getBuildings } from '../src/content.js';
import { armiesOf, miles, named, ARMIES } from '../src/wars.js';
import { armiesNear, PEER_PETITIONS, stateOf } from '../src/peers.js';
import { callers, answerTo, limitOf, envoyOf, received, TRIES } from '../src/callers.js';
import { atTheWall, standing, WORTH } from '../src/battle.js';
import { responseStrength } from '../src/settlement-world.js';
import { placesToGo, ACTS, actIssue, arrived, away, ROME } from '../src/visit.js';
import { abroadPlan, blocks, freeAt, sightAt } from '../src/abroad.js';
import { createSiege, step, order, officer, score, unseen, breaches, laneOf } from '../src/siege-model.js';
import { gateScenes } from '../src/gate-scenes.js';
import { happenings } from '../src/happenings.js';
import { createActivity } from '../src/scene-activity.js';
import { terrainHeights } from '../src/scene-model.js';
import { travellers, placeName } from '../src/travellers.js';
import { gateButtons, neighboursPanel } from '../src/gate-ui.js';

const raid = (w, days = 2) => { w.settlement.world.threats = [{ id: w.settlement.world.nextThreat++, kind: 'brigands', from: 0, strength: 45, arrives: w.day + days, prepared: 'muster', target: 'town', site: null, sally: 0 }]; return w.settlement.world.threats[0]; };
const wealthy = w => { w.treasury = 9000; const more = Math.max(0, 3000 - w.grain); w.grain += more; w.stats.grainLedger.initial += more; return w; };

test('the enemies of Rome stand where the year puts them, and are named as a sentence needs', () => {
  assert.deepEqual(armiesOf(216).map(a => a.label).sort(), ['Carthaginians in Spain', 'Hannibal’s army']);
  assert.ok(armiesOf(255).some(a => a.label === 'Carthaginian army'), 'the First Punic War has its armies');
  for (const { label, track } of ARMIES) assert.equal(new Set(track.map(t => t[0])).size, track.length, label);
  assert.equal(named('The Italian allies'), 'the Italian allies'); assert.equal(named('King Pyrrhus'), 'King Pyrrhus'); assert.equal(named('Gallic army'), 'the Gallic army');
  assert.ok(Math.abs(miles([12.483, 41.893], [14.255, 41.085]) - 116) < 8, 'Rome to Capua');
});
test('neighbours grow, go hungry, quarrel and are besieged; the record holds and replays to the same state', () => {
  const seen = new Set(); let grew = 0, shrank = 0;
  for (const id of ['cosa-218', 'placentia-218', 'tarraco-218', 'harbor']) {
    const w = startCampaign(id), before = w.neighbors.map(n => n.population);
    for (let d = 0; d < 1080; d += 30) { advance(w, 30); for (let i = 0; i < 4; i++) seen.add(stateOf(w, i)); if (w.peers.quarrel) seen.add('quarrel'); if (w.peers.refugees) seen.add('refugees'); }
    assert.ok(validateWorld(w)); w.neighbors.forEach((n, i) => { if (n.population > before[i]) grew++; if (n.population < before[i]) shrank++; });
    assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w), id);
  }
  for (const s of ['siege', 'hungry', 'quarrel', 'refugees']) assert.ok(seen.has(s), s); assert.ok(grew && shrank);
});
test('an older rule set has no peers, no callers and no journeys', () => {
  const w = startCampaign('colony'); w.options.civicRevision = 'civic-v4'; delete w.peers;
  assert.ok(validateWorld(w)); assert.deepEqual(callers(w), []); assert.deepEqual(gateScenes(w), []); assert.equal(atTheWall(w), null); assert.equal(standing(w, raid(w)), 0);
  assert.equal(command(w, { type: 'visit.go', to: ROME }).ok, false); assert.equal(neighboursPanel(w), '');
});
test('every petition of the neighbours can be answered in every way', () => {
  for (const [kind, p] of Object.entries(PEER_PETITIONS)) for (const choice of p.choices) {
    const w = wealthy(startCampaign('cosa-218')); w.peers.matter = { kind, i: 0, j: kind === 'peer-quarrel' ? 1 : null, foe: 'Hannibal’s army' };
    if (kind === 'peer-refugees') w.peers.refugees = { from: 0, heads: 30, until: 25, fed: false }; if (kind === 'peer-siege') Object.assign(w.peers.towns[0], { mood: 'siege', until: 90, foe: 'Hannibal’s army' }); if (kind === 'peer-ransom') Object.assign(w.peers.towns[0], { mood: 'taken', until: 700, foe: 'Hannibal’s army' });
    w.decisions.push({ id: 'petition-' + w.nextDecision++, kind, title: 'x', text: 'y', choices: p.choices.map(({ id, label, description }) => ({ id, label, description })), expires: 20 });
    const trust = w.neighbors[0].trust, r = command(w, { type: 'decide', id: w.decisions.at(-1).id, choice: choice.id }); assert.ok(r.ok, `${kind}/${choice.id}: ${r.message}`);
    assert.equal(w.peers.matter, null); if (choice.id === 'gift') assert.ok(w.neighbors[0].trust > trust); if (choice.id === 'pay') assert.equal(w.peers.towns[0].mood, 'well');
  }
});
test('dealers come round, name a price, give way a little and walk off when offended', () => {
  const w = wealthy(startCampaign('puteoli-194')); let struck = 0, left = 0, foreign = 0, days = 0;
  for (let d = 0; d < 240; d++) {
    advance(w, 1); wealthy(w); const here = callers(w); days += here.length > 0; foreign += here.filter(c => c.from >= 4).length;
    const c = here.find(c => !c.done); if (!c || d % 3) continue;
    const offer = c.sells ? (d % 2 ? 100 : 45) : (d % 2 ? 104 : 158), answer = answerTo(w, c, offer), before = [w.treasury, w.grain];
    assert.equal(command(w, { type: 'caller.deal', caller: c.k, offer, closes: answer === 'no' }).ok, false, 'he answers for himself');
    const r = command(w, { type: 'caller.deal', caller: c.k, offer, closes: answer !== 'no' }); if (!r.ok) continue;
    if (answer === 'deal') { struck++; assert.ok(c.sells ? w.treasury < before[0] : w.treasury > before[0] && w.grain < before[1]); } else { left++; assert.deepEqual([w.treasury, w.grain], before); }
    const now = callers(w).find(x => x.k === c.k); assert.equal(now.tries, c.tries + 1); assert.ok(now.done || now.tries < TRIES); assert.ok(c.sells ? limitOf(w, now) <= limitOf(w, c) : limitOf(w, now) >= limitOf(w, c));
  }
  assert.ok(struck > 5 && left > 5 && foreign > 20 && days > 80, `${struck} ${left} ${foreign} ${days}`); assert.ok(validateWorld(w));
});
test('envoys are received once, and remember how', () => {
  const w = wealthy(startCampaign('cosa-218')); w.peers.matter = { kind: 'peer-hunger', i: 2, j: null, foe: null }; w.decisions.push({ id: 'petition-' + w.nextDecision++, kind: 'peer-hunger', title: 'Hunger', text: 'y', choices: PEER_PETITIONS['peer-hunger'].choices.map(({ id, label, description }) => ({ id, label, description })), expires: 20 });
  const d = w.decisions.at(-1), trust = w.neighbors[2].trust; assert.equal(envoyOf(w, d), 2); assert.match(gateButtons(w, { petition: d.id }), /Receive the envoys/);
  assert.ok(command(w, { type: 'envoy.receive', id: d.id, manner: 0 }).ok); assert.equal(w.neighbors[2].trust, trust + 6); assert.ok(received(w, d)); assert.equal(command(w, { type: 'envoy.receive', id: d.id, manner: 2 }).ok, false);
});
test('the wall is held from a seed: the same orders end the same way, and good orders end better', () => {
  const play = (seed, brain) => { const s = createSiege({ seed, strength: 45, defence: 45 }); while (!s.over) step(s, brain(s)); return s; }; let idle = 0, led = 0;
  for (let i = 1; i <= 24; i++) { const a = play(i * 77, officer), b = play(i * 77, officer); assert.equal(score(a), score(b)); assert.equal(a.dead, b.dead); idle += score(play(i * 77, () => 0)); led += score(a); assert.ok(a.time < 170); assert.ok(score(a) >= 0 && score(a) <= 4); assert.equal(unseen({ seed: i }), unseen({ seed: i })); }
  assert.ok(led > idle + 48, `${led} against ${idle}`);
  const s = createSiege({ seed: 3 }); while (s.time < 1) step(s, 0); assert.equal(laneOf(s), 1); assert.ok(order(s, 'volley')); assert.equal(order(s, 'volley'), false, 'they need time to pick up another'); assert.equal(breaches(s), 0);
});
test('standing on the wall counts when the attack is decided, once, and only for those who are there', () => {
  const w = wealthy(startCampaign('cosa-218')); advance(w, 10); const t = raid(w), before = responseStrength(w, t); assert.equal(atTheWall(w), t);
  assert.ok(command(w, { type: 'wall.stand', threat: t.id, score: 4 }).ok); assert.equal(standing(w, t), WORTH[4]); assert.ok(responseStrength(w, t) >= before + WORTH[4]); assert.equal(atTheWall(w), null); assert.equal(command(w, { type: 'wall.stand', threat: t.id, score: 4 }).ok, false);
  const v = wealthy(startCampaign('cosa-218')); assert.ok(command(v, { type: 'visit.go', to: ROME }).ok); const far = raid(v); assert.match(command(v, { type: 'wall.stand', threat: far.id, score: 4 }).message, /away/);
});
test('he travels, does his business on the spot, each thing once, and comes home', () => {
  const kinds = new Set();
  for (const id of ['colony', 'puteoli-194', 'carthage-122']) for (const { to, kind, way } of placesToGo(startCampaign(id)).filter(p => p.way)) {
    if (kinds.has(kind + (kind === 'port' ? to % 3 : ''))) continue; kinds.add(kind + (kind === 'port' ? to % 3 : ''));
    const w = wealthy(startCampaign(id)); assert.ok(command(w, { type: 'visit.go', to }).ok); assert.ok(away(w)); assert.ok(travellers(w).some(t => t.id === 'visit' && placeName(w, t.to)));
    advance(w, way.days); assert.equal(arrived(w)?.to, to); w.treasury = 9000; for (const n of w.neighbors) n.trust = 80; let done = 0;
    for (const act of Object.keys(ACTS)) { if (actIssue(w, act)) continue; assert.ok(command(w, { type: 'visit.act', act }).ok, act); assert.equal(command(w, { type: 'visit.act', act }).ok, false); done++; }
    assert.ok(done >= 3, `${kind}: ${done}`); assert.ok(command(w, { type: 'visit.home' }).ok); assert.ok(validateWorld(w)); advance(w, way.days + 1); assert.equal(away(w), false); assert.ok(validateWorld(w));
  }
  assert.ok(kinds.size >= 4);
});
test('every place can be walked: the start is free, and every sight can be reached and has its business', () => {
  for (const [id, bce] of [['colony', 240], ['corinth-44', 44], ['alba-fucens-303', 303], ['narbo-118', 118]]) {
    const w = startCampaign(id); assert.equal(w.startYearBCE, bce);
    for (const { to, kind } of placesToGo(w)) {
      const plan = abroadPlan(w, to), walls = blocks(plan), free = (x, z) => freeAt(plan, walls, x, z), at = (x, z) => Math.round(x) + ',' + Math.round(z); assert.ok(free(...plan.start), `${plan.name} start`);
      const queue = [plan.start.map(Math.round)], met = new Set([at(...queue[0])]), sights = new Set();
      for (const [x, z] of queue) { const s = sightAt(plan, x, z); if (s) sights.add(s.latin); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!met.has(at(x + a, z + b)) && free(x + a, z + b)) { met.add(at(x + a, z + b)); queue.push([x + a, z + b]); } }
      for (const s of plan.sights) assert.ok(sights.has(s.latin), `${plan.name} in ${bce}: ${s.name}`); for (const a of Object.values(ACTS)) if (a.in === kind) assert.ok(plan.sights.some(s => s.id === a.at), a.name);
      const texts = plan.sights.map(s => s.text).join(); assert.doesNotMatch(texts, /undefined|NaN/); if (to === ROME) assert.equal(plan.sights.some(s => s.latin === 'Basilica Sempronia'), bce <= 169);
    }
  }
});
test('the world shows at the gate: dealers, a camp, a column, watchers, the last hour before an attack, and smoke', () => {
  const shape = new THREE.BoxGeometry(), skin = new THREE.MeshBasicMaterial(), any = value => new Proxy({}, { get: () => value }), art = { house: true, materials: { edifice: skin }, thing: () => shape }, seen = new Set();
  const look = (w, scene) => { const defs = getBuildings(w), before = stateHash(w), h = happenings(w, defs).find(h => h.scene === scene); assert.ok(h, scene); assert.ok(h.title && !/undefined/.test(h.title + h.text), h.text); const a = createActivity(w, defs, terrainHeights(w.map, w.geography), any(shape), any(skin), 'high', null, false, art, null); if (scene !== 'horizon') assert.ok(a.actors.some(x => x.happening?.scene === scene), scene); for (const x of a.actors) assert.ok(Number.isFinite(x.x + x.z)); a.dispose(); assert.equal(stateHash(w), before); seen.add(scene); };
  const w = startCampaign('puteoli-194'); w.events = []; w.decisions = [];
  for (let d = 5; d < 900 && !(seen.has('pedlars') && seen.has('captain') && seen.has('drover')); d++) { w.day = d; w.peers.towns[0].hunger = d % 2; for (const [scene, place] of [['pedlars', 'market'], ['captain', 'quay'], ['drover', 'gate']]) if (!seen.has(scene) && callers(w).some(c => c.place === place)) look(w, scene); }
  w.day = 40; w.peers.refugees = { from: 1, heads: 44, until: 90, fed: true }; look(w, 'refuge'); w.day = 42; Object.assign(w.peers.towns[2], { mood: 'siege', until: 90, foe: 'Hannibal’s army' }); look(w, 'horizon'); w.day = 43; raid(w, 20); look(w, 'watchers'); w.day = 44; raid(w, 2); look(w, 'ladders');
  const c = startCampaign('placentia-218'); c.day = 46; c.events = []; look(c, 'column'); assert.ok(armiesNear(startCampaign('placentia-218'), 1).length); assert.equal(seen.size, 8);
});
