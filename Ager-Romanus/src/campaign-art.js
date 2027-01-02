import {eraOf} from './towns.js';
import {charterOf} from './founding.js';
import {PLATES} from './plates.js';
import {sceneArtURL} from './city-sprites.js';

const OSTIA = new Set(['colony', 'harbor', 'wartime-218']);
/** Place-only cards can also show the first view of a town without a square plate. */
const FIRST = Object.freeze({ tarracina: 'tarracina-329', equestris: 'equestris-45', muranum: 'muranum-132' });

/** Use the chosen opening before falling back to the place's general view. */
export function campaignPainting(scenario, place, year) {
  const opening = year ? `${place}-${year}` : OSTIA.has(scenario) ? `ostia-${scenario}` : scenario;
  return sceneArtURL(opening) ?? PLATES[place] ?? PLATES[scenario] ?? sceneArtURL(FIRST[place]) ?? null;
}

export function settingPicture(w){
 const own=charterOf(w.options)?.picture;
 return own?sceneArtURL(own):campaignPainting(w.options.scenario,w.geography?.placeId,eraOf(w.options)?.start);
}
