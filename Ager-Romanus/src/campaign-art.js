import {PLATES} from './plates.js';
import {sceneArtURL} from './city-sprites.js';

const OSTIA = new Set(['colony', 'harbor', 'wartime-218']);

/** Use the chosen opening before falling back to the place's general view. */
export function campaignPainting(scenario, place, year) {
  const opening = year ? `${place}-${year}` : OSTIA.has(scenario) ? `ostia-${scenario}` : scenario;
  return sceneArtURL(opening) ?? PLATES[place] ?? PLATES[scenario] ?? null;
}
