// How a player is told where to press next. A tap names the place on the page and the words for it; a list of taps goes from the
// last thing to be pressed back to the first, so that the first of them that is on the page is the one that comes next, wherever
// the player has wandered. The first days (first-days.js) and the hints (hints.js) are made of them, and spotlight.js shows them.
// `now` is what the page lends: whether time rests (`paused`), whether one can go down into the street (`walks`), the hub of a
// page (`hub`), and what its tab and its line in the list of pages are called (`tab`, `page`).

/**
 * One press: `at`, where the light may lie, the first that is to be seen; `press`, what to do; `why`, told to whoever wants every
 * step explained. `clear`: what the voice must not lie over; `go`: the word on the voice’s own button, where there is only
 * something to read; `ground`: it lies on the marked ground of the map; `when`: it has no place, and holds while this is on the
 * page; `open`: the page is not dimmed, because the map is to be looked at; `bare`: nothing is lit, only something said.
 */
export const tap = (at, press, why = '', { clear = [], go = '', ...more } = {}) => ({ at: [at].flat(), press, why, clear, go, ...more });
/** Something on a page of the register. */
export const on = (panel, rest = '') => `#modal[data-panel="${panel}"] ${rest}`;
/** The way to a page from wherever one is: its tab, the list of pages on a phone, or the rail. */
export const way = (now, panel, why = '', more = {}) => [
  tap(`#modal:not([data-panel="${panel}"]) #hub-tabs [data-panel="${panel}"]`, `Open “${now.tab(panel)}”.`, why),
  tap(`#modal:not([data-panel="${panel}"]) #hub-pick:has(option[value="${panel}"]) select`, `Choose “${now.page(panel)}” from the list.`, why),
  tap(now.hub(panel) ? `.rail [data-hub="${now.hub(panel)}"]` : `.rail [data-panel="${panel}"]`, `Press “${now.rail(panel)}”.`, why, more)
];
const WORDS = { clear: ['.coram-words'] };
/** Somebody is heard: by his face over the town or at the door, then in the room, or on the page of the desk. `c` is his matter, null when nobody waits. */
export const hearing = (c, { door = 'Press his face to let him in.', why = '', press, how }) => [
  tap(['.coram-answers', on('desk', '.pl-card .pl-choices')], press, how, WORDS), tap('.coram-on', 'Press “Go on”.', 'Let him say it in his own time.', WORDS),
  ...(c ? [tap([`.matter[data-matter="${c.id}"]`, `#knock:not([hidden])[data-case="${c.id}"]`], door, why)] : [])
];
/** The choice of the ground for a work: the group, the work, the marked ground and, on a phone, the word that settles it. */
export const building = (key, press, why, there) => [
  tap('.works-confirm:not(:disabled)', 'Confirm it.', '', { clear: ['#placement'] }), tap([], 'Press the marked ground.', there, { clear: ['#placement'], ground: true, open: true }), tap(`#build-tray [data-tool="${key}"]`, press, why),
  tap('.works [data-category="water"]', 'Press “Water”.', 'Whoever carries out a decree also chooses the ground, and that is you.'), tap('[data-mobile-tray] [data-sheet="build"]', 'Press “Build”.', 'Whoever carries out a decree also chooses the ground, and that is you.')
];
/** A voice is won: with him, or whoever else could still be moved. `why` is told of the bar, `him` of the man. */
export const persuading = (why, him) => [
  tap(on('government', '.motion details[open] li:has([data-leans="against"]) .pl-do:has([data-order*=\'"how":"reason"\'])'), 'Reason with him. It takes a part of your day.', him, { clear: [on('government', '.motion .road')] }),
  tap(on('government', '.motion details[open] li .pl-do:has([data-order*=\'"how":"reason"\'])'), 'Reason with him. It takes a part of your day.', him, { clear: [on('government', '.motion .road')] }),
  tap(on('government', '.motion details:not([open]):has(.pl-people) > summary'), 'See who could still be moved.', why, { clear: [on('government', '.motion .road')] })
];
/** Time to pass: from the foot of an open page, or by the wheel on the map. */
export const passing = (now, why, meanwhile) => now.paused ? [tap('#modal [data-clock="next"]', 'Let the day pass.', why), tap('#pause', 'Let the days pass.', why)] : [tap('#pause', '', meanwhile)];

/** What stands in the way: what somebody has just said, `end` being what the voice adds to it. */
export const said = (end = '') => [tap('.coram-next [data-end]', 'Back to the town.', end, WORDS), tap('#answer-card .cta', 'Read what they say, and go on.', '', { clear: ['#answer-card article'] })];
/** The way back to the town from a page, a view or a tool that is not needed now. */
export const back = [
  tap('#modal .modal-close', 'Close the page.'), tap('.walk-leave', 'Go back to the map.'), tap('.scales [data-view-level="city"]:not([aria-pressed="true"])', 'Go back to the town.'),
  tap('[data-action="cancel-tool"]', 'Put this away.'), tap(['#inspector:not([hidden]) .x', '[data-action="close-catalogue"]'], 'Close this.')
];
