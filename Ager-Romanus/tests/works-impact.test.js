import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createWorld, command, validateCommand, getBuildings, stateHash, benefactionCost } from '../src/sim.js';
import { settlementContent, houseOutlook, serviceSites } from '../src/settlement.js';
import { DEFAULT_CONTENT } from '../src/content.js';
import { placementBenefit } from '../src/parcel-info.js';
import { tally } from '../src/number-words.js';

// Dynamic import gives a useful assertion during the first RED run.
const api = await import('../src/works-impact.js').catch(error => {
  if (error.code === 'ERR_MODULE_NOT_FOUND') return {};
  throw error;
});
const content = settlementContent(DEFAULT_CONTENT, 6);
const rules = { rules: 'living', contractRevision: 'contracts-v1', settlementRevision: 'settlement-v6', content };
function town() { return createWorld(73, rules); }
function grid() {
  const w = town();
  w.map = { width: 28, height: 28, tiles: Array.from({ length: 784 }, (_, id) => ({ id, x: id % 28, y: Math.floor(id / 28), owner: 'public', terrain: 'grass', ground: 'firm', elevation: 3, fertility: 50, road: false, building: null })) };
  return w;
}
const id = (x, y) => y * 28 + x;
function site(w, x, y, type, patch = {}) {
  const t = w.map.tiles[id(x, y)];
  t.building = { type, progress: 100, condition: 100, level: 1, ...patch };
  return t.id;
}

test('water preview separates newly reached and overlapping finished homes without mutating state', () => {
  assert.equal(typeof api.worksImpact, 'function', 'read-only public works preview is implemented');
  const w = grid();
  const added = site(w, 6, 6, 'housing');
  const covered = site(w, 14, 14, 'housing'); // diagonal edge: Chebyshev, not a circle
  site(w, 18, 14, 'cistern');
  site(w, 7, 7, 'housing', { progress: 99 });
  site(w, 8, 8, 'housing', { condition: 24 });
  site(w, 15, 15, 'housing'); // outside candidate reach
  const before = structuredClone(w);
  const p = api.worksImpact(w, 'well', id(10, 10));
  assert.equal(p.radius, 4);
  assert.equal(p.basis, 'comfort');
  assert.deepEqual(p.newHomes, [added]);
  assert.deepEqual(p.coveredHomes, [covered]);
  assert.deepEqual(p.overlaps.map(o => o.id), [id(18, 14)]);
  assert.deepEqual(w, before, 'preview does not write to simulation, catalogue, or caches on the world');
});

test('alternative services use each provider’s authored radius, but unfinished and closed providers do not overlap', () => {
  const w = grid();
  // Match houseOutlook’s alternatives, not only identical building keys.
  for (const [candidate, provider] of [['well', 'aqueduct'], ['market', 'macellum'], ['temple', 'compitum'], ['granary', 'bakery'], ['baths', 'tavern'], ['theatre', 'monument']]) {
    for (const t of w.map.tiles) t.building = null;
    const home = site(w, 10, 10, 'housing');
    const other = site(w, 11, 10, provider);
    const p = api.worksImpact(w, candidate, id(10, 11));
    assert.deepEqual(p.coveredHomes, [home], `${candidate}/${provider} supply the same comfort prerequisite`);
    assert.deepEqual(p.newHomes, []);
    assert.equal(p.overlaps[0].id, other);
    w.map.tiles[other].building.progress = 99;
    assert.deepEqual(api.worksImpact(w, candidate, id(10, 11)).newHomes, [home]);
    w.map.tiles[other].building.progress = 100;
    w.map.tiles[other].building.condition = 24;
    assert.deepEqual(api.worksImpact(w, candidate, id(10, 11)).newHomes, [home]);
  }
  for (const t of w.map.tiles) t.building = null;
  const h = site(w, 10, 10, 'housing');
  site(w, 22, 10, 'aqueduct');
  assert.deepEqual(api.worksImpact(w, 'well', id(10, 11)).coveredHomes, [h], 'aqueduct supplies water at distance 12');
  assert.equal(houseOutlook(w, w.map.tiles[h], serviceSites(w)).lacking, 'a market within 6');
  // Selected works explain their own contribution, not overlap with themselves.
  const chosen = api.worksImpact(w, 'aqueduct', id(22, 10), { existing: true });
  assert.equal(chosen.basis, 'comfort');
  assert.equal(chosen.radius, 12);
  assert.match(chosen.notes.join(' '), /authored.*12/i);
});

