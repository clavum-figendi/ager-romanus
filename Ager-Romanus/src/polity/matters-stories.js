// The three long stories (story-acts.js) in a town with a constitution: matters like any other, each with its owner, whose next act
// comes in a week or two and depends on every answer before it. They are about public money, and lie with whoever answers for it. An answer is named by the whole way to it: “132” is the second
// choice of the third act, after the first of the first and the third of the second. What they cost comes out of the chest and the
// store, and what they bring goes into them. The last act of the twelve colonies is the refusal itself (matters.js).
import { roll } from '../kernel.js';
import { localDay } from '../local-weather.js';
import { levy, market, river } from '../story-acts.js';
import { doy, o, shipIn, stock, town } from './kit.js';
import { chest, trader } from './tale-kit.js';
import { yearNow } from './state.js';
import { knows } from './played-as.js';
import { tale, toldOf } from './tales.js';

const PAUSE = 7, OSTIA = ['ostia-240', 'ostia-240-harbour', 'ostia-218'], REFUSED = ['cosa-218', 'fregellae-209', 'placentia-218'];
const path = was => [...was ?? ''].map(Number);
/** What an act has to know of the town beside the answers before it. */
const around = w => { const { sky } = localDay(w); return { alba: town(w).startsWith('alba'), wet: sky === 'rain' || sky === 'storm', storm: sky === 'storm', seller: 'dealer', supply: { market: 100, haul: 100, share: 100, granaries: 1 } }; };
/** How the common people and those who sit on the benches take it. */
const leans = ({ people, council }) => ({ labourers: people, smallholders: people, landed: council, old: council });
const choice = (w, was, x, i) => {
  const short = x.timber > w.timber ? 'There is not timber enough in the yard.' : '';
  return o(`${was}${i + 1}`, x.name, x.blocked || short || x.result, {
    closed: !!(x.blocked || short), coins: x.coins + x.wages, grain: x.food, leans: leans(x),
    effect: v => { if (x.timber) stock(v, 'timber', -x.timber); if (x.income) chest(v, x.income); if (x.imports) shipIn(v, x.imports); }
  });
};
/** A story as a chain of scenes. `places`: where each of its acts is played. */
function chain(story, { places, ...how }) {
  const act = (w, c) => story.acts[c.data.stage](path(c.data.was), around(w));
  return tale({ affair: 'spend', ...how, when: w => knows(w, 6.2) && how.when(w), once: true, chain: true, days: 12, source: story.evidence, place: (w, c) => places[c.data.stage],
    scenes: places.map(() => ({ wait: PAUSE, title: (w, c) => act(w, c).title, text: (w, c) => act(w, c).text, options: (w, c) => act(w, c).options.map((x, i) => choice(w, c.data.was ?? '', x, i)) })) });
}
const settled = w => w.day > 40;
export const STORY_MATTERS = Object.freeze({
  'across-the-bar': chain(river, { when: w => settled(w) && OSTIA.includes(town(w)) && doy(w) >= 30 && doy(w) <= 220, who: trader, places: ['The landing', 'The river bank', 'The landing', 'The landing'] }),
  'twelve-colonies': chain({ ...levy, acts: levy.acts.slice(0, 3) }, { dated: true, when: w => { const from = roll(w, 'twelve-colonies', 0, 28); return town(w) === 'alba-209' ? w.day >= 10 + from && w.day <= 50 : REFUSED.includes(town(w)) && yearNow(w) === 209 && doy(w) >= 14 + from && doy(w) <= 52; }, who: p => p.sex === 'm' && ['veterans', 'old', 'smallholders'].includes(p.interest), places: ['The forum', 'The forum', 'The gate'] }),
  'price-of-bread': chain(market, { when: w => settled(w) && !OSTIA.includes(town(w)) && doy(w) >= 40 && doy(w) <= 330, who: p => p.sex === 'm' && ['tenants', 'smallholders'].includes(p.interest), places: ['The forum', 'The public store', 'The market', 'The market'] })
});
/** What the town had made ready when the twelve colonies were asked: { hands, carts, words }, or null where nobody had. `words` is what came of the last answer. */
export function readied(w) {
  const t = toldOf(w, 'twelve-colonies'), way = path(t?.was); if (way.length < 3) return null;
  return { hands: way[1] === 1, carts: way[2] !== 3, words: levy.acts[2](way.slice(0, 2), around(w)).options[way[2] - 1].result };
}
