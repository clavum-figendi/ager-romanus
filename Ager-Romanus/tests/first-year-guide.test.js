import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, command, advance, stateHash, validateCommand, getBuildings } from '../src/sim.js';
import { CHAPTERS, newGuide, readGuide, currentStep, recordSteps, markedGround, holds, isOpen, chapterFor, opensWith, setAside, overspend, sight, stakes } from '../src/first-year.js';
import { guideCard, settlersHTML, stakesLines } from '../src/first-year-ui.js';
import { siteCheck } from '../src/works-impact.js';
import { connectedRoads, hasRoadAccess } from '../src/transport-graph.js';
import { ownerPlots, settlerConditions } from '../src/town-feedback.js';
import { constructionGroups } from '../src/city-ui.js';
import { scenarios, startCampaign } from '../tools/start-campaign.mjs';
import { lessonContent, missingLane } from '../src/lessons.js';
import { goalsCard, goalsPanel, readProgress } from '../src/lessons-ui.js';
import { bundledContent } from '../src/bundled-content.js';
import { planRoad, commissionRoad } from '../src/construction-planner.js';

const town = () => createWorld(240, { scenario: 'lesson-1', content: lessonContent(bundledContent()) });
const at = (x, y) => y * 28 + x;

test('lesson shows only unresolved addresses, explains isolated streets, and removes links when connected', () => {
  const w = town(), ui = { seen: new Set() }, progress = readProgress();
  const panel = () => goalsPanel(w, ui, progress);
  const links = () => Array.from(panel().matchAll(/data-tile="(\d+)"/g), m => Number(m[1]));
  const hash = stateHash(w);
  assert.deepEqual(links(), missingLane(w));
  assert.match(goalsCard(w, ui, progress), /data-tile="513"/);
  assert.equal(stateHash(w), hash);
  w.map.tiles[at(9,17)].road = true;
  assert.match(panel(), /isolated street/);
  for (let x = 9; x <= 16; ++x) w.map.tiles[at(x,17)].road = true;
  assert.deepEqual(links(), missingLane(w));
  assert.equal(links().length, 2);
  for (let y = 18; y <= 20; ++y) w.map.tiles[at(13,y)].road = true;
  assert.deepEqual(links(), []);
  assert.doesNotMatch(panel(), /isolated street/);
});

/** Plays the guided year as the card asks, in one town: every order it asks for, and time where it says to wait. */
function play(w) {
  const guide = newGuide(), seen = new Set(), log = [];
  const order = cmd => { const r = command(w, cmd); assert.ok(r.ok, `${w.options.scenario}: ${JSON.stringify(cmd)}: ${r.message}`); };
  for (let turn = 0; turn < 900; turn++) {
    recordSteps(w, guide, seen);
    const now = currentStep(w, guide, seen); if (!now) return { guide, log };
    const { step } = now, key = `${now.chapter.id}/${step.id}`; if (log.at(-1)?.key !== key) log.push({ key, day: w.day });
    if (step.kind === 'look') { seen.add(step.view ? sight(now.chapter.id, 'view', step.view) : sight(now.chapter.id, 'panel', step.panel)); continue; }
    if (step.kind === 'time') { advance(w, 1); continue; }
    const ground = markedGround(w, step);
    if (step.street) { assert.ok(ground, `${w.options.scenario}: a street to lay`); const plan = planRoad(w, ground.from, ground.to, 'road'); assert.ok(plan.ok, plan.message); assert.ok(commissionRoad(w, plan, {}).ok); log.street = ground; }
    else if (step.tool) { assert.ok(ground, `${w.options.scenario}: ground for ${step.tool}`); order({ type: 'build', building: step.tool, tile: ground.tile }); }
    else if (step.id === 'answer') { const d = w.decisions.find(d => d.choices.some(c => validateCommand(w, { type: 'decide', id: d.id, choice: c.id }).ok)); order({ type: 'decide', id: d.id, choice: d.choices.find(c => validateCommand(w, { type: 'decide', id: d.id, choice: c.id }).ok).id }); }
    else if (step.id === 'buy') order({ type: 'import', neighbor: w.neighbors.find(n => validateCommand(w, { type: 'import', neighbor: n.id, quantity: 100 }).ok).id, quantity: 100 });
    else if (step.id === 'ration') order({ type: 'ration', enabled: true });
    else if (step.id === 'platform') order(['tenants', 'civic', 'owners'].map(policy => ({ type: 'society.platform', candidate: w.society.player, policy })).find(c => validateCommand(w, c).ok));
    else if (step.id === 'games') order(['circus', 'comedy'].map(show => ({ type: 'games.open', show, purse: 0, grant: false, bread: false })).find(c => validateCommand(w, c).ok));
    else if (step.id === 'speech') order({ type: 'civic.speech', lines: '00000', voices: '00112', heard: '77777' });
    else assert.fail(`no way to carry out ${key}`);
  }
  assert.fail(`${w.options.scenario}: the year never ends, stuck at ${log.at(-1).key}`);
}

