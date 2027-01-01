// Photographs what is to be seen in a town, for tools/paint-town-plates.py to paint a picture from: each feast of the year as it is kept
// (src/scene-feasts.js), and what stands in the streets after a report (src/scene-happenings.js). The game runs from its sources on a port of
// its own; the day is moved to a dry one on which the feast falls, or the report is made on it, and the camera stands in the street before it.
// Needs Playwright and a browser:
//   node --import ./tools/playwright-system-chrome.mjs tools/render-street-plates.mjs <output dir> [feast or scene ...]
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { FEAST_NAMES } from '../src/feasts.js';
import { pickCampaign } from '../tests/helpers/welcome.mjs';

/** Where each is seen, and how: metres back from its middle and to the side (behind it where negative), the point looked at, the height of the eye in parcels, the look down, and the hour of the day. */
const USUAL = { town: 'tarraco-218', back: 6.5, side: 2.5, look: [0, 0], height: .17, pitch: -.1, hour: .36 };
const BEHIND = { back: -6.5, side: -2.5, look: [0, .6] }, ACROSS = { back: -5, side: 5.5, look: [0, .6], height: .2 }, ABOVE = { back: 7, side: -5.5, height: .26, pitch: -.16 }, HEEL = { town: 'brundisium-244' }, BAY = { town: 'puteoli-194' }, HILL = { town: 'cosa-218' }, GREEK = { town: 'sicily-agyrium' };
const VIEWS = {
  'the Kalends of March': ACROSS, 'the Quinquatrus': { ...BAY, ...ACROSS }, 'the Liberalia': ACROSS, 'the Cerialia': ACROSS, 'the Parilia': { ...HEEL, back: 9, side: 3, height: .2 }, 'the Robigalia': BEHIND,
  // What is done at midnight in the house is seen from its dark entrance.
  'the Lemuria': { ...HEEL, indoors: true, hour: .97, zoom: 2.2 },
  'the Vestalia': ACROSS, 'the Matralia': BEHIND, 'the Little Quinquatrus': ACROSS, 'the Neptunalia': ABOVE, 'the Vinalia': BEHIND, 'the Consualia': { ...BAY, ...ACROSS }, 'the Meditrinalia': ACROSS, 'the Fontinalia': { ...BAY, ...BEHIND },
  'the Armilustrium': { ...HILL, ...BEHIND }, 'the Saturnalia': { town: 'luna-177', ...BEHIND, hour: .55 }, 'the Compitalia': { ...HILL, back: 1.5, side: 4, look: [0, -3.6], zoom: 1.35 }, 'the sowing holiday': { ...ABOVE, back: 5.5, side: -4.5 }, 'the Parentalia': { ...HEEL, back: .8, side: -6.5, look: [0, .6] },
  'the games of Heracles': { ...GREEK, ...BEHIND }, 'the homecoming of Kore': { ...GREEK, ...BEHIND }, 'the sowing feast of Demeter': GREEK
};
/** The scenes of reports: a title that calls for each, and the view. */
const LUNA = { town: 'luna-177' }, COSA = { town: 'cosa-218' };
const REPORTS = {
  players: { report: 'Players at the gate', ...LUNA, ...ABOVE }, settlers: { report: 'New households', town: 'aquileia-181' }, billet: { report: 'An army will winter here', ...COSA }, leaving: { report: 'Households leave', ...COSA, zoom: 1.5 }, refuge: { report: 'Families from the hills', ...LUNA, ...ACROSS },
  queue: { report: 'Dealers hold back grain', ...BAY, ...BEHIND }, stores: { report: 'Damp and rats in the stores', ...BAY }, captives: { report: 'Captives for sale', ...BAY, ...BEHIND }, wreck: { report: 'A wreck on the shore', ...BAY }, ships: { report: 'Storm-bound ships', back: 1, side: 4, look: [-3, -9], height: .36 },
  shrine: { report: 'A country shrine needs a roof', ...LUNA }, wolves: { report: 'Wolves among the flocks', ...LUNA, back: 3.2, side: 1.5, look: [5, -3] }, school: { report: 'A teacher without pupils', ...LUNA, back: 5, side: 4.5, look: [0, -.6], height: .22 }, sacrifice: { report: 'A sacrifice', ...HEEL, ...BEHIND },
  hail: { report: 'Hail flattens the fields' }, survey: { report: 'Boundary stones' }, roadworks: { report: 'The ferry rope' }, fullers: { report: 'The fullers' }, table: { report: 'The tributum is due' }, envoys: { report: 'Envoys at the door' }, lenders: { report: 'Moneylenders', ...BEHIND }, protest: { report: 'Grumbling', ...ACROSS },
  feast: { report: 'The civic feast', ...BAY, ...ACROSS }, muster: { report: 'The men leave', ...HEEL, ...ACROSS }, porters: { report: 'A convoy comes in', ...BAY, ...ACROSS }, burial: { report: 'No burial', ...COSA, ...BEHIND, zoom: 1.35 }
};
const [out = 'feast-captures', ...asked] = process.argv.slice(2), root = resolve(import.meta.dirname, '..'), PORT = 4391;
await mkdir(out, { recursive: true });
const server = spawn(process.execPath, [resolve(root, 'tools/serve.mjs')], { cwd: root, env: { ...process.env, PORT }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise(ready => server.stdout.once('data', ready));
const browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const views = (asked.length ? asked : [...FEAST_NAMES, ...Object.keys(REPORTS)]).map(name => ({ name, ...USUAL, ...VIEWS[name], ...REPORTS[name] })), towns = Map.groupBy(views, v => v.town);
  for (const [town, list] of towns) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 800 } });
    await context.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ audio: false, guide: false, graphicsQuality: 'ultra' })));
    const page = await context.newPage(); await page.goto(`http://127.0.0.1:${PORT}/`); await pickCampaign(page, town);
    await page.locator('[data-action="new"]').click(); await page.locator('dialog.campaign-briefing button.cta').last().click(); await page.locator('#welcome').waitFor({ state: 'hidden' });
    await page.waitForFunction(() => window.__AGER__?.graphics()?.ready !== false, null, { timeout: 120000 }); await page.keyboard.press('Escape');
    for (const key of ['f', 'p']) { await page.keyboard.press(key); await page.waitForTimeout(1500); }
    await page.addStyleTag({ content: '#app>*:not(#world),#toasts,#modal-backdrop,.street-voice,[data-ui]{display:none!important}' });
    for (const v of list) {
      const day = await page.evaluate(async v => {
        const [{ feastOn }, { happenings }, { getBuildings }, { localDay }] = await Promise.all(['feasts', 'happenings', 'content', 'local-weather'].map(m => import(`/src/${m}.js`)));
        const w = __AGER__.snapshot(), M = .1; w.events = []; w.decisions = []; delete w.peers;
        if (!v.report) w.settlement.realm.sacra = 'lavish';
        for (w.day = v.day ?? 0; (v.report ? feastOn(w, w.day) : feastOn(w, w.day)?.name !== v.name) || localDay(w).rain; w.day++) if (w.day > 14600) throw Error('no dry day for ' + v.name);
        if (v.report) w.events = [{ id: 1, day: w.day, category: 'politics', severity: 'significant', title: v.report, text: '' }];
        const hour = document.querySelector('#photo-hour input'); hour.value = Math.round(v.hour * 1000); hour.dispatchEvent(new Event('input', { bubbles: true })); __AGER__.show(w);
        if (v.indoors) __AGER__.enterDoor(w.map.tiles.find(t => t.building?.type === 'housing' && __AGER__.interiorOf(t.id)?.rooms > 5).id);
        else {
          const h = happenings(w, getBuildings(w)).find(h => h.scene === (v.report ? v.name : feastOn(w, w.day).scene)), c = Math.cos(h.turn), s = Math.sin(h.turn), at = (a, b) => [h.x + (c * a + s * b) * M, h.z + (c * b - s * a) * M], [x, z] = at(v.side, v.back), [u, y] = at(...v.look);
          __AGER__.walk({ x, z, heading: Math.atan2(u - x, y - z), pitch: v.pitch, height: v.height });
        }
        return w.day;
      }, v);
      await page.waitForTimeout(9000); const file = `${v.report ? 'event' : 'feast'}-${v.name.replace(/^the /, '').replace(/ /g, '-').toLowerCase()}.png`; const width = Math.round(1440 / (v.zoom ?? 1)), height = Math.round(800 / (v.zoom ?? 1)); await page.screenshot({ path: resolve(out, file), clip: { x: (1440 - width) >> 1, y: (800 - height) >> 1, width, height } }); if (v.indoors) await page.evaluate(() => __AGER__.enterDoor(null)); console.log(v.name, 'on day', day, 'at', town);
    }
    await context.close();
  }
} finally { await browser.close(); server.kill(); }
