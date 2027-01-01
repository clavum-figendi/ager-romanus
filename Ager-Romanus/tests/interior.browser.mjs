// Within doors: the way in is offered at a door, Enter goes in and out, the card names the household, pointing at
// a thing names it, stepping back over the threshold returns to the street, and none of it touches the campaign.
import { oldTown } from './helpers/free-page.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173');
  await oldTown(page);await page.locator('[data-action="new"]').click(); await page.getByRole('button', { name: /^Enter /, exact: true }).click();
  await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0, null, { timeout: 20000 });
  if ((await page.evaluate(() => __AGER__.graphics()?.mode)) !== 'webgl') { console.log('Interior browser SKIP: no WebGL in this browser.'); process.exit(0); }
  const hash = await page.evaluate(() => __AGER__.hash());
  const doors = await page.evaluate(() => __AGER__.snapshot().map.tiles.filter(t => t.building?.progress >= 100).map(t => ({ id: t.id, x: t.x, y: t.y, type: __AGER__.interiorOf(t.id)?.type })).filter(t => t.type));
  const kinds = new Set(doors.map(d => d.type));
  for (const k of ['domus', 'casa', 'horreum', 'templum']) assert.ok(kinds.has(k), `Ostia has a ${k}`);
  assert.equal(await page.evaluate(() => __AGER__.interior()), null);

  await page.locator('.scales [data-action="walk"]').click();
  await page.waitForFunction(() => __AGER__.walk() !== null);
  // The south approach lies inside the adjoining temple. Use the road north of the granary,
  // as in the model test, and check the walker reached it before trying the door.
  const granary = doors.find(d => d.type === 'horreum');
  const beside = await page.evaluate(({ x, y, id }) => {
    const { map } = __AGER__.snapshot();
    if (!map.tiles[id - map.width]?.road) return false;
    const at = __AGER__.walk({ x: x + .5, z: y - .45, heading: 0, pitch: 0 });
    return Math.hypot(at.x - x - .5, at.z - y + .45) < .1;
  }, granary);
  assert.ok(beside, 'a place to stand by the granary');
  await page.waitForFunction(() => !document.querySelector('#walk-door').hidden, null, { timeout: 5000 });
  assert.match(await page.locator('#walk-door').textContent(), /Go into the granary/);

  // Enter goes in; the strip and the card change; the calendar has not moved.
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => __AGER__.interior()?.type === 'horreum');
  assert.equal(await page.evaluate(() => document.body.classList.contains('indoors')), true);
  assert.equal(await page.locator('#walk-house').isVisible(), true);
  assert.match(await page.locator('#walk-house').textContent(), /Horreum.*The public granary.*Grain in store/s);
  assert.match(await page.locator('#walk-place').textContent(), /^In the granary/);
  // The card folds to its heading and opens again.
  assert.equal(await page.locator('#walk-house dl').isVisible(), true, 'open on a wide screen');
  await page.locator('#walk-house .walk-fold').click();
  assert.equal(await page.locator('#walk-house dl').isVisible(), false); assert.equal(await page.locator('#walk-house .walk-fold').getAttribute('aria-expanded'), 'false');
  assert.equal(await page.locator('#walk-house b').isVisible(), true, 'the heading stays');
  await page.locator('#walk-house .walk-fold').click();
  assert.equal(await page.locator('#walk-house dl').isVisible(), true);
  assert.match(await page.locator('.walk-leave').textContent(), /Back to the street/);
  assert.equal(await page.locator('#walk-door').isVisible(), false);
  // Keys walk; furniture stops the walker.
  const before = await page.evaluate(() => __AGER__.interior());
  await page.keyboard.down('w');
  await page.waitForFunction(z => __AGER__.interior().z > z + .2, before.z);
  await page.keyboard.up('w');
  const after = await page.evaluate(() => __AGER__.interior());
  assert.ok(after.z > before.z + .2, 'walked into the hall'); assert.ok(after.z < 2.4, 'and stopped at the scales');
  // Pointing at a thing names it.
  const frame = await page.evaluate(() => { __AGER__.walk({ x: 0, z: 1, heading: 0, pitch: .12 }); return __AGER__.graphics().frames; });
  await page.waitForFunction(f => __AGER__.graphics().frames > f, frame);
  await page.mouse.move(640, 430); await page.mouse.move(642, 432);
  await page.waitForFunction(() => /Trutina/.test(document.querySelector('#walk-seen')?.textContent ?? ''), null, { timeout: 8000 });
  await page.screenshot({ path: 'artifacts/interior-horreum.png' });
  // Enter comes out again, turned to face the street.
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => __AGER__.interior() === null);
  assert.equal(await page.evaluate(() => document.body.classList.contains('indoors')), false);
  assert.equal(await page.locator('#walk-house').isVisible(), false);
  assert.match(await page.locator('.walk-leave').textContent(), /Back to the map/);
  assert.ok(await page.evaluate(() => __AGER__.walk()) !== null, 'still on foot');

  // The player's own house: an atrium; walking back over the threshold leaves it.
  const own = doors.find(d => d.type === 'domus');
  assert.ok(await page.evaluate(id => __AGER__.enterDoor(id), own.id));
  const house = await page.evaluate(() => __AGER__.interior());
  assert.equal(house.type, 'domus'); assert.ok(house.rooms.includes('atrium') && house.rooms.includes('tablinum'));
  assert.match(await page.locator('#walk-house').textContent(), /Domus/);
  await page.evaluate(() => __AGER__.walk({ x: 0, z: 6, heading: 0, pitch: -.1 })); await page.waitForTimeout(700);
  assert.equal((await page.evaluate(() => __AGER__.interior())).room, 'atrium');
  await page.screenshot({ path: 'artifacts/interior-atrium.png' });
  await page.evaluate(() => __AGER__.walk({ x: 0, z: .5, heading: Math.PI }));
  await page.keyboard.down('w'); await page.waitForFunction(() => __AGER__.interior() === null, null, { timeout: 8000 }); await page.keyboard.up('w');
  assert.equal(await page.evaluate(() => document.body.classList.contains('indoors')), false);

  // A townsman's house has someone to speak for it. Escape goes out to the street first, then to the map.
  const casa = doors.find(d => d.type === 'casa');
  assert.ok(await page.evaluate(id => __AGER__.enterDoor(id), casa.id));
  const said = await page.evaluate(() => __AGER__.interior().voice);
  assert.ok(said?.latin && said.text.length > 10);
  assert.match(await page.locator('#walk-house blockquote').textContent(), new RegExp(said.latin.replace(/[.?]/g, '\\$&')));
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => __AGER__.interior() === null);
  assert.ok(await page.evaluate(() => __AGER__.walk()) !== null);
  // Leaving the walk from indoors puts everything away.
  assert.ok(await page.evaluate(id => __AGER__.enterDoor(id), casa.id));
  await page.locator('.scales [data-view-level="hinterland"]').evaluate(el => el.click());
  assert.equal(await page.evaluate(() => __AGER__.walk()), null);
  assert.equal(await page.evaluate(() => document.body.classList.contains('indoors') || document.body.classList.contains('walk')), false);
  assert.equal(await page.locator('#walk-house').isVisible(), false);

  // From the map: select a house, and the inspector offers the way in.
  await page.evaluate(() => document.querySelector('.scales [data-view-level="city"]')?.click());
  const spot = await page.evaluate(d => { __AGER__.focus(d.x + .5, d.y + .5, 24); return __AGER__.screenForTile(d.id); }, casa);
  await page.waitForTimeout(400); await page.mouse.click(spot.x, spot.y);
  await page.locator('[data-action="walk-inside"]').click();
  await page.locator('#rounds [data-round="pace"]').evaluateAll(bs => bs[0]?.click());
  await page.waitForFunction(() => __AGER__.interior()?.type === 'casa', null, { timeout: 90000 });
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
  await page.waitForFunction(() => __AGER__.walk() === null);

  assert.equal(await page.evaluate(() => __AGER__.hash()), hash, 'going indoors changes nothing in the campaign');

  // The audience. A petition arrives; it waits as a man in the magistrate's own atrium; answered to his face, it
  // is answered in council, and he goes out by the door.
  await page.keyboard.press('4'); if (await page.evaluate(() => __AGER__.snapshot().day) === 0) await page.keyboard.press('Space');
  await page.waitForFunction(() => __AGER__.snapshot().decisions.length > 0, null, { timeout: 120000, polling: 40 });
  await page.keyboard.press('Space'); await page.waitForTimeout(300);
  for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(120); }
  const petition = await page.evaluate(() => __AGER__.snapshot().decisions[0]);
  // At night his door is shut, and he is told so. Let it grow light, then.
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('c'); await page.locator('#modal-body [data-action="audience"], .panel [data-action="audience"]').first().click(); await page.waitForTimeout(250);
    if (!await page.locator('#modal').isVisible()) break;
    assert.match(await page.locator('#modal').innerText(), /your door is shut/); await page.keyboard.press('Escape'); await page.keyboard.press('Space'); await page.waitForTimeout(300); await page.keyboard.press('Space');
  }
  await page.locator('#rounds [data-round="pace"]').evaluateAll(bs => bs[0]?.click());
  await page.waitForFunction(() => __AGER__.interior()?.type === 'domus', null, { timeout: 90000 });
  const inside = await page.evaluate(() => __AGER__.interior()), waits = inside.people.find(p => p.petition === petition.id);
  assert.ok(waits, 'the petitioner is in the atrium'); assert.equal(inside.figures, inside.people.length, 'everyone listed is drawn');
  assert.match(await page.locator('#walk-house').textContent(), /waits? in the atrium/i);
  assert.equal(await page.locator('#walk-audience').isVisible(), false, 'nothing is said across the room');
  await page.evaluate(p => __AGER__.walk({ x: p.x, z: p.z - 1.15, heading: 0, pitch: 0 }), waits);
  await page.waitForFunction(id => __AGER__.interior()?.near === id, waits.id, { timeout: 5000 });
  await page.waitForFunction(() => !document.querySelector('#walk-audience').hidden);
  assert.ok((await page.locator('#walk-audience').textContent()).includes(petition.title));
  assert.equal(await page.locator('#walk-audience .choice').count(), petition.choices.length);
  await page.screenshot({ path: 'artifacts/interior-audience.png' });
  await page.locator(`#walk-audience .choice[data-choice="${petition.choices.at(-1).id}"]`).click();
  await page.waitForFunction(id => !__AGER__.snapshot().decisions.some(d => d.id === id), petition.id, { timeout: 5000 });
  // Another petitioner may be waiting behind him, and steps up.
  await page.waitForFunction(title => { const card = document.querySelector('#walk-audience'); return card.hidden || !card.textContent.includes(title); }, petition.title, { timeout: 5000 });
  await page.waitForFunction(n => __AGER__.interior().figures < n, inside.figures, { timeout: 40000 });
  assert.ok(!(await page.evaluate(() => __AGER__.interior().people)).some(p => p.petition === petition.id), 'answered, he has gone');

  assert.deepEqual(errors, []);
  console.log('Interior browser PASS: the door offered, Enter in and out, the card, naming by pointing, the threshold, Escape, leaving from indoors, the way in from the map, state hash unchanged by looking; a petition answered face to face in the atrium.');
} finally { await browser.close(); }
