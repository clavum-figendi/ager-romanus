// What a day, a save and the title page cost: `npm run measure` prints the figures beside those of tests/fixtures/speed.json
// and fails when one has grown by more than a quarter; `npm run measure -- --write` keeps the new ones. Times are divided by
// that of a fixed piece of work on the same machine, so that a slower computer is not taken for a slower game.
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startCampaign } from './start-campaign.mjs';
import { advance, saveWorld } from '../src/sim.js';
import { canonicalHash } from '../src/kernel.js';
import { groundPixels } from '../src/city-art.js';
import { LocalRecovery } from '../src/local-recovery.js';
import { parcel, shelf } from '../src/save-shelf.js';

export const KEPT = new URL('../tests/fixtures/speed.json', import.meta.url), ROOM = 1.25;
const TOWNS = [['cosa-218', 1], ['fregellae-209', 0], ['tarraco-218', 0]], DAYS = 60, MIPS = 4 / 3;
const median = list => list.sort((a, b) => a - b)[list.length >> 1], timed = run => { const t = performance.now(); run(); return performance.now() - t; };
const store = () => Object.create({ getItem(k) { return Object.hasOwn(this, k) ? this[k] : null; }, setItem(k, v) { this[k] = String(v); }, removeItem(k) { delete this[k]; } });
/** The fixed piece of work: a hash over two hundred thousand numbers. */
const YARD = Array.from({ length: 200000 }, (_, i) => i * 7919 % 100003), yard = () => median(Array.from({ length: 9 }, () => timed(() => canonicalHash(YARD))));
/** Milliseconds: a day by itself, the same day through the journal, a save made in the page, and what of it the page keeps when it is made in the background. */
export function measureTimes() {
  const rows = TOWNS.map(([town, era]) => {
    const alone = startCampaign(town, { seed: 240, era }), kept = structuredClone(alone), journal = new LocalRecovery(shelf(store(), 'k'), 'k');
    journal.checkpoint(kept); advance(alone, DAYS); journal.execute(kept, { kind: 'advance', days: DAYS });
    const day = [], written = []; for (let i = 0; i < DAYS; i++) { day.push(timed(() => advance(alone, 1))); written.push(timed(() => journal.execute(kept, { kind: 'advance', days: 1 }))); }
    const text = saveWorld(kept), stored = parcel(text, kept), next = { text, base: journal.active.base, baseDay: kept.day, entries: [] };
    return { day: day.reduce((a, b) => a + b) / DAYS, journal: written.reduce((a, b) => a + b) / DAYS, save: median(Array.from({ length: 5 }, () => timed(() => journal.checkpoint(kept)))), store: median(Array.from({ length: 5 }, () => timed(() => journal.store(text, stored, next)))) };
  });
  return Object.fromEntries(Object.keys(rows[0]).map(k => [k, rows.reduce((n, r) => n + r[k], 0) / rows.length]));
}
/** Bytes that need no clock: the hosted page and its script, a stored snapshot, and the ground's shading on the graphics card. */
export async function measureSizes({ build = true } = {}) {
  const w = startCampaign('cosa-218', { seed: 240, era: 1 }), side = Math.max(w.map.width, w.map.height), pixels = groundPixels(w.map), sizes = { snapshot: parcel(saveWorld(w), w).text.length, groundTexture: Math.round(Math.ceil(w.map.width * pixels) * Math.ceil(w.map.height * pixels) * 4 * MIPS), groundSide: Math.ceil(side * pixels) };
  if (build) { const { buildHosted } = await import('./hosted.mjs'), into = await mkdtemp(join(tmpdir(), 'ager-measure-')); try { const built = await buildHosted(into); Object.assign(sizes, { page: built.page, script: built.script }); } finally { await rm(into, { recursive: true }); } }
  return sizes;
}
/** The figures that have grown by more than a quarter. */
export const grown = (now, before) => Object.keys(before).filter(k => now[k] > before[k] * ROOM);
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const unit = yard(), times = measureTimes(), sizes = await measureSizes(), now = { ...Object.fromEntries(Object.entries(times).map(([k, v]) => [k, +(v / unit).toFixed(3)])), ...sizes };
  if (process.argv.includes('--write')) await writeFile(KEPT, JSON.stringify(now, null, 1) + '\n');
  const before = JSON.parse(await readFile(KEPT, 'utf8')), more = grown(now, before);
  console.log(`One unit of work: ${unit.toFixed(2)} ms here.\n\n| Figure | Now | Kept | |\n| --- | --- | --- | --- |`);
  for (const k of Object.keys(before)) console.log(`| ${k} | ${now[k]}${times[k] ? ` (${times[k].toFixed(1)} ms)` : ''} | ${before[k]} | ${more.includes(k) ? 'GROWN' : ''} |`);
  if (more.length) { console.error(`\nGrown by more than a quarter: ${more.join(', ')}`); process.exitCode = 1; }
}
