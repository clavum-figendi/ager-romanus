// The farmer's year and Roman date reckoning (presentation only).
// Month tasks paraphrase the agricultural writers — Cato (De agri cultura),
// Varro (Res rusticae 1.27–37), Columella (11.2) — and the public festival calendar.
// The farmer's year is the engine's: twelve even months by the sun, from the spring. Dates are the civil calendar's
// (civil-calendar.js), which may run well ahead of it. Quinctilis and Sextilis are the months later named July and August.

import { EVIDENCE_PROFILE, evidenceProfileOf, cropCalendarOf, cropName, MEDITERRANEAN_CALENDAR, inCalendarWindow, CALENDAR_SOURCES } from './crop-calendars.js';
import { harvestDayOf } from './living.js';
import { cityYear, civil, gregorianDate, romanDay, LATIN_MONTHS } from './civil-calendar.js';

export const MONTHS = [
  { icon: 'spring', work: 'Prune and tie the vines; sow spring barley and millet; plough the fallow.', feast: 'Matronalia (1st), the Salii dance for Mars', tags: ['vines', 'sowing'] },
  { icon: 'spring', work: 'Hoe the young grain; start shearing; graze the meadows.', feast: 'Cerealia for Ceres; Parilia for the flocks (21st)', tags: ['weeding', 'flocks'] },
  { icon: 'pasture', work: 'Cut hay; second ploughing of the fallow; weed the grain once more.', feast: 'Ambarvalia: the fields are walked and purified', tags: ['hay'] },
  { icon: 'grain', work: 'Barley harvest, then wheat; reap high and leave the straw.', feast: 'Vestalia: millstones and donkeys go garlanded', tags: ['harvest'] },
  { icon: 'grain', work: 'Finish the wheat harvest; thresh on the floor with oxen or sledges.', feast: 'Ludi Apollinares', tags: ['harvest', 'threshing'] },
  { icon: 'granary', work: 'Winnow and store the grain; cut fodder; beware the late-summer fevers.', feast: 'Consualia and Opiconsivia for the stored harvest', tags: ['storage', 'fever'] },
  { icon: 'autumn', work: 'Ready the press, jars and baskets; plough for the autumn sowing.', feast: 'Ludi Romani, the great games', tags: ['vintage'] },
  { icon: 'amphora', work: 'Vintage and pressing; after the equinox begin sowing wheat.', feast: 'Meditrinalia: new wine is tasted (11th)', tags: ['vintage', 'sowing'] },
  { icon: 'grain', work: 'Sow wheat, emmer and beans; begin picking olives.', feast: 'Ludi Plebeii', tags: ['sowing', 'olives'] },
  { icon: 'amphora', work: 'Olive harvest and pressing; mend fences; sow late beans.', feast: 'Saturnalia (17th): masters serve, gifts are given', tags: ['olives'] },
  { icon: 'winter', work: 'Repair tools, cut wood and stakes, spread manure, dig ditches.', feast: 'Compitalia at the crossroads shrines', tags: ['repairs'] },
  { icon: 'winter', work: 'Prune trees, plant new vines, clean the ditches; purify the household.', feast: 'Lupercalia (15th); Parentalia for the dead', tags: ['pruning'] },
];

/** The date for the almanac: `month` is the month of the farmer's year by the sun (it picks the season's work); `auc` is the year of the city, `gregorian` the modern date; everything else is the civil date. */
export function almanacDate(dayIndex, startYearBCE = 240) {
  const c = civil(dayIndex, startYearBCE), gregorian = gregorianDate(dayIndex, startYearBCE);
  return { month: Math.floor((dayIndex % 360) / 30), day: c.day, civil: c, latin: LATIN_MONTHS[c.month], roman: romanDay(c), gregorian, yearLabel: gregorian.text.slice(gregorian.short.length + 1), auc: cityYear(c) };
}

/** Read-only observation API: sources live outside the save and content hash. */
export function calendarForWorld(w) {
  const profile = evidenceProfileOf(w), day = w.day % 360 + 1;
  const crops = Object.entries(w.content?.crops ?? {}).map(([id, definition]) => {
    const evidence = cropCalendarOf(w, id);
    return {
      id, label: cropName(definition), harvestDay: harvestDayOf(w, definition, id),
      sowing: evidence ? structuredClone(evidence.sowing) : [],
      harvestWindow: evidence ? [...evidence.harvest] : null,
      sowingNow: Boolean(evidence?.sowing.some(window => inCalendarWindow(day, window))),
      harvestNow: Boolean(evidence && inCalendarWindow(day, evidence.harvest)),
      evidence: evidence ? structuredClone(evidence) : null,
      sources: evidence ? evidence.citations.map(c => ({ ...c, ...CALENDAR_SOURCES[c.source] })) : [],
      caveat: evidence?.limitations ?? 'Released/authored date retained; no crop-specific historical window registered.',
    };
  });
  return { profile, dayOfYear: day, crops, caveat: profile === EVIDENCE_PROFILE ? MEDITERRANEAN_CALENDAR.chronology : 'Harvest days follow the game’s fixed farming calendar; in a living campaign every crop moves by the same few days.' };
}

/** Use instead of MONTHS[date.month] for opt-in campaign work hints. */
export function almanacForWorld(w) {
  const date = almanacDate(w.day, w.startYearBCE ?? 240), calendar = calendarForWorld(w);
  const month = structuredClone(MONTHS[date.month]);
  if (calendar.profile === EVIDENCE_PROFILE) {
    const tasks = calendar.crops.flatMap(crop => [
      ...(crop.sowingNow ? [`Sowing window: ${crop.label}`] : []),
      ...(crop.harvestNow ? [`Harvest window: ${crop.label}`] : []),
    ]);
    if (tasks.length) month.work = `${month.work} ${tasks.join('; ')}.`;
    month.tags = [...new Set(calendar.crops.flatMap(crop => [...(crop.sowingNow ? ['sowing'] : []), ...(crop.harvestNow ? ['harvest'] : [])]))];
  }
  return { date, month, calendar };
}
