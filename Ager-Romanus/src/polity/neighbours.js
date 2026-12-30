// The towns around as people deal with them: each has a man who speaks for it and another who would like to, a need of its
// own, and a list of what was promised. The names are invented. What the towns wanted of each other is general: seed,
// roads, pasture, a judge from outside, men for a wall. Nothing here lets a town make war or peace; that was for Rome.
import { tally } from '../number-words.js';
import { charterOf } from '../founding.js';
import { roll, upper } from '../kernel.js';
import { YEAR, fit, inTown, personOf, you } from './state.js';
import { latinName, tongueName, tongueOf } from '../onomastics.js';
import { TRAITS } from './people.js';
import { seen } from './renown.js';

export const NEEDS = Object.freeze({
  seed: { name: 'seed for the spring', text: 'Their stores are thin, and they will not say so in public.', grain: 80, coins: 0 },
  road: { name: 'the road between you mended', text: 'Two bridges are down, and each side says that it is the other’s half.', grain: 0, coins: 60 },
  wall: { name: 'men and rope for their wall', text: 'A stretch of it fell in the winter rain.', grain: 0, coins: 50 },
  judge: { name: 'a judge from outside', text: 'Two of their families have not spoken for a year, and no one there is thought fair.', grain: 0, coins: 10 },
  pasture: { name: 'your hill pasture in August', text: 'Their springs dry up before yours.', grain: 0, coins: 25 },
});
/** Two neighbours never have the same man, and nobody is his own rival (`not`). */
function name(w, i, salt, not = []) {
  const town = w.neighbors[i].name, tongue = tongueOf(town) ?? charterOf(w.options)?.tongue, year = w.startYearBCE - Math.floor(w.day / YEAR);
  for (let t = 0; ; t++) { const draw = (k, n) => roll(w, `leader-${town}-${k}-${salt}-${t}`, i, n), called = tongue ? tongueName(tongue, '', draw) : latinName('', year, draw); if (!not.includes(called) || t > 40) return called; }
}
export function seedNeighbours(w) {
  const taken = [], fresh = (i, salt) => { taken.push(name(w, i, salt, taken)); return taken.at(-1); };
  return w.neighbors.map((n, i) => ({ leader: fresh(i, 0), rival: fresh(i, 'b0'), nature: TRAITS[roll(w, 'leader-nature', i, TRAITS.length)], hold: 45 + roll(w, 'leader-hold', i, 40), friend: roll(w, 'leader-friend', i, 2) === 0, need: Object.keys(NEEDS)[roll(w, 'leader-need', i, 5)], since: 0, known: -YEAR, owed: null, kept: 0, broken: 0 }));
}
const trustOf = (w, i) => w.neighbors[i].trust;
export function warmTo(w, i, n) { const a = w.neighbors[i], b = w.settlement.world.relations[i]; a.trust = fit(a.trust + n, 0, 100); if (b) b.trust = fit(b.trust + n, 0, 100); }
export const knows = (w, i) => w.day - w.constitution.leaders[i].known <= YEAR;
/** Once a month: a man who leans your way keeps the road open; one who does not makes a name out of it. Needs change with the year, and so do the men. */
export function neighboursMonth(w, ctx) {
  for (const [i, l] of w.constitution.leaders.entries()) {
    if (w.peers.towns[i].mood !== 'well') continue;
    if (w.day % 90 === 0) { warmTo(w, i, l.friend ? 1 : -1); l.hold = fit(l.hold + roll(w, 'leader-drift', w.day + i, 21) - 11 + (l.kept - l.broken), 5, 95); }
    if (l.owed && w.day > l.owed.due) { l.owed = null; l.broken = Math.min(9, l.broken + 1); warmTo(w, i, -16); l.hold = fit(l.hold - (l.friend ? 15 : -5), 5, 95); const p = personOf(w, you(w)); p.standing = fit(p.standing - 3, 0, 100); ctx.report('region', `Your word at ${w.neighbors[i].name}`, `${l.leader} had told his people what you promised. The day has passed, and he has had to stand there.`, 'significant'); }
    if (l.hold < 25 && w.day - l.since > YEAR) {
      const old = l.leader; Object.assign(l, { leader: l.rival, rival: name(w, i, `b${w.day}`, w.constitution.leaders.flatMap(x => [x.leader, x.rival])), nature: TRAITS[roll(w, 'leader-nature', w.day + i, TRAITS.length)], friend: !l.friend, hold: 50 + roll(w, 'leader-hold', w.day + i, 25), since: w.day, known: Math.min(l.known, w.day - YEAR), owed: null });
      ctx.report('region', `A new man at ${w.neighbors[i].name}`, `${old} no longer speaks for the town. ${l.leader} does, and he won it by saying the opposite.`, 'significant');
    }
    if (w.day % YEAR === 30 && !l.owed) l.need = Object.keys(NEEDS)[roll(w, 'leader-need', w.day + i, 5)];
  }
}
const NEIGHBOUR_ACTS = Object.freeze(['learn', 'promise', 'deliver', 'back', 'oppose']);
export const NEIGHBOUR_ORDER = {
  syntax: (c, keys, int) => keys(c, 3) && int(c.neighbor, 0, 7) && NEIGHBOUR_ACTS.includes(c.act),
  parts: (w, c) => c.act === 'deliver' ? 0 : 1,
  issue(w, c, no, purse) {
    const l = w.constitution.leaders[c.neighbor], need = l && NEEDS[l.need]; if (!l) return no('NOT_ASKED', 'There is no such neighbour.');
    if (!inTown(w, you(w))) return no('NOT_PRESENT', 'You are away from the town.');
    if (w.peers.towns[c.neighbor].mood !== 'well') return no('BLOCKED', 'Nobody there can answer a letter now.');
    if (c.act === 'learn') return knows(w, c.neighbor) ? no('BLOCKED', 'You have asked this year.') : null;
    if (!knows(w, c.neighbor)) return no('NOT_ASKED', 'First find out who speaks for them.');
    if (c.act === 'promise') return l.owed ? no('BLOCKED', 'You have promised that already.') : null;
    if (c.act === 'deliver') return !l.owed ? no('BLOCKED', 'Nothing is promised.') : purse.wealth < cost(w, need) ? no('OVER_BUDGET', `It costs your family ${tally(cost(w, need), 'coins')}.`) : null;
    return purse.wealth < 30 ? no('OVER_BUDGET', 'Such a favour costs 30 coins.') : l.owed ? no('BLOCKED', 'First keep the promise that is open.') : null;
  },
  run(w, c, ctx) {
    const l = w.constitution.leaders[c.neighbor], town = w.neighbors[c.neighbor].name, need = NEEDS[l.need];
    switch (c.act) {
      case 'learn': l.known = w.day; ctx.report('region', `Who speaks for ${town}`, `${l.leader}, said to be ${l.nature}. ${l.friend ? 'He likes to be seen with people from your town' : 'He got where he is by speaking against outsiders'}. ${l.rival} would like his place. What they want is ${need.name}. ${need.text}`); break;
      case 'promise': l.owed = { need: l.need, due: w.day + 180 }; warmTo(w, c.neighbor, 3); ctx.report('region', `Promised to ${town}`, `${upper(need.name)}, within half a year. ${l.leader} has read your letter aloud.`, 'significant'); break;
      case 'deliver': { const coins = cost(w, need); ctx.pay(w, coins); const n = w.neighbors[c.neighbor]; n.wealth += coins; l.owed = null; l.kept = Math.min(9, l.kept + 1); l.hold = fit(l.hold + 12, 5, 95); l.friend = true; warmTo(w, c.neighbor, 14); seen(w, l.need === 'judge' ? 'advocate' : l.need === 'pasture' || l.need === 'seed' ? 'farmer' : 'builder', 2); ctx.report('region', `Your word at ${town} is kept`, `${l.leader} came to the boundary to meet it himself.`, 'significant'); break; }
      default: { ctx.pay(w, 30); const up = c.act === 'back' ? 1 : -1, known = roll(w, 'meddling', w.day + c.neighbor, 100) < 30; l.hold = fit(l.hold + up * 18, 5, 95); if (up > 0) l.friend = true; if (known) warmTo(w, c.neighbor, -8); ctx.report('region', up > 0 ? `Money for ${l.leader}` : `Money for ${l.rival}`, known ? 'It was seen on the road, and it was counted. Nobody there likes to be bought by a neighbour.' : 'It went by way of a cousin and a mule-driver.'); }
    }
  },
};
/** Seed is bought at the day’s price; everything else is wages and rope. */
const cost = (w, need) => need.coins + Math.ceil(need.grain * w.price / 100);
export const costOf = (w, i) => cost(w, NEEDS[w.constitution.leaders[i].need]);
/** Two towns take a third for their judge only if both think it fair. Otherwise the senate sends somebody. */
export const accepted = (w, i, j) => trustOf(w, i) >= 45 && trustOf(w, j) >= 45;
export function validateNeighbours(w, must, record, int) {
  must(w.constitution.leaders.length === w.neighbors.length, 'leaders');
  for (const l of w.constitution.leaders) { record(l, 'leader rival nature hold friend need since known owed kept broken'); must(int(l.hold, 0, 100) && Object.hasOwn(NEEDS, l.need) && TRAITS.includes(l.nature) && typeof l.friend === 'boolean' && (l.owed === null || int(l.owed.due, 0, 1e9)), 'a neighbour’s leader'); }
}