test('comfort reach reports road and supply limits instead of promising immediate health or growth', () => {
  const w = grid();
  const h = site(w, 10, 10, 'housing');
  const at = id(10, 11);
  const p = api.worksImpact(w, 'well', at, { overlay: 'risk' });
  assert.equal(p.roadAccess, false);
  assert.deepEqual(p.newHomes, [h], 'comfort distance itself does not require roads in monthlySettlement');
  assert.match(p.notes.join(' '), /no street to the forum/i);
  assert.match(p.notes.join(' '), /comfort.*not.*road/i);
  assert.match(p.notes.join(' '), /after completion/i);
  assert.match(p.notes.join(' '), /not.*health.*forecast/i);
  assert.match(p.notes.join(' '), /active.*overlay.*hidden/i);
  assert.deepEqual(p.cells, [], 'an active overlay is never overwritten');
  const visible = api.worksImpact(w, 'well', at);
  assert.ok(visible.cells.some(c => c.id === h && c.kind === 'new'));
  assert.match(visible.notes.join(' '), /finished.*repair/i);
  assert.match(visible.notes.join(' '), /unfinished works.*below 25%.*excluded/i);
  assert.match(api.worksImpact(w, 'bakery', at).notes.join(' '), /bread.*overlap.*granary.*elegant.*bakery/i);
  const baths = api.worksImpact(w, 'baths', at);
  assert.equal(baths.basis, 'nominal');
  assert.match(baths.notes.join(' '), /3 timber.*month/i);
  const tavern = api.worksImpact(w, 'tavern', at);
  assert.equal(tavern.basis, 'nominal');
  assert.match(tavern.notes.join(' '), /2 wine.*household.*means/i);
  const old = site(w, 11, 10, 'well', { progress: 50 });
  const unfinished = api.worksImpact(w, 'well', old, { existing: true });
  assert.deepEqual(unfinished.newHomes, []);
  assert.equal(unfinished.basis, 'inactive');
  assert.match(unfinished.notes.join(' '), /unfinished.*no service/i);
  w.map.tiles[old].building.progress = 100;
  w.map.tiles[old].building.condition = 24;
  assert.equal(api.worksImpact(w, 'well', old, { existing: true }).basis, 'inactive');
});

test('budget preview agrees with authoritative validation, all materials and large-work annex upkeep', () => {
  const w = town();
  const tile = w.map.tiles.find(t => validateCommand(w, { type: 'build', building: 'well', tile: t.id }).ok).id;
  const before = stateHash(w), def = getBuildings(w).well;
  const p = api.worksImpact(w, 'well', tile);
  assert.deepEqual(p.check, validateCommand(w, { type: 'build', building: 'well', tile }));
  assert.equal(p.cost.coins, def.cost);
  assert.equal(p.cost.purse, 'treasury');
  assert.equal(p.cost.materials.timber, def.timber);
  assert.equal(p.cost.materials.stone, def.stone);
  assert.equal(p.monthlyUpkeep, 3);
  assert.match(p.notes.join(' '), /12 free hands.*commission/i);
  assert.match(p.notes.join(' '), /nominal.*12.*6.*crew/i);
  assert.equal(stateHash(w), before, 'validation and preview preserve save/replay hash');
  const large = api.worksImpact(w, 'baths', tile);
  assert.equal(large.monthlyUpkeep, 12, 'maintenance counts main parcel plus three annexes');
  assert.equal(large.cost.materials.tiles, getBuildings(w).baths.materials.tiles);
  assert.match(large.notes.join(' '), /annex.*9.*while.*construction/i);
  w.authority.construct = false;
  const own = api.worksImpact(w, 'well', tile);
  assert.equal(own.cost.coins, benefactionCost(def));
  assert.equal(own.cost.purse, 'family');
  w.timber = 0;
  assert.equal(api.worksImpact(w, 'well', tile).check.code, 'RESOURCES');
  const noSite = api.worksImpact(w, 'well', null);
  assert.ok(noSite);
  assert.equal(noSite.check, null);
  assert.equal(noSite.cost.coins, benefactionCost(def));
  assert.equal(api.worksImpact(w, 'missing-work', tile), null);
});

