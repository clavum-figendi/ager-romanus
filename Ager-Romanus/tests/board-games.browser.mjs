// The board games as a player meets them: from the title page with a mouse, with keys and with a thumb, whole games to the last word,
// at a friend's table in a campaign and at a host's abroad. The player's moves are thought out by the game's own opponent.
import { oldTown } from './helpers/free-page.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true }), url = process.env.GAME_URL || 'http://127.0.0.1:4173', wait = { timeout: 180000 };
const listen = page => { const errors = []; page.on('pageerror', e => errors.push(e.message)); return errors; };
const seated = page => page.waitForFunction(() => window.__AGER_BOARD__ && (!__AGER_BOARD__.busy || document.querySelector('[data-do="throw"]')), null, wait);
/** Chooses a board on the title page and sits down with `level`. */
async function sit(page, game, level = 'easy') { await page.goto(url); await page.locator('#pastimes').click(); await page.locator(`[data-pastime="${game}"]`).click(); await page.locator(`.stage-plan input[value="${level}"]`).check({ force: true }); await page.locator('.stage-plan [data-go]').click(); await seated(page); }
/** Plays on until a card says how it ended, and returns what it says. */
async function playOut(page, game) {
  for (let t = Date.now(); Date.now() - t < 420000; await page.waitForTimeout(40)) {
    const said = await page.evaluate(async game => {
      const B = window.__AGER_BOARD__, card = document.querySelector('.board-card'); if (!card.hidden) return card.innerText; const cast = document.querySelector('[data-do="throw"]'); if (cast) { cast.click(); return ''; } if (B.busy) return '';
      const rules = (await import('./src/boards/opponents.js')).RULES[game], m = rules.think(B.state, { ms: 40, depth: 2 }); if (game === 'latrunculi') { if (rules.placing(B.state)) { document.querySelector('[data-do="rest"]').click(); return ''; } const [a, b] = rules.unpack(m); B.touch(a); if (a !== b) B.touch(b); return ''; }
      if (game === 'scripta') { if (m[0]) B.touch(m[0] - 1); if (m[2] > 36) document.querySelector('[data-do="home"]').click(); else B.touch(m[2] - 1); return ''; } if (m[0] >= 0) B.touch(m[0]); B.touch(m[1]); return '';
    }, game);
    if (/Next round/.test(said)) await page.locator('.board-card .cta').click(); else if (said) return said;
  }
  throw Error(`${game} did not end`);
}
/** Touches every stone of the other side that cannot be taken: each time something is said, and nothing moves. */
const astray = page => page.evaluate(() => { const B = __AGER_BOARD__, was = B.state, hint = document.querySelector('.board-hint'), silent = []; for (const s of B.stones) if (s.side === 1 && !s.tied && !Array.isArray(s.at)) { hint.textContent = ''; B.touch(s.at); if (!hint.textContent) silent.push(s.at); } return { moved: B.state !== was, silent }; });
/** Where a place of the board lies in the window. */
const at = (page, q) => page.evaluate(q => { const { scene } = __AGER_BOARD__, r = document.querySelector('.tabula canvas').getBoundingClientRect(); let best = null, near = 1e9; for (let y = 4; y < r.height; y += 6) for (let x = 4; x < r.width; x += 6) if (scene.pick(x, y) === q) { const p = scene.point(x, y), [u, v] = scene.where(q), d = Math.hypot(p.x - u, p.z - v); if (d < near) { near = d; best = [x, y]; } } return best; }, q);
const steady = page => page.waitForFunction(() => { const c = __AGER_BOARD__.scene.camera.position, was = window.__eye; window.__eye = c.toArray(); return was && Math.hypot(...was.map((v, i) => v - window.__eye[i])) < 2e-4; }, null, { ...wait, polling: 400 });
const inside = page => page.evaluate(() => [...document.querySelectorAll('.tabula button, .tabula .board-side, .stage-plan[open] button')].filter(b => b.offsetParent).map(b => b.getBoundingClientRect()).every(r => r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1));
try {
  // ── One submenu holds the race, the boards and the rest (pastimes.browser.mjs) ──
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errors = listen(page); await page.goto(url); assert.equal(await page.locator('.welcome-actions #free-race').count(), 0); await page.locator('#pastimes').click(); await page.locator('.pastimes').waitFor();
    assert.deepEqual(await page.locator('[data-pastime]').evaluateAll(bs => bs.map(b => b.dataset.pastime)), ['race', 'play', 'munus', 'latrunculi', 'scripta', 'lapilli', 'tali', 'micare']); assert.ok(await page.locator('.pastime img').evaluateAll(is => is.every(i => i.naturalWidth > 600)), 'each with its picture');
    for (const id of ['race', 'scripta']) { await page.locator(`[data-pastime="${id}"]`).click(); await page.locator('.stage-plan [data-back]').click(); await page.locator('.pastimes').waitFor(); } await page.locator('.pastimes [data-x]').click(); assert.equal(await page.locator('dialog[open]').count(), 0); assert.deepEqual(errors, []); await page.close();
  }
  // ── Three pebbles with the mouse, by touching and by dragging; then to the end, and again ──
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errors = listen(page); await sit(page, 'lapilli'); await steady(page);
    await page.mouse.click(...await at(page, 4)); assert.match(await page.locator('.board-hint').innerText(), /may not go to the middle/); assert.equal(await page.evaluate(() => __AGER_BOARD__.state.own[0]), 0, 'the first stone may not go to the middle');
    await page.mouse.click(...await at(page, 0)); await page.waitForFunction(() => __AGER_BOARD__.state.own[0] === 1, null, wait); await page.waitForFunction(() => !__AGER_BOARD__.busy, null, wait); await page.locator('[data-do="undo"]').click(); await page.waitForFunction(() => !__AGER_BOARD__.busy && !__AGER_BOARD__.state.own[0] && !__AGER_BOARD__.state.own[1], null, wait);
    assert.match(await playOut(page, 'lapilli'), /Get up from the table/); await page.screenshot({ path: 'artifacts/board-lapilli.png' }); await page.locator('[data-do="again"]').click(); await page.waitForFunction(() => !__AGER_BOARD__.busy, null, wait); assert.deepEqual(await page.evaluate(() => __AGER_BOARD__.score), [0, 0]);
    await page.keyboard.press('Escape'); await page.locator('.board-card [data-do="leave"]').click(); await page.locator('.board-plan').waitFor(wait); assert.equal(await page.locator('.stage').count(), 0); assert.deepEqual(errors, []); await page.close();
  }
  // ── Little soldiers with keys alone, a stone dragged, the rules read, and a game against the learner ──
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errors = listen(page); await sit(page, 'latrunculi'); await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowRight'); assert.match(await page.locator('.board-hint').innerText(), /^[A-H][1-8]: free/); await page.keyboard.press('Enter'); await page.waitForFunction(() => __AGER_BOARD__.state.hand[0] === 15 && !__AGER_BOARD__.busy, null, wait);
    await page.locator('[data-do="rest"]').click(); await page.waitForFunction(() => !__AGER_BOARD__.state.hand[1] && !__AGER_BOARD__.busy, null, wait); await steady(page);
    assert.deepEqual(await astray(page), { moved: false, silent: [] }); const shut = await page.evaluate(async () => { const { RULES } = await import('./src/boards/opponents.js'), { state, touch, stones } = __AGER_BOARD__, may = RULES.latrunculi.moves(state).map(RULES.latrunculi.unpack), [from] = may.find(([a, b]) => a !== b), far = [...Array(64).keys()].find(q => !stones.some(s => s.at === q) && !may.some(([a, b]) => a === from && b === q)); touch(from); touch(far); return document.querySelector('.board-hint').textContent; }); assert.match(shut, /cannot stop there/);
    const [from, to] = await page.evaluate(async () => { const rules = (await import('./src/boards/opponents.js')).RULES.latrunculi; return rules.moves(__AGER_BOARD__.state).map(rules.unpack).find(([a, b]) => a !== b); }), a = await at(page, from), b = await at(page, to); await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { steps: 4 }); await page.mouse.move(...b, { steps: 4 }); await page.mouse.up(); await page.waitForFunction(([a, b]) => __AGER_BOARD__.stones.some(s => s.side === 0 && s.at === b) && !__AGER_BOARD__.stones.some(s => s.at === a && s.side === 0), [from, to], wait);
    await page.locator('[data-do="rules"]').click(); for (const w of ['attested', 'inferred', 'invented']) assert.ok(await page.locator(`.board-card .sure.${w}`).count(), w); await page.locator('.board-card [data-do="on"]').click(); await page.waitForFunction(() => !__AGER_BOARD__.busy, null, wait); await page.screenshot({ path: 'artifacts/board-latrunculi.png' });
    assert.match(await playOut(page, 'latrunculi'), /has won|have won|Nobody/); await page.locator('[data-do="end"]').click(); await page.locator('.board-plan').waitFor(wait); assert.deepEqual(errors, []); await page.close();
  }
  // ── Twelve points on a phone ──
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), page = await context.newPage(), errors = listen(page); await sit(page, 'scripta'); assert.ok(await inside(page), 'every button is on the screen'); await page.locator('[data-do="throw"]').tap(); await page.waitForFunction(() => !__AGER_BOARD__.busy, null, wait); await steady(page);
    const [first] = await page.evaluate(() => __AGER_BOARD__.state.dice); assert.equal(await page.locator('.board-dice svg:not(.spent)').count(), await page.evaluate(() => __AGER_BOARD__.state.dice.length)); await page.evaluate(() => __AGER_BOARD__.touch(35)); assert.match(await page.locator('.board-hint').innerText(), /do not lead there/); await page.touchscreen.tap(...await at(page, first - 1)); await page.waitForFunction(n => __AGER_BOARD__.state.at[n] === 1, first, wait); await page.screenshot({ path: 'artifacts/board-scripta-phone.png' });
    assert.match(await playOut(page, 'scripta'), /has won|have won/); await page.locator('[data-do="end"]').tap(); await page.locator('.board-plan').waitFor(wait); assert.deepEqual(errors, []); await context.close();
  }
  // ── At a friend's in a campaign, and at a host's abroad ──
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errors = listen(page); await page.goto(url); await page.locator('[data-action="new"]').click(); await page.getByRole('button', { name: /^Enter / }).click(); await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0, null, wait);
    const friend = await page.evaluate(async () => { const { boardIssue } = await import('./src/board-games.js'), w = __AGER__.snapshot(); return w.people.find(p => boardIssue(w, p.id) === '').id; }), tie = () => page.evaluate(async id => { const { tie } = await import('./src/polity/people.js'), { HOUSE } = await import('./src/polity/state.js'); return tie(__AGER__.snapshot().people.find(p => p.id === id), HOUSE); }, friend), before = await tie();
    await page.evaluate(() => __AGER__.open('faces')); await page.locator(`#modal-body [data-face="${friend}"]`).first().click(); await page.locator('[data-action="board-with"]').click(); assert.equal(await page.locator('.challenge [data-game]').count(), 3); await page.locator('[data-game="lapilli"]').click(); await seated(page); const said = await playOut(page, 'lapilli'); assert.equal(await page.locator('[data-do="again"]').count(), 0, 'once is enough');
    await page.locator('[data-do="end"]').click(); await page.waitForFunction(() => !document.querySelector('.stage'), null, wait); assert.equal(await tie(), before + (/You have won/.test(said) ? 2 : 1)); assert.deepEqual(await page.evaluate(() => __AGER__.snapshot().journal.map(e => e.command.type)), ['board.open', 'board.close']); assert.match(await page.locator('[data-action="board-with"]').getAttribute('data-refused'), /not long ago/); assert.deepEqual(errors, []); await page.close();
  }
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errors = listen(page); await page.goto(url); await oldTown(page); await page.locator('[data-action="new"]').click(); await page.getByRole('button', { name: /^Enter / }).click(); await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0, null, wait);
    // Set down in a neighbour's town on a copy of the campaign, so that the check need not wait for the journey.
    await page.evaluate(async () => { const A = await import('./src/abroad-ui.js'), S = await import('./src/sim.js'), w = structuredClone(__AGER__.snapshot()); w.peers.visit = { to: 1, left: 0, arrive: 1, home: null, done: [], cargo: null }; S.advance(w, 1); window.__host = w; A.runAbroad(w, { issue: c => S.command(w, c), settings: { graphicsQuality: 'low' }, sound: { stage() {}, cue() {} } }); }); await page.waitForFunction(() => window.__AGER_ABROAD__, null, wait);
    await page.evaluate(() => { const { plan, scene } = __AGER_ABROAD__, s = plan.sights.find(s => s.id === 'forum'); Object.assign(scene.me, { x: s.x, z: s.z }); }); const trust = await page.evaluate(() => __host.neighbors[1].trust); await page.locator('.abroad-sight [data-act="board"]').click(wait); await page.locator('[data-game="lapilli"]').click(); await seated(page);
    await page.keyboard.press('Escape'); await page.locator('.board-card [data-do="leave"]').click(); await page.waitForFunction(() => !document.querySelector('.tabula'), null, wait); assert.ok(await page.evaluate(() => !!window.__AGER_ABROAD__), 'back in the square'); assert.equal(await page.evaluate(() => __host.neighbors[1].trust), trust, 'nothing for a game broken off'); await page.waitForFunction(() => document.querySelector('[data-aim="board"].done'), null, wait); assert.deepEqual(errors, []); await page.close();
  }
  console.log('Board games browser PASS');
} finally { await browser.close(); }
