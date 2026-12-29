// Four working parts share the daylight. A turn starts shortly after sunrise.
// Leave dusk and the four night watches available even on a fully booked day.
import { DAY_SHARE } from './roman-day.js';
import { PARTS } from './polity/desk.js';
import { inTown, you } from './polity/state.js';
import { ico } from './icons.js';
import { escapeHTML } from './view.js';

const start = DAY_SHARE / 8;
const part = DAY_SHARE / PARTS.length;
export const solarPhase = fraction => fraction < DAY_SHARE ? start + fraction * (DAY_SHARE - start) / DAY_SHARE : fraction;
export const phaseAt = count => part * count;
export const completed = fraction => Math.min(PARTS.length, Math.max(0, Math.floor(fraction / part + 1e-8)));
export const partName = fraction => PARTS[completed(fraction)] ?? 'Night';

/** After a reload, a paid order, or an appointment coming due, the earliest
 * possible hour is the end of the last part already used today. */
export function booked(w) {
  let end = 0;
  if (w.constitution) {
    const me = you(w);
    for (const entry of w.agenda) if (entry.person === me && entry.day === w.day)
      end = Math.max(end, entry.part + entry.parts);
  } else {
    // Older single-office campaigns have no agenda. The signed orders
    // themselves tell how much of this day has been spent.
    for (let i = (w.journal?.length ?? 0) - 1; i >= 0 && w.journal[i].day === w.day; i--) {
      const type = w.journal[i].command.type;
      if (['civic.case','civic.answer','decide','caller.deal','envoy.receive'].includes(type)) end += 2;
      if (type === 'society.resolveDispute') end += 4;
      if (type === 'civic.story') end++;
    }
  }
  return Math.min(PARTS.length, end);
}

export function elapsedOrder(w, fraction) {
  if (!w.constitution || !inTown(w, you(w))) return null;
  const through = completed(fraction);
  return through > booked(w) ? { type: 'polity.elapsed', through } : null;
}

// Time runs slowly enough to read, with a manual step available even on pause.
export const readingRate = 1 / 120;
export const livePage = name => ['day','desk','council','society','journeys','people','government','faces','decrees'].includes(name);
/** The clock on a page. `beside` tells that the clock of the town stands on the same screen: that one says whether time runs, and stops it. */
export function clockHTML(date, part, running, reading, beside = false) {
  const action = running ? 'Pause' : 'Resume';
  return `<span><b>${escapeHTML(part)}</b>${beside ? '' : ` · <small>${running ? reading ? '2 min/day' : 'Time running' : 'Paused'}</small>`}<br>${escapeHTML(date)}</span>
    ${beside ? '' : `<button type="button" aria-label="${action} calendar" title="${action} calendar" data-clock="toggle">${ico(running ? 'pause' : 'play', 20)}</button>`}
    <button type="button" data-clock="next" aria-label="Advance to tomorrow">Tomorrow ${ico('forward', 16)}</button>`;
}