test('classic, spatial-fire and authored works never invent settlement coverage', () => {
  const w = createWorld(73);
  assert.equal(api.worksImpact(w, 'well', 319).basis, 'none');
  assert.deepEqual(api.worksImpact(w, 'well', 319).newHomes, []);
  assert.match(api.worksImpact(w, 'well', 319).notes.join(' '), /no local.*comfort.*rules/i);
  const fire = createWorld(73, { hazardRevision: 'spatial-v1' });
  for (const t of fire.map.tiles) t.building = null;
  const h = site(fire, 6, 6, 'housing');
  const p = api.worksImpact(fire, 'firewatch', id(10, 10));
  assert.equal(p.radius, 6);
  assert.equal(p.basis, 'fire');
  assert.deepEqual(p.newHomes, [h]);
  assert.match(p.notes.join(' '), /fire protection.*not.*comfort/i);
  const custom = grid();
  custom.content = structuredClone(custom.content);
  custom.content.buildings.clinic.reach = 8;
  const unsupported = api.worksImpact(custom, 'clinic', id(10, 10));
  assert.equal(unsupported.basis, 'none');
  assert.deepEqual(unsupported.newHomes, []);
  assert.match(unsupported.notes.join(' '), /authored.*8.*not.*local/i);
  const aliased = site(custom, 1, 1, 'fountain');
  custom.content.buildings.fountain.role = 'forum';
  custom.map.tiles[id(2, 1)].road = true;
  assert.equal(api.worksImpact(custom, 'well', id(2, 2)).roadAccess, true, 'forum roles use the saved catalogue, not hardcoded keys');
  custom.map.tiles[aliased].building.condition = 24;
  assert.equal(api.worksImpact(custom, 'well', id(2, 2)).roadAccess, false, 'a ruined forum cannot seed operational road access');
});

test('overlapping service areas are visible even where they share no finished home', () => {
  const w = grid();
  const other = site(w, 18, 10, 'well');
  const p = api.worksImpact(w, 'well', id(10, 10));
  assert.deepEqual(p.overlaps.map(o => o.id), [other]);
  assert.deepEqual(p.newHomes, []);
  assert.deepEqual(p.coveredHomes, []);
  assert.ok(p.cells.some(c => c.kind === 'overlap' && c.id === other));
});

test('touch services always stage, explicit confirmation consumes once, and desktop/road input stays direct', () => {
  assert.equal(typeof api.WorksPlacement, 'function');
  const state = new api.WorksPlacement();
  const a = { key: 'well', tile: 319, touch: true, service: true, context: 'campaign1/local1' };
  assert.equal(state.select(a), 'preview');
  assert.equal(state.select(a), 'preview', 'repeated map taps cannot commission');
  assert.equal(state.select({ ...a, tile: 320 }), 'preview');
  assert.equal(state.pending.tile, 320);
  assert.equal(state.take('campaign1/local1').tile, 320);
  assert.equal(state.take('campaign1/local1'), null, 'repeat confirm cannot dispatch twice');
  state.select(a);
  assert.equal(state.take('campaign2/local1'), null, 'old campaign or remote session cannot confirm');
  state.select(a); state.cancel();
  assert.equal(state.take(a.context), null);
  assert.equal(state.select({ ...a, touch: false }), 'build', 'normal desktop click is unchanged');
  assert.equal(state.select({ ...a, key: 'road', service: false }), 'build', 'road input retains its own planner');
  const w = town();
  for (const key of ['well', 'aqueduct', 'baths', 'tavern', 'firewatch', 'clinic']) assert.equal(api.isServiceWork(w, key), true, key);
  assert.equal(api.isServiceWork(w, 'road'), false);
  assert.equal(api.isServiceWork(w, 'missing'), false);
});

