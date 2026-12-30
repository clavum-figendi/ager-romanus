// Things have been lost without anybody noticing: in 4.5.0 twenty buildings left the menu while the rules still allowed them,
// and pages kept sliders whose button had gone. Here is what the pages offered when this list was last written.
// Something new, or something taken away on purpose: AGER_RECORD=1 node --test tests/nothing-vanishes.test.js, and read the diff.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { startCampaign } from '../tools/start-campaign.mjs';
import { openings } from './helpers/openings.mjs';
import { pages } from './helpers/pages.mjs';
import { advance, getBuildings } from '../src/sim.js';
import { entry, index } from '../src/polity/entries.js';
import { TOWN_HUBS, titleOf } from '../src/pages.js';
import { role } from '../src/polity/asking.js';
import { purposeOfWork, worksOf } from '../src/polity/purposes.js';
import { siteSearch } from '../src/works-impact.js';
import { daysPlayed } from '../src/towns.js';

const LIST = new URL('./fixtures/controls.json', import.meta.url), read = p => readFile(new URL(p, import.meta.url), 'utf8');
const all = (text, re) => [...text.matchAll(re)].map(m => m.slice(1).find(Boolean));
/** What can be pressed or filled in on a page: actions, orders, links to other pages, tools, forms and fields with a name of their own. */
function controls(html) {
  const orders = all(html, /data-(?:order|cmd)="([^"]*)"/g).map(s => { const c = JSON.parse(s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')); return `order ${c.type}${c.act ? ` ${c.act}` : c.how ? ` ${c.how}` : ''}`; });
  return [...orders, ...all(html, /data-action="([\w-]+)"/g).map(x => `action ${x}`), ...all(html, /data-panel="([\w:-]+)"/g).map(x => `page ${x}`), ...all(html, /data-tool="([\w-]+)"/g).map(x => `tool ${x}`),
    ...all(html, /data-(?:order-form|society-command)="([\w.-]+)"/g).map(x => `form ${x}`), ...all(html, /<(?:select|input)[^>]*\sid="([a-z-]+)"/g).map(x => `field ${x}`)];
}
const TOWNS = [['cosa-218', 1], ['tarraco-218', 0], ['colony', 0], ['corinth-44', 0]];
let drawn;
/** The pages on the day on which the first raid is over: what stands on the page of a raid stands there at no other time. */
function afterRaid(w) { while ((w.constitution.raid?.over?.how ?? 'gone') === 'gone' && w.day < 3600) advance(w, 1); return pages(w); }
/** Every page of four towns, on the first morning and half a year later, and those of one of them after a raid: `[page, html]`. */
const everyPage = () => drawn ??= [...TOWNS.flatMap(([id, era]) => { const w = startCampaign(id, { seed: 240, era }), first = [...pages(w)]; while (daysPlayed(w) < 180) advance(w, 10); return [...first, ...pages(w)]; }), ...afterRaid(startCampaign('tarraco-218', { seed: 240 }))];

test('every building can be built or asked for in every opening, and where none can stand the menu says why', () => {
  for (const w of openings()) for (const [key, d] of Object.entries(getBuildings(w))) if (d.placeable) {
    assert.ok(['build', 'ask'].includes(role(w, key)), `${key} in ${w.constitution.id}`); assert.ok(worksOf(w, purposeOfWork(w, key)).includes(d.role), `a decree covers ${key}`);
  }
  const inland = startCampaign('generated-colony', { seed: 240 }), cosa = startCampaign('cosa-218', { seed: 240 }), greek = startCampaign('sicily-agyrium', { seed: 240 });
  assert.deepEqual([siteSearch(inland, 'harbor'), siteSearch(cosa, 'comitium'), siteSearch(greek, 'comitium'), siteSearch(cosa, 'theatre')].map(x => [x.tile, x.refusal]), [[null, 'TERRAIN'], [null, 'LIMIT'], [null, 'ERA'], [null, 'ERA']]);
});
test('the building menu leaves out nothing but what a lesson leaves out', async () => {
  const main = await read('../src/main.js'), from = main.indexOf('function availableWorks'), body = main.slice(from, main.indexOf('\n}', from)); assert.ok(from > 0); assert.equal(body.split('.filter(').length - 1, 2); assert.doesNotMatch(body, /asks|world|authority/);
});
test('nothing that a page offered has gone', async () => {
  const index = await read('../index.html');
  const now = { tabs: Object.values(TOWN_HUBS).flatMap(([, tabs]) => tabs.map(([key]) => key)), frame: controls(index), pages: everyPage().flatMap(([, html]) => controls(html)) };
  for (const k of Object.keys(now)) now[k] = [...new Set(now[k])].sort();
  if (process.env.AGER_RECORD) await writeFile(LIST, `${JSON.stringify(now, null, 1)}\n`);
  const before = JSON.parse(await readFile(LIST, 'utf8')); assert.ok(before.pages.length > 100 && before.tabs.length > 30);
  for (const k of Object.keys(before)) assert.deepEqual(before[k].filter(x => !now[k].includes(x)), [], `${k}: gone. If that was meant, write the list anew (see the top of this file)`);
});
test('an explanation that leads to a page leads to one that has a name', () => {
  for (const w of openings()) for (const [, refs] of index(w)) for (const ref of refs) { const go = entry(w, ref)?.go; if (go) assert.ok(titleOf(go, true), `${ref} leads to ${go}`); }
});
test('no slider or list stands without the button that uses it', () => {
  const USES = { 'realm-temple': 'realm-dedicate', 'realm-garrison': 'realm-garrison', 'realm-sally': 'realm-sally' };
  const raided = startCampaign('colony', { seed: 240 }); while (!raided.settlement.world.threats.length && raided.day < 3600) advance(raided, 5); assert.ok(raided.settlement.world.threats.length, 'somebody comes');
  for (const [name, html] of [...everyPage(), ...pages(raided)]) for (const [field, action] of Object.entries(USES)) if (html.includes(`id="${field}"`)) assert.ok(html.includes(`data-action="${action}"`), `${field} on ${name}`);
});
test('every key of the keyboard card does something', async () => {
  const main = await read('../src/main.js'), cut = (from, to) => main.slice(main.indexOf(from), main.indexOf(to, main.indexOf(from))), press = cut("if (id === 'keys')", '}, true);');
  const keys = [...cut('const KEY_COMMANDS', '};').matchAll(/(?:'([a-z0-9-]+)'|([a-z]+)): \[/g)].map(m => m[1] ?? m[2]); assert.ok(keys.length > 20);
  for (const k of keys) assert.ok(k.startsWith('speed-') || press.includes(`'${k}'`) || main.includes(`case '${k}':`), `the key for “${k}” does nothing`);
});
test('every answer to a press has something that can be pressed', async () => {
  const names = (await readdir(new URL('../src', import.meta.url), { recursive: true })).filter(f => f.endsWith('.js') && !/locales|schema/.test(f)), src = (await Promise.all(names.map(f => read(`../src/${f}`)))).join('\n') + await read('../index.html') + await read('../rust/src/panel.rs');
  const main = await read('../src/main.js'), handled = new Set(all(main, /^    case '([a-z]+-[a-z-]+)':/gm)); assert.ok(handled.size > 60);
  for (const x of handled) assert.ok(src.split(x).length - 1 > main.split(`case '${x}'`).length - 1, `nothing offers “${x}”`);
});
