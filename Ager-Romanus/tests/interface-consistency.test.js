// One set of icons, one pair of typefaces, dates instead of day numbers, and registers that say a thing once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ico } from '../src/icons.js';
import { createWorld } from '../src/sim.js';
import { panelContent } from '../src/panels.js';
import { embedFonts } from '../tools/build.mjs';

const root = new URL('../', import.meta.url), read = p => readFileSync(new URL(p, root), 'utf8');
const sources = readdirSync(new URL('src/', root)).filter(f => f.endsWith('.js')).map(f => [f, read('src/' + f)]).filter(([, text]) => text.length < 400000);

test('every icon the interface names is drawn', () => {
  const blank = ico('no such icon'), shell = read('index.html'), named = new Set([...shell.matchAll(/data-ico(?:-btn|-inline)?="([\w-]+)"/g)].map(m => m[1]));
  for (const [, text] of sources) for (const m of text.matchAll(/\bico\('([\w-]+)'/g)) named.add(m[1]);
  assert.ok(named.size > 80);
  assert.deepEqual([...named].filter(name => ico(name) === blank), []);
});
test('no icon or label shows what the Republic did not know', () => {
  for (const [file, text] of sources) assert.doesNotMatch(text, /hourglass/i, file);
});
test('the interface and the maps are set in the two embedded faces', async () => {
  const css = read('styles.css'), embedded = await embedFonts(css, new URL('.', root).pathname);
  assert.equal(embedded.match(/data:font\/woff2;base64,/g).length, 4);
  assert.doesNotMatch(embedded, /assets\/fonts/);
  assert.doesNotMatch(css, /var\(--ui/, 'an undefined face falls back to the browser’s own');
  for (const [file, text] of sources) for (const m of text.matchAll(/\bfont ?= ?[`'"][^`'"]*(?:Georgia|Palatino)/g)) assert.match(m[0], /Ager Serif/, file);
});
test('the land register leaves out streets and lists like parcels in one place once', () => {
  const w = createWorld(240), html = panelContent(w, 'land', { landFilter: 'public' });
  assert.doesNotMatch(html, /<strong>Street/);
  const entries = [...html.matchAll(/<strong>([^<]+?)(?: ×\d+)?<\/strong><small>([^<]+)</g)].map(m => m[1] + m[2]);
  assert.ok(entries.length > 10);
  assert.equal(new Set(entries).size, entries.length);
});
test('how to play gives a harvest date only for a town in play', () => {
  const w = createWorld(240);
  assert.match(panelContent(w, 'howto', { started: true }), /first harvest comes in on [a-zA-Z.]+\s.+ \(\d+ \w+\)\./);
  assert.doesNotMatch(panelContent(w, 'howto'), /first harvest comes in/);
});
test('orders share one colour, and blue is left to water', () => {
  const css = read('styles.css');
  assert.match(css, /--do: linear-gradient/);
  for (const [, rule] of css.matchAll(/(?:\.primary|\.cta|\.fo-job[^{]*|\.fy-go|\.guide-go) \{([^}]*)\}/g)) assert.doesNotMatch(rule, /#3b78b8|#2a5d94|var\(--blue\)/);
});
test('the country draws what stands on its foreshortened ground upright', async () => {
  const { upright, FORESHORTENED } = await import('../src/rural-life.js'), calls = [];
  const c = new Proxy({}, { get: (_, name) => (...args) => calls.push([name, ...args]) });
  upright(c, 10, 20, () => c.fillText('Ostia', 0, 0));
  assert.deepEqual(calls, [['save'], ['translate', 10, 20], ['scale', 1, 1 / FORESHORTENED], ['fillText', 'Ostia', 0, 0], ['restore']]);
  assert.doesNotMatch(read('src/hinterland-view.js').replace(/c\.textAlign='left';if\(this\.width>850[^\n]*/, ''), /\bc\.(?:fill|stroke)Text\(/, 'a name written straight onto the sheet is flattened with it');
});
