import { ungoverned } from './helpers/free-page.mjs';
import {openOffline} from './helpers/offline.mjs';
// In the packaged game: the house, the register, the festal year and the villages of the territory
// are reachable from the People and Trade hubs, their buttons issue commands, and a town opened where the
// calendar runs ahead of the sun shows a civil date that is not the first of March.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { pickCampaign } from './helpers/welcome.mjs';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ offline:true, hasTouch:true, viewport: { width: 1440, height: 1000 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { if (!sessionStorage.getItem('house')) { sessionStorage.setItem('house', '1'); localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: false, audio: false, graphicsQuality: 'canvas' })); } });
  const open = async (town, era) => {
    await openOffline(page,pathToFileURL(resolve('dist/Ager Romanus.html')).href);
    await pickCampaign(page, town); if (era) { await page.locator(".office-picker summary").click(); await page.locator(`#place-card [data-era="${era}"]`).click(); }
    await ungoverned(page);await page.locator('[data-action="new"]').click(); await page.getByRole('button', { name: /^Enter /, exact: true }).click();
    await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0);
    if (await page.locator('#modal').isVisible()) await page.keyboard.press('Escape');
  };
  const realm = () => page.evaluate(() => __AGER__.snapshot().settlement.realm);
  await open('cosa-218');
  assert.match(await page.locator('#date-label').textContent(), /^Kalendae\sMartiae\s535\sAUC/);
  // The family purse opens the house.
  await page.locator('#purse').click();
  assert.equal(await page.locator('#modal-title').textContent(), 'Your house');
  assert.equal(await page.locator('.rl-kin').count(), 6, 'six persons of the house');
  const brother = (await realm()).house.members[2];
  const hash=await page.evaluate(()=>__AGER__.hash());
  assert.ok(await page.locator('.rl-head-mark').evaluateAll(bs=>bs.every(b=>b.getBoundingClientRect().height<20)), 'badges fit one line');
  for(const [width,height] of [[1440,1000],[320,680]]){
    await page.setViewportSize({width,height});
    const kin=page.locator('.family-branches');
    await kin.scrollIntoViewIfNeeded();
    if(process.env.AR_SHOTS)await page.screenshot({path:resolve(process.env.AR_SHOTS,`house-${width}.png`)});
    assert.ok(await kin.evaluate(n=>n.scrollWidth<=n.clientWidth+1&&n.getBoundingClientRect().right<=innerWidth),'kin links fit viewport');
    assert.equal(await kin.locator('ol button').count(),5,'all other family members in order');
    assert.ok(await kin.locator('button').evaluateAll(bs=>bs.every(b=>b.getBoundingClientRect().height>=44)));
  }
  await page.locator('.rl-heir').tap();
  assert.equal(await page.evaluate(()=>document.activeElement.id),`kin-${brother.id}`);
  assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);
  await page.setViewportSize({width:1440,height:1000});
  await page.locator('.rl-kin', { hasText: brother.name }).getByRole('button', { name: 'Name him to stand' }).click();
  assert.equal((await realm()).house.candidate, brother.id);
  await page.locator('.rl-kin', { hasText: brother.name }).locator('.rl-badge', { hasText: 'Named to stand' }).waitFor();
  // Succession view: the head of house is shown prominently, and the heir is visible.
  assert.equal(await page.locator('.rl-head').count(), 1, 'head of house card is shown');
  assert.equal(await page.locator('.rl-heir').count(), 1, 'heir card is shown');
  assert.equal(await page.locator('.rl-succession-order').count(), 1, 'succession order card is shown');
  // The heir is the brother (the grown son is only 16, not yet majority)
  const heirText = await page.locator('.rl-heir').textContent();
  assert.ok(heirText.includes(brother.name), `heir card shows ${brother.name}`);
  // The succession order lists the kin in order after the head
  const successionOrder = await page.locator('.rl-succession-order button').allTextContents();
  assert.ok(successionOrder.length >= 2, 'succession order lists at least two kin');
  // The register: enrol ten households of resident foreigners.
  await page.locator('#hub-tabs [data-panel="society"]').click();
  await page.locator('.ledger-nav button', { hasText: 'Households & statuses' }).click();
  assert.ok(await page.locator('.household-register tbody tr').count() >= 8);
  await page.getByRole('button', { name: /Enrol 10 households/ }).click();
  assert.equal((await realm()).enrolled, 10);
  await page.locator('.rl-badge', { hasText: '10 enrolled so far' }).waitFor();
  // The festal year, within ten days of taking office.
  await page.locator('#hub-tabs [data-panel="realm:gods"]').click();
  assert.equal(await page.locator('.rl-feasts li').count(), 12);
  await page.locator('.rl-level', { hasText: 'Lavish' }).getByRole('button').click();
  assert.equal((await realm()).sacra, 'lavish');
  assert.equal(await page.locator('.rl-feasts li.lapsed').count(), 0, 'a lavish year keeps every feast');
  // Villages of the territory: judgment goes by envoy.
  await page.evaluate(() => __AGER__.open('realm:peoples'));
  const village = page.locator('.rl-people.subject');
  assert.equal(await village.count(), 1); assert.match(await village.locator('.rl-stance').textContent(), /Your villages/);
  assert.equal(await village.getByRole('button', { name: /Declare war/ }).count(), 0, 'no war is declared on one’s own villages');
  await village.getByRole('button', { name: /Sit in judgment/ }).click();
  assert.equal(await page.evaluate(() => __AGER__.snapshot().queue.filter(e => e.type === 'errand' && e.data.command.act === 'hear').length), 1);
  await page.keyboard.press('Escape');
  await page.locator('#date').hover(); assert.match(await page.locator('#date').getAttribute('data-tip'), /Year 535 of the city[^]*Consuls at Rome: Lucius Aemilius Paullus and Marcus Livius Salinator[^]*Archon at Athens in 219\/8[^]*by the sun/);
  // The farmer's year lists the feasts where they fall by the sun.
  await page.evaluate(() => __AGER__.open('almanac'));
  assert.match(await page.locator('.vmon').first().textContent(), /Kalends of March/);
  await page.keyboard.press('Escape');
  // A town opened in 197, when the calendar ran some twelve weeks ahead of the sun.
  await open('cosa-218', 1);
  const label = await page.locator('#date-label').textContent();
  assert.doesNotMatch(label, /^Kalendae\sMartiae/, `Cosa in 197 opens on ${label}`); assert.match(label, /(Mai|Iun)\.\s557\sAUC/);
  assert.match(await page.locator('#date').getAttribute('data-tip'), /the calendar runs \d+ days ahead/);
  await page.locator('[data-view-level="hinterland"]').click(); await page.waitForTimeout(600);
  assert.deepEqual(errors, []);
  console.log('House and calendar PASS: the house, the register, the festal year, village judgment by envoy, and a civil date ahead of the sun.');
}finally { await browser.close(); }