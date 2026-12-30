// Follow a dated commission and an imagined city from the chooser all
// the way to settlement without injecting orders or modifying the world.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { openOffline } from './helpers/offline.mjs';
import { CHARTERS, yearsOf } from '../src/founding.js';
import { RECORDS } from '../src/polity/state.js';

const count = RECORDS.filter(r => !r.id.startsWith('generated-')).length +
  Object.keys(CHARTERS).flatMap(yearsOf).length;
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const faults = [];
const file = new URL('../dist/Ager Romanus.html',import.meta.url).href;
try {
  for (const [width, height, town, year] of [[1366,800,'Tarraco',197],[390,844,'Greek city of Sicily',60]]) {
    const mobile = width < 500;
    const page = await browser.newPage({ viewport:{width,height}, hasTouch:mobile, isMobile:mobile });
    page.setDefaultTimeout(90000);
    page.on('pageerror', err => faults.push(err.message));
    await page.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({graphicsQuality:'canvas',audio:false})));
    const $ = sel => page.locator(sel), click = sel => $(sel).click();
    const shot = async name => {
      await page.evaluate(() => Promise.all([...document.querySelectorAll('dialog[open]')].flatMap(d => d.getAnimations({subtree:true}).filter(a => a.effect.getTiming().iterations === 1).map(a => a.finished.catch(()=>{})))));
      const wide = await page.evaluate(() => [...document.querySelectorAll('dialog[open]')].some(d => d.scrollWidth > d.clientWidth + 1));
      assert.equal(wide,false,`${name} too wide at ${width}`);
      if (process.env.AGER_SHOTS) await page.screenshot({path:`${process.env.AGER_SHOTS}/${width}-${name}.jpg`,quality:92});
    };
    if (process.env.AGER_LIVES_URL) await page.goto(process.env.AGER_LIVES_URL);
    else await openOffline(page, file, {waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => window.__AGER__ != null);
    await click('#show-years');
    assert.equal(await $('[data-life]').count(),count);
    await $('.openings input').fill('zzzz');
    await click('[data-clear]');
    await click('[data-lot]');
    await $('.openings input').fill(town);
    await $('[data-life]').filter({hasText:year+' BCE'}).click();
    await shot('years');
    await click('[data-choose]');
    await click('[data-action=new]');
    if (mobile) {
      assert.equal(await $('input[name=charter]:checked').inputValue(),'greek');
      assert.equal(await $('input[name=year]:checked').inputValue(),String(year));
      await $('#survey-site').selectOption('headland');
      assert.match(await $('.survey-climate').textContent(),/headland · Sicily/i);
      await click('[data-found=found]');
    }
    await $('dialog.arrival').waitFor();
    assert.equal(await page.evaluate(() => __AGER__.snapshot().startYearBCE),year);
    if (mobile) {
      assert.equal(await page.evaluate(() => __AGER__.snapshot().options.founding.local),'land-v1');
      assert.match(await $('.arrival-trade').textContent(), /shipmasters/);
    }
    assert.ok(await $('.briefing-art').evaluate(el => el.scrollWidth <= el.clientWidth + 1 &&
      [...document.querySelectorAll('.arrival-trade svg')].every(svg => svg.clientHeight <= 38 && svg.clientWidth <= 38)));
    await shot('door');
    // The offer is on the page of the first day.
    await page.getByRole('button', { name: /^Enter / }).first().click();
    await page.waitForSelector('dialog.arrival', { state: 'detached' });
    await page.keyboard.press('d');
    await click('.pl-day .seal-invite');
    await shot('offer');
    await click('[data-weigh]');
    const confirm = $('.witness');
    assert.equal(await confirm.isDisabled(),true);
    const weights = (await $('.weight-rack strong').allTextContents()).map(Number);
    const target = Number((await $('.scale-orders').textContent()).match(/weighs (\d+) local units/)[1]);
    function solve(i,left) {
      if (i === weights.length) return left === 0 ? '' : null;
      for (const [side,sign] of [['-',0],['L',-1],['R',1]]) {
        const rest = solve(i+1,left-sign*weights[i]);
        if (rest !== null) return side + rest;
      }
      return null;
    }
    const pans = solve(0,target);
    for (let i=0;i<weights.length;i++) if (pans[i] !== '-') await click(`[data-weight="${i}"][data-side="${pans[i]}"]`);
    assert.equal(await confirm.isEnabled(),true);
    await page.waitForTimeout(500);
    await shot('balance');
    await confirm.click();
    await $('.balanced').waitFor();
    await click('[data-seal=inspect]');
    await click('[data-seal=ask]');
    assert.equal(await $('.finding').count(),2);
    await shot('clues');
    await click('[data-seal=test]');
    await shot('signed');
    await click('[data-next]');
    await $('.seal-scene[data-phase=settled]').waitFor();
    assert.equal(await page.evaluate(() => __AGER__.snapshot().day),1);
    await shot('result');
    await click('[data-meet]');
    await $('.pl-face').waitFor();
    await page.keyboard.press('Escape');
    await page.keyboard.press('d');
    await $('.pl-day .seal-invite').waitFor();
    await shot('day');
    await click('.pl-day .seal-invite');
    assert.equal(await $('.seal-scene').getAttribute('data-phase'),'settled');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.seal-scene',{state:'detached'});
    assert.equal(await page.evaluate(() => document.body.classList.contains('staged')),false);
    await page.close();
    console.log('PASS',town,year,'BCE',width);
  }
  assert.deepEqual(faults,[]);
} finally { await browser.close(); }
