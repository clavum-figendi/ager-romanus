// The player is led through the first days (polity/first-days.js): eight stations, and in each of them the one thing to press
// next. A station is over when the town says so and not when somebody has pressed “Go on”: a vote that is lost leads back to
// the proposal. Read-only: the simulation knows nothing of it, and a campaign that is led has the same hash, save and replay as
// another with the same orders. How the light, the hand and the voice are drawn is in spotlight.js.
import { waterSite } from './good-ground.js';
import { cisternOf, firstDaysStill, storyOver } from './polity/first-days.js';
import { openDecrees } from './polity/decrees.js';
import { isYours, openCases } from './polity/desk.js';
import { you } from './polity/state.js';
import { back, building, hearing, on, passing, persuading, said, tap, way } from './taps.js';

const motion = w => w.constitution.motions.find(m => m.terms.purpose === 'water' && m.proposer === you(w)) ?? null;
/** Whether the man at the door has had his answer: he comes back once more, when the water is there. */
const heard = w => { const t = w.constitution.told['newcomer-water']; return !!t && (t.stage > 0 || t.was !== null); };
/** What was ordered on a full day waits for the next one. */
const setDown = (w, type) => w.agenda.some(a => a.person === you(w) && a.order?.type === type);
const voted = w => !!cisternOf(w) || openDecrees(w, 'works', 'water').length > 0;
const brought = w => !!motion(w) || setDown(w, 'polity.propose') || voted(w);
const matter = (w, kind) => openCases(w).find(c => c.kind === kind && isYours(w, c)) ?? null;
/** What was ordered waits for tomorrow, because the day is full. */
const full = w => ['polity.propose', 'polity.persuade', 'build'].some(type => setDown(w, type)), FULL = 'The day is full. What you ordered is done tomorrow.', TODAY = 'The day goes by.';
/** The last vote on it was lost, and nothing has been brought since. */
const lost = w => !brought(w) && w.constitution.votes.findLast(v => v.purpose === 'water')?.passed === false;