test('the guided year can be played to its end in every town, on ground its own marks allow', () => {
  for (const scenario of scenarios) {
    const w = startCampaign(scenario), linked = () => hasRoadAccess(w.map, target, connectedRoads(w.map));
    const target = markedGround(w, CHAPTERS[1].steps[0]).target;
    assert.equal(linked(), false, `${scenario}: the marked street has something to join`);
    const { log } = play(w), first = log.find(x => x.key === 'council/answer');
    assert.ok(linked(), `${scenario}: the street joined what it was drawn for`);
    assert.ok(first && first.day <= 90, `${scenario}: the council meets on day ${first?.day}`);
    assert.ok(w.day <= 366, `${scenario}: judged by day ${w.day}`);
    assert.ok(w.treasury > 0 && w.authority !== undefined, `${scenario}: ${w.treasury} coins at the end`);
  }
});

test('the marks keep off streets, off the forum and inside the ground the rules allow', () => {
  for (const scenario of scenarios) {
    const w = startCampaign(scenario), defs = getBuildings(w), forum = w.map.tiles.find(t => defs[t.building?.type]?.role === 'forum');
    for (const [chapter, step] of CHAPTERS.flatMap(c => c.steps.filter(s => s.site).map(s => [c, s]))) {
      const ground = markedGround(w, step); assert.ok(ground.homes > 0 && ground.cells.includes(ground.tile), `${scenario}/${chapter.id}`);
      for (const id of ground.cells) { const t = w.map.tiles[id]; assert.ok(siteCheck(w, step.tool, id).ok && !t.road && Math.max(Math.abs(t.x - forum.x), Math.abs(t.y - forum.y)) > 2, `${scenario}/${chapter.id}/${id}`); }
    }
  }
});

test('nothing but a road, a gate or an arch may be placed on a street', () => {
  const w = startCampaign('colony'), defs = getBuildings(w), street = w.map.tiles.find(t => t.road && t.owner === 'public' && !t.building && validateCommand(w, { type: 'build', building: 'well', tile: t.id }).ok);
  assert.ok(street, 'the rules by themselves would allow it');
  for (const [key, d] of Object.entries(defs)) if (d.placeable && !['road', 'bridge', 'wall', 'arch'].includes(key)) assert.equal(siteCheck(w, key, street.id).code, 'STREET', key);
  assert.notEqual(siteCheck(w, 'wall', street.id).code, 'STREET');
});