test('real client placement handlers stage touch, retain preview on leave, revalidate and dispatch only once', () => {
  // Exercise the actual main.js handlers in Node without starting a browser,
  // renderer or release build. Simulation commands remain real, DOM is a sink.
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const names = ['foldLenses', 'selectTile', 'commissionWork', 'confirmWorkPlacement', 'worksContext', 'showReach', 'letGo', 'workDetails', 'hoverTile', 'chooseTool', 'clearTool'];
  const handlers = names.map(name => {
    const found = main.match(new RegExp(`function ${name}\\([^]*?\\n}\\n`));
    assert.ok(found, `client handler ${name} exists`);
    return found[0];
  }).join('\n');
  const w = town(), defs = getBuildings(w);
  const eligible = w.map.tiles.filter(t => validateCommand(w, { type: 'build', building: 'well', tile: t.id }).ok);
  const placement = { innerHTML: '', hidden: false, classList: { toggle() {}, remove() {} } };
  const inspector = { hidden: false }, lenses = {hidden:false};
  let dispatches = 0;
  const context = {
    tally, battleLive: () => null, governed: () => false, asks: { role: () => 'build' },
    world: w, BUILDINGS: defs, tool: 'well', selected: null, ruralSelection: null, started: true, viewLevel: 'city', blueprint: null,
    clearance: null, patrolStart: null, roadMode: false, roadPlan: null, blueprintContext: null, campaignGeneration: 1, commandRevision: 0,
    reachShown: false, lastProject: null, paused: true, remote: { generation: 1, view: null },
    placementPointer: 'touch', tipTouch: true, panel: null, category: null, worksPlacement: new api.WorksPlacement(),
    placementBenefit, roadBenefit: api.roadBenefit, worksImpact: api.worksImpact, isServiceWork: api.isServiceWork, siteCheck: api.siteCheck, siteRefusal: c => c.message, showVerdict() {}, unlocked: () => true, guidePaint: [], WORKS_COLORS: api.WORKS_COLORS,
    $: s => s === '#overlay' ? { value: 'none' } : s === '#inspector' ? inspector : s === '#lens-list' ? lenses : placement,
    action: name => {assert.equal(name,'lenses');lenses.hidden=!lenses.hidden;},
    $$: () => [], renderer: { setSelected() {}, setTool() {}, setCustomOverlay() {}, canvas: { focus() {} } },
    hideHoverCard() {}, updateInspector() {}, updateHUD() {}, notify() {}, cancelRoadPlan() {},
    showHoverCard() {}, renderRoadPlacement() {}, renderBuildTray() {}, updateLandmarks() {}, roleIcon: k => k, nameOf: k => defs[k]?.name || k,
    portrait: () => '', paintingURL: () => '', ico: () => '', costChips: () => '', e: s => String(s), n: n => String(n), whereabouts: () => 'by the forum',
    validateCommand: (world, cmd) => validateCommand(world, { ...cmd }), undoable: (_, fn) => fn(),
    issue: cmd => { dispatches++; return command(w, { ...cmd }); },
  };
  vm.createContext(context); vm.runInContext(handlers, context);
  const before = stateHash(w), tile = eligible[0].id;
  const activeSummary = context.workDetails(api.worksImpact(w, 'well', tile, { overlay: 'risk' })).split('<details')[0];
  assert.match(activeSummary, /active.*overlay.*hidden/i, 'overlay limitation is visible without expanding details');
  assert.match(activeSummary, /after completion.*not.*health.*forecast/i, 'benefit disclaimer is not hidden in fine print');
  context.selectTile(tile);
  assert.equal(dispatches, 0);
  assert.equal(stateHash(w), before);
  assert.match(placement.innerHTML, /data-action="confirm-work"/);
  assert.match(placement.innerHTML, /Confirm/);
  assert.match(placement.innerHTML, /Cancel/);
  context.selectTile(tile);
  context.hoverTile(null); // pointer leaves canvas for confirmation
  // Refresh while the query remains open, including a disabled-to-affordable transition.
  const contentBefore=placement.innerHTML;
  let current=contentBefore, paints=0;
  Object.defineProperty(placement,'innerHTML',{get:()=>current,set:value=>{current=value;paints++;}});
  context.hoverTile(null);
  assert.equal(paints,0,'a stable preview must not detach the confirm target during a tap');
  const refresh = main.match(/function updateHUD\([^]*?\n}\n/)[0];
  assert.match(refresh, /if \(worksPlacement\.pending\) hoverTile\(null\)/, 'day and shared-world refresh update pending work');
  const refreshWork = () => vm.runInContext(refresh.match(/if \(worksPlacement\.pending\) hoverTile\(null\);/)[0],context);
  w.treasury=0;refreshWork();
  assert.match(placement.innerHTML, /disabled/);
  w.treasury=3200;refreshWork();
  assert.doesNotMatch(placement.innerHTML, /disabled/);

  assert.equal(context.worksPlacement.pending.tile, tile);
  assert.match(placement.innerHTML, /data-action="confirm-work"/);
  w.treasury = 0;
  context.confirmWorkPlacement();
  assert.equal(dispatches, 0, 'changed affordability is validated before dispatch');
  assert.match(placement.innerHTML, /disabled/);
  w.treasury = 3200;
  context.confirmWorkPlacement(); context.confirmWorkPlacement();
  assert.equal(dispatches, 1);
  assert.equal(w.map.tiles[tile].building.type, 'well');
  assert.equal(context.tool, null, 'confirmed touch placement cannot leak into a second build');
  context.tool = 'well'; context.placementPointer = 'mouse';
  context.hoverTile(null);
  context.tool='road';context.hoverTile(null);
  assert.doesNotMatch(placement.innerHTML,/tap to preview/i,'single roads do not require a separate confirmation');
  context.tool='well';
  context.selectTile(eligible[1].id);
  assert.equal(dispatches, 2, 'ordinary desktop click still builds immediately');
  context.placementPointer = 'touch';
  context.selectTile(eligible[2].id);
  context.issue = () => { dispatches++; return { ok: false, pending: true }; };
  context.remote.view = {};
  context.confirmWorkPlacement(); context.confirmWorkPlacement();
  assert.equal(dispatches, 3, 'shared-server dispatch is also one-shot');
  assert.equal(w.map.tiles[eligible[2].id].building, null, 'pending server command never mutates the client world');
  context.selected = tile;
  context.chooseTool('well');
  assert.ok(lenses.hidden,'an expanded lens menu must not cover Cancel when comparing sites');
  assert.equal(context.selected, null, 'choosing a service by touch dismisses the old inspector so it cannot cover placement');
});

