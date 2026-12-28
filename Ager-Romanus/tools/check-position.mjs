// Whether a player can always find out where he stands: every phase of an opening is entered, every page of the governed
// town is drawn, and whatever stands on it must have an entry that explains it. Every button on “Your position” is pressed:
// what the page says you can do is done, and what it says you cannot do is refused for the reason that it gives.
import { about } from '../src/about.js';
import { command as execute, validateCommand } from '../src/sim.js';
import { trialWorld } from '../src/trial-world.js';
import { POLITY_PANELS, polityPanel } from '../src/polity-ui.js';
import { ORDERS } from '../src/polity/index.js';
import { change } from '../src/polity/government.js';
import { LATIN_WORDS, entry, index, refusalKnown } from '../src/polity/entries.js';
import { MATTERS } from '../src/polity/matters.js';
import { PURPOSES } from '../src/polity/purposes.js';
import { AFFAIRS, RECORDS, holdersOf, phaseOf, recordOf, you } from '../src/polity/state.js';
import { FATES } from '../src/polity/fates.js';
import { CHARTERS } from '../src/founding.js';
import { startCampaign } from './start-campaign.mjs';

/** Every way in which a campaign of a governed town can begin: the openings of real towns by scenario and era, and one imagined town for each charter. */
const byScenario = Map.groupBy(RECORDS.filter(r => !r.id.startsWith('generated-')), r => r.scenario);
export const OPENINGS = Object.freeze([...byScenario].flatMap(([scenario, list]) => list.toSorted((a, b) => b.startBCE - a.startBCE).map((r, era) => ({ id: r.id, scenario, era }))));
export const IMAGINED = Object.freeze(Object.keys(CHARTERS).map(charter => ({ id: `generated-${charter}`, scenario: 'generated-colony', charter })));
/** The world of an opening on its first day. */
export const open = ({ scenario, era = 0, charter = 'citizen' }, seed = 5) => startCampaign(scenario, { seed, era, charter });
const quiet = Object.freeze({ report() {}, refresh() {}, open: () => null });
const decode = s => s.replaceAll('&quot;', '"').replaceAll('&#39;', '’').replaceAll('&#039;', '’').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
/** A town in each of its phases, first as it opens and then as the record lets it change. */
export function* phases(opening) {
  const seen = new Set(), queue = [[]];
  for (const way of queue) {
    const w = open(opening); let ok = true;
    for (const to of way) { const t = recordOf(w).transitions.find(x => x.from === w.constitution.phase && x.to === to); if (!t) { ok = false; break; } change(w, t, quiet); }
    if (!ok || seen.has(w.constitution.phase)) continue; seen.add(w.constitution.phase); yield w;
    for (const t of recordOf(w).transitions) if (t.from === w.constitution.phase && !seen.has(t.to)) queue.push([...way, t.to]);
  }
}
/** The same town for somebody without office, and for somebody who has just lost a vote. */
export function* people(w) {
  yield ['as it opens', w]; const idle = trialWorld(w), me = you(idle);
  for (const id of Object.keys(idle.constitution.offices)) idle.constitution.offices[id] = holdersOf(idle, id).filter(h => h.holder !== me); yield ['without office', idle];
  const office = phaseOf(idle).offices.find(id => recordOf(idle).offices[id].filledBy === 'election' && holdersOf(idle, id).length); if (!office) return;
  const lost = trialWorld(idle); lost.constitution.beaten = { office, day: lost.day, by: [holdersOf(lost, office)[0].holder] }; yield ['after a lost vote', lost];
}
const ORDER = /<button[^>]*data-order="([^"]*)"([^>]*)>/g, WORD = new RegExp(`\\b(${LATIN_WORDS.join('|')})(?:s|es)?\\b`, 'gi');
/** What is wrong with one state of one town, as sentences. */
export function faults(w, press = true) {
  const out = new Set(), need = ref => { if (!entry(w, ref)) out.add(`no entry for ${ref}`); }, rec = recordOf(w);
  for (const id of phaseOf(w).offices) need(`office:${id}`); for (const id of phaseOf(w).bodies) need(`body:${id}`); for (const id of AFFAIRS) need(`affair:${id}`); need(`phase:${w.constitution.phase}`); need(`status:${rec.status}`);
  for (const [, refs] of index(w)) refs.forEach(need);
  for (const key of POLITY_PANELS) {
    const html = polityPanel(w, key, {}).replace(/<svg[\s\S]*?<\/svg>/g, '');
    for (const [, ref] of html.matchAll(/data-why="([^"]*)"/g)) need(decode(ref));
    for (const [, ref] of html.matchAll(/data-about="([^"]*)"/g)) if (ref !== 'outcome' && !about(w, decode(ref))) out.add(`${key}: no card for ${ref}`);
    for (const m of html.matchAll(/<meter/g)) if (!/data-(?:why|about|face)=|title=/.test(html.slice(Math.max(0, m.index - 700), m.index))) out.add(`${key}: a bar without an explanation`);
    for (const [, text, rest] of html.matchAll(ORDER)) {
      const c = JSON.parse(decode(text)), r = validateCommand(w, c), grey = rest.includes('aria-disabled="true"'); need(`order:${c.type}`);
      if (r.ok === grey) out.add(`${key}: ${c.type} is shown the wrong way round`);
      if (!r.ok && !refusalKnown(r.code)) out.add(`no entry for refusal ${r.code}`);
      if (!r.ok && !decode(rest).includes(r.message.replaceAll("'", '’')) && !decode(rest).replaceAll('’', "'").includes(r.message.replaceAll('’', "'"))) out.add(`${key}: ${c.type} is refused for another reason than the page gives`);
      if (r.ok && press && key === 'position') { const done = execute(trialWorld(w), c); if (done.ok === false) out.add(`${key}: ${c.type} was offered and then refused: ${done.message}`); }
    }
    for (const [word] of html.replace(/<[^>]*>/g, ' ').matchAll(WORD)) need(`latin:${word.toLowerCase()}`);
  }
  return [...out];
}
/** Everything that can be ordered, decreed, asked or lost, whatever page it is on. */
export function gaps(w) {
  return [...Object.keys(ORDERS).map(k => `order:${k}`), ...Object.keys(PURPOSES).map(k => `decree:${k}`), ...Object.keys(MATTERS).map(k => `matter:${k}`), ...Object.keys(FATES).map(k => `defeat:${k}`)].filter(ref => !entry(w, ref));
}
export function checkPositions(openings = [...OPENINGS, ...IMAGINED]) {
  const wrong = [];
  for (const opening of openings) for (const w of phases(opening)) { for (const [who, v] of people(w)) for (const f of faults(v)) wrong.push(`${w.constitution.id}, ${w.constitution.phase}, ${who}: ${f}`); wrong.push(...gaps(w)); }
  return wrong;
}
if (import.meta.url === `file://${process.argv[1]}`) { const wrong = checkPositions(); console.log(wrong.length ? wrong.join('\n') : 'Every phase of every opening explains itself.'); process.exit(wrong.length ? 1 : 0); }
