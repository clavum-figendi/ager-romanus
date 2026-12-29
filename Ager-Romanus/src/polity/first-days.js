// The story by which the game is learnt. Rome has sent a thousand households to Cosa (Livy 33.24), and one of them has been given a
// house where there is no water: Cosa stands on a hill without a spring and drank what fell on its roofs. Whoever hears him,
// has the council vote the money, finds a builder and goes down to look has done once everything that this game is about.
// As long as it lasts nobody else comes. The world it is played in is prepared in lesson-worlds.js; what the player is told
// is in first-days.js beside the pages.
import { isFirstDays } from '../lesson-seeds.js';
import { changeTie, owe } from './people.js';
import { o } from './kit.js';
import { known } from './tale-kit.js';
import { HOUSE, personOf, you } from './state.js';
import { tale, toldOf } from './tales.js';

const KIND = 'newcomer-water', LONGEST = 120, LET = 90;
const warm = (w, c, n) => { const p = personOf(w, c.data.man); if (p) changeTie(p, HOUSE, n); };
/** The cistern that the town has called for, let or shown, once there is one: a well does as well. */
export const cisternOf = w => w.constitution.contracts.findLast(x => (x.building === 'cistern' || x.building === 'well') && x.state !== 'void') ?? null;
export const FIRST_DAYS_MATTERS = Object.freeze({
  [KIND]: tale({
    who: p => p.interest === 'new' && p.sex === 'm' && !p.roles.includes('council'), days: 60, home: c => !c.data.stage,
    place: (w, c) => !c.data.stage ? 'Your door' : cisternOf(w)?.building === 'well' ? 'The new well' : 'The new cistern', where: (w, c) => c.data.stage && cisternOf(w) ? `tile:${cisternOf(w).tile}` : 'own',
    source: 'Invented. Rome sent a thousand households to Cosa in 197 (Livy 33.24.8–9). The hill has no spring: the town lived on its cisterns.',
    scenes: [
      { title: (w, c, p) => `${p.name} has no water`, text: () => 'He came with the thousand households, and was given a house below the temple. The two old cisterns there have cracked. His wife fetches water from the forum, four jars a day, and the neighbour’s boys have begun to sell it to her.', fallback: 'His wife goes on carrying.', options: [
        o('promise', 'Promise him a cistern', 'The council must vote the money. He will tell nobody until it does.', { effect: (w, c) => { warm(w, c, 10); owe(w, you(w), c.data.man, 'word', { caseId: c.id, open: true, due: w.day + 90 }); } }),
        o('mule', 'Lend him your mule until there is one', 'Four jars at once. The boys will not like you.', { family: 4, effect: (w, c) => warm(w, c, 14) }),
        o('no', 'Tell him that everybody here carries water', 'It is true. He looks at your hands.', { effect: (w, c) => warm(w, c, -6) })
      ] },
      { after: () => true, wait: 0, title: () => 'The first bucket', text: {
        promise: 'The whole street has come. He stands at the rim with a rope that is too long. He told nobody that you had promised it, in case. Now he is telling everybody.',
        mule: 'The whole street has come. He has brought back your mule, brushed, with a wreath round its neck, and it has eaten half of the wreath. The rope he is holding is too long.',
        no: 'The whole street has come. He does not know whether he may greet you. His wife does it for him, and holds out the rope, which is too long.'
      }, options: (w, c) => [
        o('drink', 'Draw the first bucket, and drink', 'It tastes of mortar. Everybody is watching, so you finish it.', { effect: (v, k) => { warm(v, k, 8); known(v, 2); } }),
        o('elder', 'Give it to the oldest woman in the street', 'She takes her time. That is what will be told.', { fair: 1, effect: (v, k) => { warm(v, k, 6); known(v, 3); } }),
        o('rope', 'Say that somebody should shorten that rope', c.data.was === 'no' ? 'His wife laughs first. Then he does.' : 'Somebody laughs, and then all of them.', { effect: (v, k) => { warm(v, k, 12); known(v, 1); } })
      ] }
    ]
  })
});
const first = w => toldOf(w, KIND);
/** The day on which the story last went on, 0 in any other campaign: what comes of itself counts its quiet from there. */
export const storyEnd = w => first(w)?.day ?? 0;
/** Whether the story is told to its end. */
export const storyOver = w => { const t = first(w); return !!t && t.stage === 1 && t.was !== null; };
/** While it lasts nobody else has anything to ask. Whoever leaves it lying gets the ordinary town after some months, a little later if the work is let. */
export const firstDaysStill = w => isFirstDays(w) && !storyOver(w) && w.day < LONGEST + (cisternOf(w) ? LET : 0);
/** The first scene stands at the door on the first morning; the last is played at the finished cistern. `open(kind, scene)` as in desk.js. */
export function firstDays(w, open) {
  const t = first(w); if (!t) { const scene = FIRST_DAYS_MATTERS[KIND].ready(w, KIND); if (scene) open(KIND, scene); return; }
  if (t.stage || cisternOf(w)?.state !== 'done') return;
  open(KIND, { stage: 1, man: t.who, was: t.was ?? 'no', good: 0 });
}
