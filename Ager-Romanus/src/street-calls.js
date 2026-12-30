// Single sounds of the town and the country: a beast that calls, the strokes of somebody at work, a word of greeting. Each family has a few
// takes (tools/build-audio-pack.py), and none is heard twice running. Which of them are near is read off the map and the figures; when they are
// heard is the soundscape's business (audio.js).
import { STREET_CALLS } from './street-pack-data.js';

/**
 * `run`: how many are heard one after another, `gap`: seconds from one to the next; `trim` brings the recordings to one loudness (measured
 * over the louder quarter of each take, not by ear).
 */
export const CALLS = Object.freeze({
  cattle: { takes: 5, run: [1, 2], gap: [2.8, 5.5], trim: .8 }, hens: { takes: 3, run: [1, 3], gap: [2.6, 4], trim: 1.6 }, pig: { takes: 1, run: [1, 2], gap: [1.6, 3], trim: 1 },
  sheep: { takes: 2, run: [2, 4], gap: [1.5, 3.4], trim: 1.6 }, horse: { takes: 3, run: [1, 2], gap: [2, 4.5], trim: .45 },
  saw: { takes: 4, run: [4, 8], gap: [.98, 1.2], trim: 1.8 }, chisel: { takes: 4, run: [5, 11], gap: [.5, .82], trim: 1.7 }, mallet: { takes: 6, run: [3, 7], gap: [.46, .8], trim: 1.6 },
  axe: { takes: 5, run: [4, 7], gap: [1.3, 1.9], trim: 1.6 }, pick: { takes: 4, run: [4, 8], gap: [1.2, 1.7], trim: 1.9 }, sickle: { takes: 5, run: [4, 8], gap: [1.25, 1.75], trim: 1.6 }, fruit: { takes: 3, run: [3, 6], gap: [1.1, 2.2], trim: 3 },
  'latin-m': { takes: 2, trim: 1 }, 'latin-f': { takes: 2, trim: 1 }, 'greek-m': { takes: 2, trim: .4 }, 'greek-f': { takes: 3, trim: 1.3 }
});
export const CALL_CLIPS = Object.freeze(Object.fromEntries(Object.keys(STREET_CALLS).map(key => [key, () => STREET_CALLS[key]])));
export const callKey = (family, take) => `call-${family}-${take + 1}`;

/** What a tile adds to the sound of its trade: a site its builders, a farm its beasts. `noise` is a fixed number of the tile's own. */
const BUILDERS = ['mallet', 'saw', 'chisel'];
const YARD = Object.freeze({ farm: ['hens', 'cattle', 'pig'], pasture: ['cattle', 'sheep'], stabulum: ['horse'], macellum: ['pig', 'hens'], market: ['hens'], forester: ['axe'], shipyard: ['saw', 'mallet'], quarry: ['pick', 'chisel'], monument: ['chisel'], tavern: ['horse'] });
export function tileCall(t) {
  const b = t.building; if (!b) return null;
  if (b.progress < 100) return BUILDERS[t.id % BUILDERS.length];
  const kept = b.condition === 0 ? null : YARD[b.type]; return kept ? kept[t.id % kept.length] : null;
}
const BEASTS = Object.freeze({ ox: 'cattle', cow: 'cattle', cattle: 'cattle', bull: 'cattle', mule: 'horse', horse: 'horse', sheep: 'sheep', goat: 'sheep', pig: 'pig', hen: 'hens' });
/** The call of a figure in the street that is, or leads, a beast. */
export const figureCall = a => BEASTS[a.kind] ?? BEASTS[a.beasts?.[0]?.kind] ?? null;
/** What the land gives to the ear besides its birds: beasts at grass, and the work of the season where hands are at it. */
export function fieldCalls(field, season) {
  const found = []; for (const h of field.grazing ?? []) if (h.count > 0 && BEASTS[h.species]) found.push([BEASTS[h.species], .7]);
  if (field.labor > 0 && season === 'Summer') found.push(['sickle', .66]); if (field.labor > 0 && season === 'Autumn') found.push(['fruit', .5]);
  return found;
}
/** The word somebody gives a stranger who stops him, by his tongue and sex; null where nobody has recorded his language. */
export const greeting = (tongue, sex) => tongue === 'greek' || tongue === 'latin' ? `${tongue}-${sex === 'f' ? 'f' : 'm'}` : null;
