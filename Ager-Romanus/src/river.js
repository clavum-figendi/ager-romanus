// The state of the water and the thatch today. The year's outlook (`w.weather`) belongs to the harvest alone; rivers,
// barges and fires follow the days that have actually passed, as local-weather.js tells them.
import { localDay,riverSky } from './local-weather.js';

let last;
/** The season and the recent rain set the state of the river for all routes. */
export function waterState(w){
 if(!w.constitution)return w.weather;
 const place=w.geography?.placeId??w.options.scenario;
 if(last&&last.day===w.day&&last.seed===w.seed&&last.place===place&&last.outlook===w.weather)return last.sky;
 const sky=riverSky(w);
 last={seed:w.seed,day:w.day,place,outlook:w.weather,sky};
 return sky;
}
/** What fire finds on the roofs. */
export const roofState = w => w.constitution ? localDay(w).sky : w.weather;
