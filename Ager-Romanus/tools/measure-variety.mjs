// How often a town hears the same thing in the same words: plays governed towns for some years, answers what is asked by turns, and
// compares what was reported, asked and told at the desk with names and numbers taken out.
//   node tools/measure-variety.mjs [years] [seed]
import { startCampaign } from './start-campaign.mjs';
import { advance, command } from '../src/sim.js';
import { view } from '../src/polity/desk.js';

const YEARS = Number(process.argv[2] ?? 5), seed = Number(process.argv[3] ?? 5), STEP = 5;
const TOWNS = ['cosa-218', 'puteoli-194', 'tarraco-218', 'sicily-agyrium', 'narbo-118', 'brundisium-244', 'aquileia-181', 'luna-177', 'paestum-273', 'alba-fucens-303', 'corinth-44', 'carthage-122'];
const NAME = /\p{Lu}[\p{L}’]*(?: (?:\p{Lu}[\p{L}’]*|(?:of|the)(?= \p{Lu})))*/u.source, bare = s => s.replace(/\d[\d,.]*/g, '#').replace(new RegExp(`(?<=\\S )${NAME}`, 'gu'), '@').replace(new RegExp(`^${NAME.replace(/\)\*$/, ')+')}`, 'u'), '@');
const mean = list => list.reduce((a, b) => a + b, 0) / list.length, all = { reports: new Map(), petitions: new Map(), stories: new Map() }, runs = [];
for (const id of TOWNS) {
  const w = startCampaign(id, { seed }), heard = { reports: new Map(), petitions: new Map(), stories: new Map() }, asked = new Set(); let last = 0;
  const hear = (kind, title, text) => { const key = bare(title) + ' ‖ ' + bare(text); for (const m of [heard[kind], all[kind]]) m.set(key, (m.get(key) ?? 0) + 1); };
  for (let day = 0; day < YEARS * 360; day += STEP) {
    advance(w, STEP); const fresh = []; for (const e of w.events) { if (e.id <= last) break; fresh.push(e); } last = Math.max(last, w.events[0]?.id ?? 0);
    for (const e of fresh) if (e.severity !== 'info') hear('reports', e.title, e.text);
    for (const c of w.desk.cases) if (!asked.has(c.id)) { asked.add(c.id); const v = c.kind === 'petition' ? null : view(w, c); if (v) hear('stories', v.title, v.text); }
    for (const d of [...w.decisions]) { if (!asked.has(d.id)) { asked.add(d.id); hear('petitions', d.title, d.text); } command(w, { type: 'decide', id: d.id, choice: d.choices[(day / STEP) % d.choices.length].id }); }
  }
  runs.push(Object.fromEntries(Object.entries(heard).map(([kind, m]) => { const counts = [...m.values()]; return [kind, { said: counts.reduce((a, b) => a + b, 0), ways: counts.length, most: Math.max(0, ...counts) }]; })));
}
console.log(`${TOWNS.length} towns, ${YEARS} years each, seed ${seed}`);
for (const kind of Object.keys(all)) { const of = runs.map(r => r[kind]).filter(r => r.said); console.log(`${kind} in a town: ${mean(of.map(r => r.said)).toFixed(0)}. Said before in the same words: ${(100 * mean(of.map(r => 1 - r.ways / r.said))).toFixed(0)}%. The most often repeated: ${mean(of.map(r => r.most)).toFixed(1)} times.`); }
for (const [kind, m] of Object.entries(all)) { console.log(`\n${kind}: ${m.size} wordings in all towns`); for (const [key, n] of [...m].sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log((n / TOWNS.length).toFixed(1), key.slice(0, 160)); }
