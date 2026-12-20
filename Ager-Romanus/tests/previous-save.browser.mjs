// Pass a downloaded older HTML release as the first argument when it lives outside Git.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {openOffline} from './helpers/offline.mjs';
import {loadWorld,stateHash} from '../src/sim.js';

const previous = process.argv[2] || '../Ager-Romanus-1.76.0.html';
const browser = await chromium.launch();
try {
  const tab = async file => {
    const page = await browser.newPage({offline:true});
    await page.addInitScript(()=>localStorage.setItem('ager-romanus.settings.v1',
      JSON.stringify({guide:false,audio:false,graphicsQuality:'canvas'})));
    await openOffline(page,pathToFileURL(resolve(file)).href);
    return page;
  };
  const old = await tab(previous);
  await old.click('[data-action="new"]');
  await old.getByRole('button',{name:/^Enter /}).click();
  await old.click('[data-speed="5"]');
  await old.waitForFunction(()=>__AGER__.snapshot().day>=5);
  await old.click('#pause');
  await old.click('.rail [data-panel="settings"]');
  const hash = await old.evaluate(()=>__AGER__.hash());
  const download = old.waitForEvent('download');
  await old.click('[data-action="download-save"]');
  const bytes = await readFile(await (await download).path());
  assert.equal(stateHash(loadWorld(bytes.toString())),hash);
  await old.close();
  const current = await tab('dist/Ager Romanus.html');
  await current.locator('#import-file').setInputFiles({
    name:'previous.rsave',mimeType:'application/json',buffer:bytes
  });
  await current.waitForFunction(h=>window.__AGER__?.hash()===h,hash);
  const day = await current.evaluate(()=>__AGER__.snapshot().day);
  await current.click('[data-speed="5"]');
  await current.waitForFunction(d=>__AGER__.snapshot().day>d,day);
  console.log(previous,'loaded at day',day,'with matching hash',hash,'and resumed');
} finally { await browser.close(); }
