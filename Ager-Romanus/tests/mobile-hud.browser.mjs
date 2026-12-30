import {openOffline,fixtureNavigation} from './helpers/offline.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {mkdir} from 'node:fs/promises';
const PAGE=pathToFileURL(resolve('dist/Ager Romanus.html')).href;

test('mobile HUD install hook is present and wires a phone navigation surface', async () => {
  const browser = await chromium.launch({headless: true});
  let errors = [];
  try {
    const page = await browser.newPage({offline:true,hasTouch:true,viewport: {width: 390, height: 844}});
    page.on('pageerror', e => errors.push(e.message));
    const external=[];page.on('request',r=>{if(/^https?:/.test(r.url()) && !fixtureNavigation(r,PAGE))external.push(r.url())});
    page.setDefaultTimeout(45000);
    await page.addInitScript(()=>localStorage.setItem('ager-romanus.settings.v1',JSON.stringify({graphicsQuality:'canvas',audio:false,guide:true})));
    await openOffline(page,PAGE);
    await page.waitForSelector('[data-action="new"]', {timeout: 8000});

    const hasHook = await page.evaluate(() => {
      try {
        return typeof installMobileHUD === 'function' &&
          typeof window.__AGER_MOBILE_HUD === 'undefined' &&
          document.documentElement.ownerDocument === document;
      } catch {
        return false;
      }
    });
    assert.equal(hasHook, true, 'src/mobile-hud.js must expose installMobileHUD() before the page finishes loading');

    await page.locator('[data-action="new"]').click();
    await page.getByRole('button', {name: /^Enter /, exact: true}).click();
    await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0, {timeout: 5000});

    if(await page.locator('#modal').isVisible())await page.keyboard.press('Escape');
    const mobile = await page.evaluate(() => {
      const root = document.querySelector('[data-mobile-hud]');
      const tray = document.querySelector('[data-mobile-tray]');
      const ledger = document.querySelector('.ledger');
      const guide = document.getElementById('guide');
      return {
        root: !!root,
        tray: !!tray,
        trayLabel: tray?.getAttribute('aria-label'),
        ledgerCompact: ledger.offsetParent!==null&&ledger.getBoundingClientRect().height<=46&&ledger.scrollWidth<=ledger.clientWidth,
        guideVisible: guide && guide.offsetParent !== null,
        resourceRow: {
          timber: !!document.getElementById('timber'),
          stone: !!document.getElementById('stone'),
          timberRect: document.getElementById('timber')?.getBoundingClientRect(),
          stoneRect: document.getElementById('stone')?.getBoundingClientRect()
        }
      };
    });
    assert.equal(mobile.root, true, 'installMobileHUD() must add a [data-mobile-hud] root on phones');
    assert.equal(mobile.tray, true, 'installMobileHUD() must add a [data-mobile-tray] sheet on phones');
    assert.equal(mobile.trayLabel, 'Phone controls', 'the mobile tray must announce itself to screen readers');
    assert.equal(mobile.ledgerCompact, true, 'the resources must stand in one compact row on a 390×844 phone, none of them cut');
    assert.equal(mobile.guideVisible, false, 'the tutorial card must not block phone controls');
    assert.equal(mobile.resourceRow.timber, true, 'the resource row must keep the timber control');
    assert.equal(mobile.resourceRow.stone, true, 'the resource row must keep the stone control');

    const touchTargets = await page.evaluate(() => {
      const tray = document.querySelector('[data-mobile-tray]');
      if (!tray) return [];
      const buttons = Array.from(tray.querySelectorAll('button,touch-area'));
      return buttons.map(b => ({label: b.getAttribute('aria-label') || b.textContent.trim(), rect: b.getBoundingClientRect()}));
    });
    assert.ok(touchTargets.length >= 2, 'the mobile tray must expose at least two touch targets');
    for (const t of touchTargets) {
      assert.ok(t.rect.width >= 44 && t.rect.height >= 44, `${t.label} must be at least 44×44 on a phone`);
    }

    const out=process.env.AR_SHOTS||'artifacts/mobile';await mkdir(out,{recursive:true});
    const shot=label=>page.screenshot({path:resolve(out,label+'.png')});
    const tap=sel=>page.locator(sel).tap();
    const clear=async selector=>{
      const boxes=await page.locator(selector).evaluateAll(els=>els.map(el=>{
        const r=el.getBoundingClientRect();return [el.getAttribute('aria-label')||el.dataset.flow||el.id,r.width,r.height,[.2,.5,.8].every(y=>[.2,.5,.8].every(x=>el.contains(document.elementFromPoint(r.x+x*r.width,r.y+y*r.height))))];
      }));
      assert.ok(boxes.length);for(const [id,w,h,hit] of boxes)assert.ok(w>=44&&h>=44&&hit,`${selector}: ${id} ${w}x${h} hit=${hit}`);
    };
    await shot('phone');
    for(const width of [390,320]){
      await page.setViewportSize({width,height:width===390?844:690});
      await clear('[data-mobile-tray] button, #pause, .ledger [data-flow], #hud-fold, .scales button, #lens-toggle');
      await tap('[data-sheet="guide"]');await page.locator('#guide').waitFor({state:'visible'});await page.locator('#guide').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));await clear('#guide > button');await shot('guide-'+width);
      await tap('[data-sheet="time"]');assert.ok(!await page.locator('#guide').isVisible());await clear('.speeds button');
      await tap('[data-sheet="build"]');assert.ok(!await page.locator('.speeds').isVisible());
      await tap('[data-category="water"]');await page.locator('#build-flyout').waitFor({state:'visible'});await shot('works-'+width);assert.equal(await page.locator('.tip:visible').count(),0,'automatic first-card tooltip covers the work title after touch');
      await tap('#build-tray [data-tool="well"]');assert.ok(!await page.locator('#build-flyout').isVisible());
      await page.keyboard.press('Escape');await tap('#hud-fold');assert.ok(!await page.locator('.ledger').isVisible());await tap('#hud-fold');
      await tap('[data-view-level="hinterland"]');assert.equal(await page.evaluate(()=>__AGER__.view()),'hinterland');
      await tap('[data-view-level="city"]');await tap('#pause');await page.waitForFunction(()=>document.querySelector('#pause').ariaLabel==='Pause');
      await tap('#pause');await page.waitForFunction(()=>document.querySelector('#pause').ariaLabel==='Resume');
      await shot('town-'+width);
    }
    await page.setViewportSize({width:1440,height:900});assert.ok(!await page.locator('[data-mobile-tray]').isVisible());
    await clear('.rail button');await tap('.rail [data-panel="settings"]');assert.ok(await page.locator('#modal').isVisible());
    await page.keyboard.press('Escape');await page.setViewportSize({width:390,height:844});await clear('[data-mobile-tray] button');
    // Every switch of the settings, down to the last, leaves the title of the page and its way out where they are.
    await tap('.rail [data-panel="settings"]');const switches=page.locator('#modal-body label:has(input[type=checkbox])'),count=await switches.count();assert.ok(count>9);
    for(let i=0;i<count;i++){await switches.nth(i).tap();assert.equal(await page.locator('#modal').evaluate(el=>el.scrollTop),0,`switch ${i+1} of ${count} drags the page along`);}
    assert.deepEqual(external,[]);
    assert.deepEqual(errors, [], 'no uncaught errors from the mobile HUD bootstrap on a phone');
  } finally {
    await browser.close();
  }
});