test('a guide leaves the campaign as it was, keeps what is done and survives a damaged record', () => {
  const w = startCampaign('colony'), hash = stateHash(w), guide = newGuide(), seen = new Set();
  const now = currentStep(w, guide, seen), ground = markedGround(w, now.step);
  assert.equal(now.chapter.id, 'water');
  assert.match(guideCard(w, now, { ground, paused: true, compact: false, folded: false }), /marked ground.*\d+ houses/s);
  assert.ok(holds(w, now), 'the calendar waits for the first well');
  assert.equal(overspend(w, guide, now.step, { type: 'build', building: 'well', tile: ground.tile }), null);
  assert.equal(stateHash(w), hash);
  assert.ok(command(w, { type: 'build', building: 'well', tile: ground.tile }).ok);
  assert.deepEqual(recordSteps(w, guide, seen), ['water/well']);
  assert.equal(holds(w, currentStep(w, guide, seen)), false, 'and runs while the crew builds');
  assert.ok(command(w, { type: 'construction.cancel', tile: ground.tile }).ok);
  assert.equal(currentStep(w, guide, seen).step.id, 'well', 'a cancelled well is asked for again');
  guide.skipped.push('water/well');
  assert.equal(currentStep(w, guide, seen).step.id, 'street', 'and nobody waits for a work that was skipped');
  for (const c of CHAPTERS) for (const s of c.steps) { const now = currentStep(w, guide, seen); if (now) guide.skipped.push(`${now.chapter.id}/${now.step.id}`); }
  assert.equal(currentStep(w, guide, seen), null, 'every step can be skipped');
  assert.deepEqual(readProgress(JSON.stringify({ guides: { a: { done: ['water/well', 3], ended: 1 }, b: null, c: { done: 'x' } } })).guides, { a: { done: ['water/well'], skipped: [], folded: false, ended: true, judged: false } });
  assert.equal(readGuide(undefined), null);
});

test('money the year still needs is not spent without a warning', () => {
  const w = startCampaign('colony'), guide = newGuide(), step = CHAPTERS[0].steps[0], need = setAside(w, guide);
  assert.ok(need.treasury > 90 && need.stone >= 18);
  assert.equal(overspend(w, guide, step, { type: 'festival' }), null, 'a full chest can pay for a feast');
  w.treasury = need.treasury + 50;
  assert.deepEqual(overspend(w, guide, step, { type: 'festival' }), { left: need.treasury - 50, need: need.treasury, what: 'coins' });
  assert.equal(overspend(w, guide, step, { type: 'ration', enabled: true }), null);
});

test('every work, register and view opens in some chapter or when the year is over, and danger opens its office at once', () => {
  const w = startCampaign('colony');
  for (const c of CHAPTERS) for (const s of c.steps) { const i = CHAPTERS.indexOf(c); if (s.tool) assert.ok(chapterFor('tool', s.tool) <= i, s.id); if (s.panel) assert.ok(chapterFor('panel', s.panel) <= i, s.id); if (s.view) assert.ok(chapterFor('view', s.view) <= i, s.id); }
  for (const key of constructionGroups(getBuildings(w)).flatMap(g => g.items)) assert.match(opensWith('tool', key), /^Opens /);
  assert.equal(isOpen(w, 0, 'tool', 'market'), false);
  assert.equal(isOpen(w, CHAPTERS.length, 'tool', 'theatre'), true);
  assert.equal(isOpen(w, 0, 'panel', 'quarter'), false);
  w.fires = [{ tile: 0 }];
  assert.equal(isOpen(w, 0, 'panel', 'quarter'), true);
});

test('the briefing names the judge and what is lost; settlers’ conditions follow the rules', () => {
  assert.match(stakesLines(startCampaign('colony')).join(' '), /Then the town votes.*Lucius Naevius/);
  assert.match(stakesLines(startCampaign('tarraco-218')).join(' '), /commander reviews/);
  assert.equal(stakes(startCampaign('wartime-218')).days, 180);
  const w = startCampaign('colony');
  assert.deepEqual(settlerConditions(w).filter(c => !c.met).map(c => c.id), ['harvest']);
  assert.equal(ownerPlots(w).length, 6);
  assert.match(settlersHTML(w), /1 of 5 still missing.*Owners build on their own vacant plots once a street reaches them, one house a season/s);
});
