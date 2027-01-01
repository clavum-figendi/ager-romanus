// A view of another playable settlement. The traveller and all business
// remain in the home simulation. No ticks, orders or saves use this world.
import { atlasPlace } from './atlas-data.js';
import { startCampaign } from './new-campaign.js';
import { transitionDue } from './polity/government.js';
import { RECORDS, YEAR, yearNow } from './polity/state.js';
import { townOf } from './towns.js';
import { EMPORIA } from './emporia.js';
import { homeOf, journeyTo } from './visit.js';

// The two Ostia careers at 240 share a survey. Use the civic one. Rome
// remains a distinct destination even when the final leg starts in Ostia.
const other = { colony: 'ostia', 'wartime-218': 'ostia', 'sicily-agyrium': 'agyrium' };
const catalogue = RECORDS.flatMap(({ scenario, startBCE }) => {
  const town = townOf(scenario), id = town?.place ?? other[scenario];
  if (!id) return [];
  const site = atlasPlace(id), era = town && town.start !== startBCE ? town.eras.findIndex(e => e.start === startBCE) + 1 : 0;
  const opens = (era ? town.eras[era - 1] : town)?.opens ?? 0;
  return [{ site, name: town?.town ?? site.name, scenario, era, opening: startBCE, opens }];
}).sort((a, b) => a.opening - b.opening);

/** The most recent survey already in use, in BCE and days from March.
 * Do not show a Roman refoundation for an older city sharing its name. */
export function playableAt(name, year, day = 0) {
  if (!Number.isInteger(year) || !Number.isInteger(day) || day < 0 || day >= YEAR) return null;
  const row = catalogue.find(r => (name === r.name || name === r.site.name) &&
    (year < r.opening || year === r.opening && day >= r.opens));
  if (!row) return null;
  const { site, scenario, era, opening } = row;
  // A Roman colonial survey would misrepresent Samnite-held Fregellae
  // after the capture and before the Roman return (Livy 9.12, 9.28).
  if (site.id === 'fregellae' && year <= 320 && year > 313) return null;
  // Town fates: Opimius destroyed Fregellae in 125, Cosa suffered a
  // major break around 70, and Junonia did not survive the repeal in 121.
  if (year < site.period.toBCE || site.id === 'fregellae' && year <= 125 ||
    site.id === 'cosa' && year <= 70 || site.id === 'carthage' && opening === 122 && year < 122) return null;
  return { name, place: site.id, lon: site.lon, lat: site.lat, scenario, era, opening, year, day };
}

/** Resolve a proposal or an existing visit. Once the party has left, a
 * subsequent road closure or change of mood cannot erase its destination. */
export function visitDestination(w, to = w.peers?.visit?.to) {
  if (!Number.isInteger(to) || to < 0 || to >= 4 + EMPORIA.length || to < 4 && !w.neighbors?.[to]) return null;
  const name = homeOf(w, to), target = playableAt(name, yearNow(w), w.day % YEAR);
  if (!target || target.place === w.geography?.placeId) return null;
  const prior = w.peers?.visit, travelling = prior?.to === to;
  const way = travelling ? null : journeyTo(w, to);
  if (!travelling && !way) return null;
  // Legacy visits have no itinerary on file. Palma to Tarraco always
  // requires a crossing, including on saves predating the sea-route fix.
  const home = atlasPlace(w.geography?.placeId);
  const origin = home ? { place: home.id, name: townOf(w.options.scenario)?.town ?? home.name, lon: home.lon, lat: home.lat } : null;
  const route = w.routes.find(r => r.from === to && r.open && r.closedUntil <= (travelling ? prior.left : w.day));
  const mode = to >= 4 || home?.id === 'palma' && target.place === 'tarraco' ? 'sea' :
    way?.legs?.[0]?.mode ?? route?.type ?? w.routes[to]?.type;
  return mode ? { ...target, to, origin, mode } : null;
}

/** Fresh, disposable scene input. The opening supplies its real survey,
 * buildings and inhabitants. Age, weather and streets see the visit date.
 * Only a dated/elapsed phase change can be projected without playing. */
export function destinationWorld(w, target = visitDestination(w)) {
  if (!target) return null;
  const view = startCampaign(target.scenario, { era: target.era, seed: w.seed });
  view.day = (view.startYearBCE - target.year) * YEAR + target.day;
  const change = transitionDue(view);
  if (change?.when.every(c => c.kind === 'year' || c.kind === 'elapsed')) view.constitution.phase = change.to;
  return view;
}