test('canvas pointer wiring recognizes touch and preserves placement during camera rotation', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const names = ['workPointerDown', 'workPointerMove', 'workPointerUp'];
  const handlers = names.map(name => {
    const found = main.match(new RegExp(`function ${name}\\([^]*?\\n}\\n`));
    assert.ok(found, `input handler ${name} exists`);
    return found[0];
  }).join('\n');
  let cancels = 0;
  const context = { placementPointer: 'mouse', workRightStart: null, tool: 'well', clearTool: () => { cancels++; } };
  vm.createContext(context); vm.runInContext(handlers, context);
  context.workPointerDown({ pointerType: 'touch', button: 0 });
  assert.equal(context.placementPointer, 'touch');
  const right = { pointerType: 'mouse', button: 2, pointerId: 7, clientX: 100, clientY: 100 };
  context.workPointerDown(right);
  assert.equal(cancels, 0, 'right down is allowed through to the renderer for orbit');
  context.workPointerMove({ ...right, clientX: 130 });
  context.workPointerUp({ ...right, clientX: 130 });
  assert.equal(cancels, 0, 'right drag rotates without cancelling a pinned preview');
  context.workPointerDown(right); context.workPointerMove({ ...right, clientX: 130 }); context.workPointerUp(right);
  assert.equal(cancels, 0, 'out-and-back camera rotation also retains the preview');
  context.workPointerDown(right); context.workPointerUp(right);
  assert.equal(cancels, 1, 'ordinary right click still cancels');
  assert.match(main, /addEventListener\('pointerdown', workPointerDown, true\)/);
  assert.match(main, /addEventListener\('pointerup', workPointerUp/);
  assert.match(main, /case 'confirm-work': confirmWorkPlacement\(\)/);
});
test('the first site for a work is the one a search of every parcel finds, and a refusal for the whole town ends the search', () => {
  const w = town(), defs = getBuildings(w);
  for (const key of Object.keys(defs).filter(k => defs[k].placeable)) assert.equal(api.firstSite(w, key), w.map.tiles.find(t => api.siteCheck(w, key, t.id).ok) ?? null, key);
  let asked = 0; const open = w.map.tiles.filter(t => t.owner === 'public' && !t.building && !t.road && t.terrain === 'grass'), counted = { *[Symbol.iterator]() { for (const t of open) { asked++; yield t; } } };
  w.treasury = 0; assert.ok(open.length > 1); assert.equal(api.firstSite(w, 'market', counted), null); assert.equal(asked, 1);
});
