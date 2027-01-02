// A few plans selected in common by the perspective view and the painted
// isometric map. The other plots retain each town's mix of local houses.
// The fractions control the legibility of each type in a small game town.
// They are drawing weights, never estimates of excavated frequencies.
import { noise } from './scene-model.js';

const COURT = new Set(['paestum', 'agyrium', 'copia', 'buthrotum', 'sinope', 'corinth']);
const FRAME = new Set(['lugdunum', 'equestris', 'placentia', 'aquileia', 'luna']);
const PIER = new Set(['carthage', 'carteia']);
const TERRACE = new Set(['tarraco', 'palma', 'turris']);
const LATIN = new Set(['ostia', 'cosa', 'alba-fucens', 'fregellae', 'brundisium', 'puteoli', 'aleria', 'muranum']);

/** Select a household at the date the town is represented. The opening,
 * not the current clock, is deliberate. A new year cannot rebuild a street. */
export function localPlan(place, start, id, level, rank) {
  const r = noise(id, 954), grand = level >= 3 || rank === 'family' || rank === 'stately';
  // Long lots beside the crossing and smaller houses turning round the
  // slope of Anxur. Keep even the most prosperous households low.
  if (place === 'fregellae' && start === 328) return r < .45 ? 'strip' : grand ? 'hipped' : r < .76 ? 'cottage' : 'angled';
  if (place === 'tarracina') return r < .38 ? 'angled' : r < .61 ? 'strip' : grand ? 'hipped' : 'cottage';
  if (PIER.has(place)) {
    // The game starts both African colonies after the destruction of 146.
    // Appian's besieged towers belong to the city that was lost. Inherited
    // building techniques are a regional parallel. Initial shelters win
    // over any completed house in the settlement renderer.
    if (place === 'carthage' && start <= 146) {
      if (grand && start === 44 && r < .42) return 'atrium';
      return r < .62 ? 'piercourt' : r < .8 ? 'cottage' : 'terraced';
    }
    return r < (grand ? .7 : .5) ? 'piercourt' : null;
  }
  if (FRAME.has(place)) {
    const alpine = place === 'lugdunum' || place === 'equestris';
    return r < (grand ? (alpine ? .36 : .12) : (alpine ? .66 : .48)) ? 'posthouse' : null;
  }
  if (place === 'narbo') {
    if (r < .19) return 'adobeCourt';
    if (r < .55) return start === 45 ? 'strip' : 'posthouse';
    return null;
  }
  if (COURT.has(place)) {
    if (place === 'corinth' && start === 44 && r > .7) return grand ? 'atrium' : 'strip';
    if (place === 'copia' && start === 72 && r > .67) return 'strip';
    return r < (grand ? .7 : level <= 1 ? .26 : .5) ? 'prostas' : null;
  }
  if (TERRACE.has(place)) {
    // A small share of tiled workyards in the later Roman base.
    if (place === 'tarraco' && start === 197 && r > .78) return 'strip';
    return r < (place === 'tarraco' && start === 218 ? .61 : .4) ? 'adobeCourt' : null;
  }
  if (LATIN.has(place)) {
    // Puteoli in the founding year lacks the tall rental fronts of the
    // busy later harbour. At the earliest sites keep the first streets low.
    if (place === 'puteoli' && start === 194) return grand ? (r < .5 ? 'hipped' : 'atrium') : r < .6 ? 'strip' : 'cottage';
    if (place === 'alba-fucens' && start === 303) return r < .55 ? 'strip' : grand ? 'hipped' : 'cottage';
    if (start > 200 && !grand && r > .79) return 'angled';
    if (!grand && r < (start > 160 ? .58 : .36)) return 'strip';
    if (grand && start <= 180 && r < (start < 150 ? .4 : .22)) return 'tetrastyle';
  }
  return null;
}
