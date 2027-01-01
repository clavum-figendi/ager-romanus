// The mornings on which the lessons open: Cosa in 197, or in 218 for the lesson of war, with one thing arranged so that
// what is to be learnt is there to be done. The rules are those of every campaign; only the starting position is set.
import { startCampaign } from './new-campaign.js';
import { addDecision, advance } from './sim.js';
import { changeGroupWealth } from './society.js';
import { changePublic, produceCommodity } from './logistics.js';
import { housingCapacity } from './settlement.js';
import { raiseRaid } from './settlement-world.js';
import { TOWNS } from './towns.js';
import { PURPOSES } from './polity/purposes.js';
import { changeTie } from './polity/people.js';
import { HOUSE, holdersOf, personOf, you } from './polity/state.js';
import { bridge } from './polity/decrees.js';
import { install } from './polity/government.js';
import { newPlace } from './polity/reasons.js';
import { FIRST_DAYS_SEED } from './lesson-seeds.js';

/** Building stuff already lying in the town’s yard. */
const stock = (w, k, n) => { changePublic(w, k, n); produceCommodity(w, k, n); };
/** The years with which Cosa can open, the first being the one the town is listed under. */
const ERAS = [218, ...TOWNS['cosa-218'].eras.map(e => e.start)];
/** A decree already voted on your motion. */
function decreed(w, purpose, budget, grain = 0, days = 300) {
  const p = PURPOSES[purpose], g = w.constitution; g.decrees = g.decrees.filter(d => d.closed || d.terms.purpose !== purpose);
  g.decrees.push({ id: g.nextDecree++, caseId: null, affair: p.affair, proposer: you(w), decidedBy: ['council'], terms: { purpose, place: null, limit: grain, used: 0 }, budget, spent: 0, until: w.day + days, closed: false, fund: 'public', rebate: p.affair === 'works' ? 1 : 0 });
}
/** You sit as one of the two chief magistrates, and somebody else keeps the chest. It has been so since the vote: nothing has changed for you this morning. */
function chief(w) {
  const o = w.constitution.offices; o.quaestor = holdersOf(w, 'quaestor').filter(h => h.holder !== you(w)); o['chief-magistrate'] = holdersOf(w, 'chief-magistrate').slice(0, 1); w.constitution.auditDue = null; install(w, 'chief-magistrate', you(w), w.day); w.constitution.place = newPlace(w);
}
const PREPARE = Object.freeze({
  'lesson-1': w => advance(w, 1),
  'lesson-2': w => { advance(w, 8); w.constitution.decrees = w.constitution.decrees.filter(d => d.terms.purpose !== 'store'); },
  'lesson-3': w => { chief(w); decreed(w, 'water', 320); decreed(w, 'streets', 140); stock(w, 'timber', 80); stock(w, 'stone', 80); advance(w, 1); },
  'lesson-4': w => {
    // The poorer half has eaten its savings, and the near farms have nothing left to sell.
    for (const g of w.society.groups) if (g.cohort < 2) changeGroupWealth(w, g.id, -g.wealth);
    for (const d of w.country) d.grain = Math.floor(d.grain / 20);
    w.price = 240; advance(w, 30); w.price = 260; decreed(w, 'store', 60, 600);
  },
  'lesson-5': w => { for (const f of w.country.flatMap(d => d.fields)) if (f.tenure === 'yours') f.last = { day: 0, yield: 41, why: 'The ground is tired.', plan: 'careful', kept: true }; advance(w, 74); },
  'lesson-6': w => { advance(w, 4); for (const h of holdersOf(w, 'chief-magistrate')) h.until = w.day + 38; advance(w, 1); },
  'lesson-7': w => { chief(w); decreed(w, 'watch', 200); decreed(w, 'walls', 420); raiseRaid(w, 'pirates', 'sea', 34, { addDecision: (...a) => addDecision(w, ...a) }); advance(w, 2); },
  'lesson-8': w => advance(w, 6),
});
/** The campaign of a lesson, ready to be played. */
export function lessonWorld(lesson) {
  const w = startCampaign('cosa-218', { seed: lesson.seed, era: ERAS.indexOf(lesson.year) }); PREPARE[lesson.id](w);
  return w;
}
/** The first days (polity/first-days.js): the old cisterns below the temple have been given up, there is little in the chest, and you are one of the two who sit in front. The benches are evenly divided about spending it, so that one voice won over decides. */
export function firstDaysWorld() {
  const w = startCampaign('cosa-218', { seed: FIRST_DAYS_SEED, era: ERAS.indexOf(197) }); chief(w);
  for (const t of w.map.tiles) if (t.building?.type === 'cistern') t.building = null;
  // The newcomer has put a roof back on one of the abandoned houses
  // below the arx. His household and its neighbours now need the cistern.
  const temple = w.map.tiles.find(t => t.building?.type === 'temple' && t.terrain === 'hill');
  if (temple) {
    const distance = t => Math.hypot(t.x - temple.x, t.y - temple.y);
    const home = w.map.tiles.filter(t => t.building?.type === 'housing' && !t.building.condition)
      .sort((a, b) => distance(a) - distance(b))[0];
    if (home) {
      home.building.condition = 75;
      // Recovery saves the town before the first answer, before a day can refresh it.
      w.housing = housingCapacity(w);
    }
  }
  w.treasury = 480; changeTie(personOf(w, 'r4'), HOUSE, 6); w.authority = bridge(w); return w;
}
