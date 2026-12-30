import {eraOf} from './towns.js';
import {charterOf} from './founding.js';
import {PLATES} from './plates.js';
import {sceneArtURL} from './city-sprites.js';

const OSTIA = new Set(['colony', 'harbor', 'wartime-218']);
/** Places nobody has painted yet: one of the painted scenes of the road stands for each. Discharged soldiers and their waggons at a ford below wooded hills, for the horsemen on the lake; carts on the stony road over a pass, for the halt on the Via Annia. */
const BORROWED = Object.freeze({ equestris: 'embassy-ford', muranum: 'embassy-baggage' });

/** Use the chosen opening before falling back to the place's general view. */
export function campaignPainting(scenario, place, year) {
  const opening = year ? `${place}-${year}` : OSTIA.has(scenario) ? `ostia-${scenario}` : scenario;
  return sceneArtURL(opening) ?? PLATES[place] ?? PLATES[scenario] ?? sceneArtURL(BORROWED[place]) ?? null;
}

export function settingPicture(w){
 const own=charterOf(w.options)?.picture;
 return own?sceneArtURL(own):campaignPainting(w.options.scenario,w.geography?.placeId,eraOf(w.options)?.start);
}
