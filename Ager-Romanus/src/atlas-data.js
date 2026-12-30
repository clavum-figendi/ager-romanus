// Offline historical geography. Source/rights details belong in Civilopedia/Credits.
import { ATLAS_PLACES as places } from '../content/geography/places.js';
import { OFFLINE_GEOGRAPHY } from '../content/geography/offline-geometry.js';
import { NORTHERN_LAND } from '../content/geography/northern-land.js';
import { FRONTIER_PLACES } from '../content/geography/frontier-places.js';
// Campaigns run from 273 to 36 BCE: places that endured stay on the map through
// the late Republic; Carthage and Corinth leave it when Rome destroys them in 146.
const DESTROYED = { carthago: 146, korinthos: 146 };
export const ATLAS_PLACES = Object.freeze([...places.map(p => p.period.toBCE === 200 ? Object.freeze({ ...p, period: Object.freeze({ ...p.period, toBCE: DESTROYED[p.id] ?? 30 }) }) : p), ...FRONTIER_PLACES]);
/** The outline was cut off at 46° N, through Gaul and the neck of Crimea. The land beyond is joined on along the cut, so that no map draws a sea there. */
function carriedNorth(world) {
  const [first, ...others] = world.land.features, polygons = first.geometry.coordinates, holding = lon => polygons.findIndex(([ring]) => ring.some(p => p[0] === lon && p[1] === 46));
  const main = holding(-1.10285), crimea = holding(34.85257), [coast] = polygons[main], [round] = polygons[crimea], { west, east, islands } = NORTHERN_LAND, [w, s, e] = world.bounds;
  const joined = [...coast.slice(0, -1), ...west, round.at(-2), ...round.slice(0, -2), ...east, coast[0]], coordinates = [...polygons.map((p, i) => i === main ? [joined] : p).filter((_, i) => i !== crimea), ...islands.map(ring => [ring])];
  return { ...world, bounds: [w, s, e, 48.5], land: { ...world.land, features: [{ ...first, geometry: { ...first.geometry, coordinates } }, ...others] } };
}
export const COAST_DATA = { ...OFFLINE_GEOGRAPHY, world: carriedNorth(OFFLINE_GEOGRAPHY.world) };
export const ATLAS_GEOGRAPHY = COAST_DATA;
export const ATLAS_CREDITS = Object.freeze([
 {id:'regional-relief',what:'Relief of the regional maps',label:'Mapzen · Copernicus/EU-DEM · USGS · NOAA',rights:'Open terrain data; provider notices apply',url:'https://registry.opendata.aws/terrain-tiles/',licenseUrl:'https://land.copernicus.eu/en/data-policy',changes:'Produced using Copernicus data and information funded by the European Union — EU-DEM layers. Generated using European Union’s Copernicus Land Monitoring Service information. Nine tiles decoded and resampled into measured relief; artistic hillshade and colors added. USGS SRTM/GMTED2010 and NOAA ETOPO1 credit retained. No institutional endorsement; modern relief does not establish exact ancient coastlines.'},
 {id:'gazetteer-heights',what:'Relief of seven regional maps',label:'GeoNames',rights:'CC BY 4.0',url:'https://www.geonames.org/',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',changes:'Round Luna, Copia, Turris Libisonis, Aleria, Buthrotum, Equestris and Muranum the ground is drawn between the heights that this gazetteer gives for its entries, from the radar survey of the Space Shuttle (SRTM).'},
 {id:'world-heights',what:'Heights of the world map',label:'Mapzen terrain tiles, as resampled for pvlib python',rights:'Open terrain data; provider notices apply',url:'https://github.com/pvlib/pvlib-python',licenseUrl:'https://registry.opendata.aws/terrain-tiles/',changes:'The altitude table of pvlib python 0.16.2 (© pvlib python contributors, BSD 3-clause), cropped to the Mediterranean, smoothed and stored in 256 steps.'},
 {id:'blue-marble',what:'Colour of the land on the world map',label:'NASA Earth Observatory, Blue Marble Next Generation',rights:'Public domain',url:'https://visibleearth.nasa.gov/collection/1484/blue-marble',licenseUrl:'https://www.earthdata.nasa.gov/engage/open-data-services-software-policies/data-use-guidance',changes:'Cropped, halved and carried over the modern shore. Present-day ground, not a picture of the ancient one.'},
 {id:'itiner-e',what:'Roman roads',label:'Itiner-e · de Soto, Pažout, Brughmans and contributors',rights:'CC BY 4.0',url:'https://doi.org/10.5281/zenodo.17122148',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',changes:'Static 2024 road geometry subset transformed from ellipsoidal Mercator to longitude/latitude. Selected early corridors use later recorded alignments as reconstructions. Unknown dates do not establish Republican use; later Portus and Neronian routes are excluded.'},
 {id:'pleiades',what:'Ancient places and their names',label:'Pleiades contributors',rights:'CC BY 3.0',url:'https://pleiades.stoa.org/credits',licenseUrl:'https://creativecommons.org/licenses/by/3.0/',changes:'Selected representative coordinates, curated ancient names and campaign date windows. Coordinates rounded to seven decimal places.'},
 {id:'natural-earth',what:'Coastlines, the Tiber, and the fine relief of the world map',label:'Natural Earth',rights:'Public domain',url:'https://www.naturalearthdata.com/',licenseUrl:'https://www.naturalearthdata.com/about/terms-of-use/',changes:'1:10m modern land polygons clipped and simplified; shaded relief cropped and reduced to light and shade; Tiber centerline simplified. Modern geography is the cartographic background; the Republican shoreline is drawn over it where known.'},
 {id:'osm-anio',what:'The river Anio',label:'© OpenStreetMap contributors',rights:'ODbL 1.0',url:'https://www.openstreetmap.org/relation/2069637',licenseUrl:'https://opendatacommons.org/licenses/odbl/1-0/',changes:'River geometry obtained via Pleiades place 422834, OSM relation version 37 (2023-08-21), simplified and rounded; this derived river database remains under ODbL. Keep attribution with maps and the data layer.'}
]);
const ostiaSource='https://www.ancientportsantiques.com/wp-content/uploads/Documents/PLACES/ItalyWest/Portus/Ostia-Salomon2018.pdf';
export const OSTIA_CITY_MAP = Object.freeze({
 id:'ostia-castrum',placeId:'ostia',yearBCE:240,
 // A center selected near the later Forum, not an ancient surveyed coordinate.
 center:{lat:41.7554,lon:12.2894},grid:{width:64,height:64,metersPerTile:20,north:'up',east:'right'},
 sourceUrl:ostiaSource,sourcePassages:'Salomon et al. 2018, pp. 267–268, Figs. 1–2, 6, 9–10',
 castrum:{approxLengthMeters:193,approxWidthMeters:120,axis:'ENE–WSW / NNW–SSE',approxDecumanusBearingDegrees:62,centerTile:[32,32]},
 anchors:[
  {id:'castrum',name:'Castrum',tile:[32,32],kind:'urban',evidence:'Fortified rectangle in tufa: the early settlement, a small part of the later Imperial city.'},
  {id:'tiberis',name:'Tiberis',tile:[32,23],kind:'river',evidence:'River north of the castrum; earlier channel closer than the modern river. This tile is an authored approximate bank/landing connection.'},
  {id:'via-ostiensis',name:'To Roma',tile:[61,24],kind:'road',evidence:'Eastern/upstream connection along the approximate later Via Ostiensis corridor; exact route and tile are interpretive.'},
  {id:'via-laurentina',name:'To the countryside',tile:[43,61],kind:'road',evidence:'Southern landward approach; a proposed pre-castrum road, its line in 240 BCE inferred.'}
 ],
 landscape:{riverSide:'north / northwest',downstream:'west / southwest',seaDirection:'west / southwest, beyond the castrum; do not use the modern delta mouth for the city map',terrain:['low alluvial plain','wetlands and salt-working landscape toward the delta lagoons','agricultural hinterland inland, especially east and south'],relief:'Low delta relief: flat ground between the dunes and the river.'},
 provenance:{classification:'Strong reconstruction',layout:'193 × 120 m follows Salomon et al. 2018. Other syntheses give approximately 194 × 126 m. The approximate 62° axis and center are cartographic choices consistent with the orientation of the archaeological plan.',water:'The river shifted north between the fourth and first centuries BCE. The study places the castrum away from the river mouth but near the river; it does not fix one exact 240 BCE bank or shoreline.',scale:'1280 m square is an authored playable envelope. No precise ancient private parcels, farms, ownership boundaries, city population or landing structure are claimed.',period:'Use the early fortified nucleus. Leave out the Hadrianic Capitolium, theatre, Claudian/Trajanic Portus, Imperial apartment blocks or the 63–58 BCE outer city wall as existing in 240/218 BCE.',office:'Ostia’s own magistrates are first named in the first century BCE (P. Lucilius Gamala, CIL XIV 375; C. Cartilius Poplicola, eight times duovir), and the town’s list of magistrates begins in 49 BCE. Rome’s quaestor for the fleet sat here, by tradition from 267 BCE. How the colony of the third century governed itself is not recorded: the office you hold is modelled on the two magistrates of later citizen colonies.'}
});
// Explicitly for newly created atlas campaigns only. Never rename old saves.
export const ATLAS_NEIGHBOR_LINKS = Object.freeze([
 {neighborId:0,placeId:'laurentum',historyId:'neighbors'},
 {neighborId:1,placeId:'lavinium',historyId:'neighbors'},
 {neighborId:2,placeId:'fregenae',historyId:'neighbors'},
 {neighborId:3,placeId:'roma',historyId:'landing'}
]);
export function visiblePlaces(yearBCE=240){
 if(!Number.isFinite(yearBCE)||yearBCE<=0) return [];
 return ATLAS_PLACES.filter(p=>yearBCE<=p.period.fromBCE&&yearBCE>=p.period.toBCE);
}
export function atlasPlace(id){return ATLAS_PLACES.find(p=>p.id===id||p.sourceId===id)||null;}
// Strings resolve place IDs directly. Objects must explicitly opt into the new
// geography with world.geography.atlasId; legacy worlds intentionally return null.
export function placeForWorld(world,entity=null){
 if(typeof world==='string')return atlasPlace(world);
 if(!world?.geography?.placeId)return null;
 if(entity===null||entity==='city')return atlasPlace(world.geography.placeId);
 if(world.geography.atlasId!=='ostia-castrum')return null;
 const neighborId=typeof entity==='number'?entity:entity?.neighborId??(entity?.kind==='neighbor'?entity.id:null);
 const link=ATLAS_NEIGHBOR_LINKS.find(l=>l.neighborId===neighborId);
 return link?atlasPlace(link.placeId):null;
}

// The continental simplification cuts straight across the promontory of
// Ansedonia. Restore the headland between the same two source vertices.
// Approximate coast guided by Mapzen relief and the site of Portus Cosanus.
function promontory(coords){
 if(typeof coords[0]?.[0]!=='number')return coords.map(promontory);
 // Approximate Republican shoreline. Retain the two capes of the bay,
 // the Posillipo headland, the arc of Puteoli and the Misenum promontory.
 const east=coords.findIndex(p=>p[0]===14.47637&&p[1]===40.695102);
 const west=coords.findIndex(p=>p[0]===14.052257&&p[1]>40.83&&p[1]<40.84);
 if(east>=0&&west>east)coords=[...coords.slice(0,east+1),
  [14.471,40.724],[14.445,40.742],[14.42,40.751],[14.376,40.764],[14.349,40.786],[14.322,40.813],
  [14.296,40.834],[14.26,40.843],[14.238,40.83],[14.22,40.832],[14.206,40.823],[14.183,40.8],
  [14.178,40.808],[14.188,40.821],[14.169,40.825],[14.156,40.819],[14.143,40.822],[14.127,40.819],
  [14.118,40.829],[14.099,40.831],[14.083,40.827],[14.078,40.817],[14.087,40.804],[14.093,40.797],
  [14.087,40.789],[14.097,40.785],[14.086,40.781],[14.063,40.79],[14.047,40.789],[14.056,40.805],
  [14.046,40.812],...coords.slice(west)];
 return coords.flatMap((p,i)=>p[0]===11.333018&&coords[i+1]?.[0]===11.259044?
  [p,[11.306,42.403],[11.296,42.405],[11.29,42.403],[11.281,42.405],[11.275,42.41],[11.274,42.417]]:[p]);
}
export const TERRITORY_LAND=ATLAS_GEOGRAPHY.world.land.features.map(f=>({...f,
 geometry:{...f.geometry,coordinates:promontory(f.geometry.coordinates)}}));
