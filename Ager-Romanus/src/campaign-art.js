import {eraOf} from './towns.js';
import {charterOf} from './founding.js';
import {PLATES} from './plates.js';
import {sceneArtURL} from './city-sprites.js';

const OSTIA = new Set(['colony', 'harbor', 'wartime-218']);

/** Use the chosen opening before falling back to the place's general view. */
export function campaignPainting(scenario, place, year) {
  const opening = year ? `${place}-${year}` : OSTIA.has(scenario) ? `ostia-${scenario}` : scenario;
  // Avoid monumental ports before their development. The two later
  // landscapes reused here show transport and terrain, not a dated event.
  if(place==='carthage')return sceneArtURL('carthage-122');
  if(!year){
    if(place==='placentia')return sceneArtURL('placentia-190');
    if(place==='aquileia')return sceneArtURL('aquileia-169');
    if(place==='puteoli')return sceneArtURL('landing');
    if(place==='alba-fucens')return sceneArtURL('alba-fucens-209');
    if(scenario==='harbor')return sceneArtURL('ostia-colony');
  }
  return sceneArtURL(opening) ?? PLATES[place] ?? PLATES[scenario] ?? null;
}

export function settingPicture(w){
 const own=charterOf(w.options)?.picture;
 return own?sceneArtURL(own):campaignPainting(w.options.scenario,w.geography?.placeId,eraOf(w.options)?.start);
}
