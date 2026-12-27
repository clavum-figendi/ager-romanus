// The town on foot: entering from the map switch and from a parcel, walking by keys and by a click, the strip, photo
// mode at street level, the moon on the hour chip, and that none of it touches the campaign.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173');
  await page.locator('[data-action="new"]').click(); await page.getByRole('button', { name: /^Enter /, exact: true }).click();
  await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0, null, { timeout: 20000 });
  const webgl = (await page.evaluate(() => __AGER__.graphics()?.mode)) === 'webgl';
  if (!webgl) { console.log('Walk browser SKIP: no WebGL in this browser.'); process.exit(0); }
  const hash = await page.evaluate(() => __AGER__.hash());
  assert.equal(await page.evaluate(() => __AGER__.walk()), null);

  // From the map switch: set down by the forum, the registers put away, the strip shown.
  const street = page.locator('.scales [data-action="walk"]');
  assert.equal(await street.getAttribute('aria-pressed'), 'false');
  await street.click();
  await page.waitForFunction(() => __AGER__.walk() !== null);
  const start = await page.evaluate(() => __AGER__.walk());
  assert.ok(start.place.length > 5 && start.height < .2 && !start.raised);
  assert.equal(await page.locator('#walk-bar').isVisible(), true);
  assert.equal(await page.locator('.rail').isVisible(), false);
  assert.match(await page.locator('#walk-sky').textContent(), /Facing \w+/);
  assert.match(await page.locator('#walk-sky').textContent(), /Luna /);
  assert.equal(await page.evaluate(() => document.querySelector('.scales [data-action="walk"]').getAttribute('aria-pressed')), 'true');

  // Keys walk and turn; the registers' shortcuts are asleep.
  // Held until it shows: without a graphics card the first pictures of a walk take most of a second each, and one step turns little.
  await page.keyboard.down('ArrowLeft'); await page.waitForFunction(from => Math.abs(__AGER__.walk().heading - from) > .05, start.heading); await page.keyboard.up('ArrowLeft');
  const turned = await page.evaluate(() => __AGER__.walk());
  assert.ok(Math.abs(turned.heading - start.heading) > .05, 'the walker turned');
  const moved = (from, distance) => page.waitForFunction(({ from, distance }) => {
    const at = __AGER__.walk();
    return at && Math.hypot(at.x - from.x, at.z - from.z) > distance;
  }, { from, distance });
  await page.keyboard.down('w'); await moved(start, .05); await page.keyboard.up('w');
  const walked = await page.evaluate(() => __AGER__.walk());
  assert.ok(Math.hypot(walked.x - start.x, walked.z - start.z) > .05, 'the walker moved');
  // Holding a mouse button turns the head the way the hand goes, as in most games: right to look right, down to look down.
  for (const button of ['right', 'left']) {
    const from = await page.evaluate(() => __AGER__.walk());
    await page.mouse.move(640, 380); await page.mouse.down({ button }); await page.mouse.move(700, 380, { steps: 6 }); await page.mouse.up({ button }); await page.waitForTimeout(200);
    const to = await page.evaluate(() => __AGER__.walk());
    assert.ok(to.heading < from.heading - .1, `${button} button: the head turns right with the hand`);
  }
  const still = await page.evaluate(() => __AGER__.walk());
  await page.mouse.down({ button: 'right' }); await page.mouse.down({ button: 'left' }); await moved(still, .02); await page.mouse.up({ button: 'left' }); await page.mouse.up({ button: 'right' });
  const ahead = await page.evaluate(() => __AGER__.walk());
  assert.ok(Math.hypot(ahead.x - still.x, ahead.z - still.z) > .02, 'both buttons together walk ahead');
  await page.keyboard.press('g');
  assert.equal(await page.locator('#modal').isVisible(), false, 'no register opens from the street');

  // A click on the ground walks there; the wheel climbs.
  await page.evaluate(() => __AGER__.walk({ pitch: -.35 }));
  await page.waitForTimeout(400);
  await page.mouse.click(640, 560);
  await moved(ahead, .08);
  await page.mouse.move(640, 300); await page.mouse.wheel(0, -900); await page.waitForTimeout(300); await page.mouse.wheel(0, -900);
  await page.waitForFunction(() => __AGER__.walk().raised, null, { timeout: 5000 });
  assert.match(await page.locator('#walk-place').textContent(), /^Above the town/);

  // Photo mode at street level, with the hour slider; Escape leaves the photograph first, then the street.
  await page.keyboard.press('p');
  assert.equal(await page.locator('#photo-hour').isVisible(), true);
  assert.equal(await page.locator('#walk-bar').isVisible(), false);
  await page.evaluate(() => { const el = document.querySelector('#photo-hour input'); el.value = 900; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForFunction(() => /Vigilia/.test(__AGER__.graphics().hour));
  await page.screenshot({ path: 'artifacts/walk-night.png' });
  await page.keyboard.press('Escape');
  assert.ok(await page.evaluate(() => __AGER__.walk()) !== null, 'still on foot after leaving the photograph');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => __AGER__.walk() === null);
  assert.equal(await page.locator('.rail').isVisible(), true);
  assert.equal(await page.locator('#walk-bar').isVisible(), false);

  // From a parcel: stand where the inspector says.
  const house = await page.evaluate(() => { const t = __AGER__.snapshot().map.tiles.find(t => t.building?.type === 'housing'); __AGER__.focus(t.x + .5, t.y + .5, 24); return { ...__AGER__.screenForTile(t.id), x0: t.x, y0: t.y }; });
  await page.waitForTimeout(300);
  await page.mouse.click(house.x, house.y);
  await page.locator('[data-action="walk-here"]').click();
  await page.waitForFunction(() => __AGER__.walk() !== null);
  await page.locator('#rounds [data-round="pace"]').evaluateAll(bs => bs[0]?.click());
  await page.waitForSelector('#rounds', { state: 'detached', timeout: 90000 });
  const near = await page.evaluate(() => __AGER__.walk());
  assert.ok(Math.hypot(near.x - house.x0 - .5, near.z - house.y0 - .5) < 2.5, 'set down beside the parcel, not inside the house');
  // Leaving the town view ends the walk.
  await page.keyboard.press('f');
  await page.waitForFunction(() => __AGER__.walk() === null);
  await street.click(); await page.waitForFunction(() => __AGER__.walk() !== null);
  await page.evaluate(() => document.querySelector('.scales [data-view-level="hinterland"]').click());
  assert.equal(await page.evaluate(() => __AGER__.walk()), null);
  assert.equal(await page.evaluate(() => document.body.classList.contains('walk')), false);

  assert.equal(await page.evaluate(() => __AGER__.hash()), hash, 'walking changes nothing in the campaign');
  assert.deepEqual(errors, []);
  console.log('Walk browser PASS: entry from switch and parcel, keys, click-to-walk, climb, photo at street level, leaving, state hash unchanged.');
} finally { await browser.close(); }
