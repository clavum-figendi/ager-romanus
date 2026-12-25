// The state of the water and the thatch today. The year's outlook (`w.weather`) belongs to the harvest alone; rivers,
// barges and fires follow the days that have actually passed, as local-weather.js tells them.
import { localDay } from './local-weather.js';

const SEASON = Object.freeze([12, -22, 4, 14]), MEMORY = 12, LOW = 72, HIGH = 138;
let last = { seed: null, day: -1, place: null, outlook: '', level: 100 };
/** The river against its usual height, 100: the season and the last twelve days of rain and sun. */
export function riverLevel(w) {
  const place = w.geography?.placeId ?? w.options.scenario;
  if (last.day === w.day && last.seed === w.seed && last.place === place && last.outlook === w.weather) return last.level;
  let level = 100 + SEASON[Math.floor(w.day % 360 / 90)];
  for (let d = Math.max(0, w.day - MEMORY); d <= w.day; d++) { const { sky, rain } = localDay(w, d); level += sky === 'storm' ? 14 : rain ? 7 : -3; }
  last = { seed: w.seed, day: w.day, place, outlook: w.weather, level }; return level;
}
/** What carriers find: `dry`, `storm` or `fair`. Campaigns without a constitution keep the yearly label. */
export const waterState = w => !w.constitution ? w.weather : riverLevel(w) < LOW ? 'dry' : riverLevel(w) > HIGH ? 'storm' : 'fair';
/** What fire finds on the roofs. */
export const roofState = w => w.constitution ? localDay(w).sky : w.weather;