/** `opens`: the parts of the page that a station needs and the ones before it did not; `waits`: only time can bring it further. */
export const STATIONS = Object.freeze([
  {
    id: 'door', icon: 'door', title: 'Somebody at your door', wish: 'Hear the man at your door, and answer him.', opens: [], done: heard,
    taps: (w, now) => hearing(matter(w, 'newcomer-water'), {
      why: `I am ${now.speaker?.name ?? 'your steward'}, and I keep your house. This is Cosa, a small walled town above the sea. You are one of the two who run it this year, and somebody is already at the door.`,
      press: 'Answer as you like.', how: 'No answer is the right one. Beneath each stands what it costs you. Point at one, or press its mark, and you see whom it pleases.' })
  },
  {
    id: 'thirst', icon: 'water', title: 'Who has no water', wish: 'Find out which houses have no water.', opens: ['lenses'], done: (w, seen) => seen.has('overlay:thirsty') || brought(w),
    taps: () => [
      tap('#lens-list:not([hidden]) [data-overlay="thirsty"]', 'Press “Who lacks water?”.', 'Each lens shows one thing about the town that you cannot see from up here.', { open: true }),
      tap('#lens-toggle', 'Press the eye.', 'He may be right. See for yourself before you spend anything.')
    ]
  },
  {
    id: 'money', icon: 'coin', title: 'The money', wish: 'Ask the council to pay for wells and cisterns.', opens: ['hub:council'], done: brought,
    taps: (w, now) => [
      tap(on('government', `.pl-choices > .pl-do:has([data-order*='"purpose":"water"'])`), 'Bring the wells and cisterns.', lost(w) ? 'Bring it once more, and win a voice before they sit down.' : 'This is what the town needs most. Beneath each stands what it costs, and who would be against it.', { clear: [on('government', '.pl-choices')] }),
      ...way(now, 'government', lost(w) ? 'As many were against it as for it, and that is a no. Nobody here changes his mind overnight. Bring it again.' : 'Where it is red there is no water. A cistern costs money, the money belongs to the town, and only the council can give it.', { open: true })
    ]
  },
  {
    id: 'voice', icon: 'clasp', title: 'One voice more', wish: 'Win a councillor over before they vote.', opens: [], done: w => voted(w) || !!motion(w) && Object.keys(motion(w).pledges).length > 0, waits: full,
    taps: (w, now) => full(w) ? passing(now, FULL, TODAY) : [...persuading('As many are for it as against it, and that would be a no.', 'He is against it, but not by much.'), ...way(now, 'government', 'It lies before the council. Win a voice before they vote.')]
  },
  {
    id: 'vote', icon: 'uti', title: 'They vote', wish: 'Let a day pass, and see how they vote.', opens: [], done: voted, waits: w => !!motion(w),
    taps: (w, now) => passing(now, 'The council sits tomorrow.', TODAY)
  },
  {
    id: 'ground', icon: 'target', title: 'The ground', wish: 'Choose the ground for a cistern.', opens: ['works'], done: w => !!cisternOf(w), tool: 'cistern', site: w => waterSite(w, 'cistern'), waits: full,
    taps: (w, now) => full(w) ? passing(now, FULL, TODAY) : building('cistern', 'Take the cistern.', 'A well needs water in the ground, and this hill has little. What we drink here has fallen on our roofs.', 'From there a cistern reaches the houses that have no water.')
  },
  {
    id: 'builder', icon: 'tools', title: 'The builder', wish: 'Let the work to a builder, and approve it when it is done.', opens: [], done: w => cisternOf(w)?.state === 'done', waits: w => !matter(w, 'letting') && !matter(w, 'approval'),
    taps(w, now) {
      const bids = matter(w, 'letting'), shown = matter(w, 'approval');
      return bids ? hearing(bids, { door: 'Have them read out.', why: 'The bids are in.', press: 'Choose a builder.', how: 'He gets half the money now, and half when the work is approved. A low price from a man of bad name is a high one.' })
        : shown ? hearing(shown, { door: 'Hear him.', why: 'He says that it is finished.', press: 'Go there, or answer him.', how: 'You may see it for yourself before you pay. He would prefer that you did not.' })
        : passing(now, cisternOf(w)?.state === 'running' ? 'Now he digs, and plasters, and swears at his men.' : 'The town has no builders of its own. A crier calls for bids, and on a market day they are opened.', 'The days go by. They stop by themselves when somebody needs you.');
    }
  },
  {
    id: 'bucket', icon: 'walk', title: 'The first bucket', wish: 'Go down and see the first bucket drawn.', opens: ['scales', 'rounds'], done: storyOver, waits: w => !matter(w, 'newcomer-water'),
    taps(w, now) {
      const c = matter(w, 'newcomer-water'); if (!c) return passing(now, 'It is paid for. Tomorrow the street comes to see it.', TODAY);
      return [
        tap('#rounds[data-screen="hearing"] .round-choices', 'Say something.', 'There he is, and half the street with him.', { clear: ['#rounds h2'] }),
        tap([], '', 'Your feet know the way. What you have built stands beside it, and what you have not.', { clear: ['#rounds', '.walk-bar'], when: '#rounds[data-screen="road"]' }),
        tap(`#rounds[data-screen="list"] [data-stop="${c.id}"]`, 'Choose “The first bucket”.', 'These are the people you could call on today.'),
        tap('.walk-over [data-action="rounds"]', 'Press “Make the rounds”.', 'This is the forum, as those see it who live here.'),
        ...(now.walks ? [tap('.scales [data-action="walk"]', 'Go down into the street.', 'It is full, and the whole street is standing round it. You should be seen there.')] : []),
        ...hearing(c, { door: 'Hear him.', why: 'It is full, and the whole street is standing round it.', press: 'Say something.', how: 'There he is, and half the street with him.' })
      ];
    }
  }
]);

/** Where the player stands in the first days: { station, index }, or null when the story is over or this is another campaign. `seen`: what has been looked at. */
export function stationNow(w, seen) {
  if (!firstDaysStill(w)) return null; const index = STATIONS.findIndex(s => !s.done(w, seen)); return index < 0 ? null : { station: STATIONS[index], index };
}
/** What could be pressed next, the nearest first: the first that is on the page is the one. */
export const tapsOf = (w, station, now) => [...said(station.id === 'thirst' ? 'That is most of the work: somebody asks, you answer, and it is remembered.' : ''), ...station.taps(w, now), ...back];
/** Whether only time can bring it further. */
export const waitsForTime = (w, station) => !!station.waits?.(w);
/** The parts of the page that have been needed so far. */
export const openedBy = index => new Set(STATIONS.slice(0, index + 1).flatMap(s => s.opens));
/** Everything that is opened one after the other. What no station opens waits for the end of the story. */
export const PARTS_OF_PAGE = Object.freeze(['lenses', 'hub:council', 'works', 'scales', 'rounds', 'hub:town', 'hub:people', 'hub:trade', 'hub:records', 'map', 'goals', 'hearing']);
