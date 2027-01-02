import {defencesOf} from './fortifications.js';
import {functioning} from './built.js';
import {streetMarks} from './street-business.js';
import {localDay} from './local-weather.js';
import {SURVEYED_GREEK_TEMPLES} from './surveyed-temples.js';
import {streetPlan} from './town-streets.js';
import {localCulture} from './place-look.js';
// Pure presentation helpers. Never read or advance the simulation RNG.
import { TOWNS, openingDay } from './towns.js';
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/** Whether a browser that hides the chip allows less than WebGL 2 promises of every one, by the renderer's `capabilities`: too little for the rich surfaces. */
export const isNarrow=({maxVaryings,maxTextures})=>maxVaryings<15||maxTextures<16;
/**
 * How richly the town is made. Its rich surfaces need the whole of a chip (`narrow`: isNarrow), and so many programs that a
 * phone's browser which builds them one after the other (`serial`: Firefox) is long about it: there they are for whoever asks
 * for them.
 */
export const renderBudget=(quality,{software=false,narrow=false,serial=false}={})=>!narrow&&(quality==='ultra'||quality!=='low'&&!software&&!serial)?'high':'economy';
/** How much of the open grass carries a wild tree: `noise(id,71)` above these. In the town more of it than outside, and a tall one above `tall`. */
export const WILD=Object.freeze({town:.74,country:.9,tall:.955});
export function noise(a,b=0){let n=Math.imul(a|0,374761393)^Math.imul(b|0,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;}
/** Legacy sky for earlier campaigns. The rules know one outlook for the whole year (world.weather: fair, dry,
 * rain or storm); the wet days within that year are drawn here from the seed, in spells of three days, and summers are
 * nearly dry. A wet year has more such days and a stormy year more storms among them; the clear days of a dry year's summer are 'dry'.
 * The day a campaign opens on is always clear. */
const WET_DAYS={fair:[.14,.03,.2,.24],dry:[.05,0,.08,.12],rain:[.3,.08,.38,.42],storm:[.3,.1,.4,.42]};
export function skyOf(world){
 if(world?.options?.settlementRevision==='settlement-v6')return localDay(world).sky;
 const outlook=Object.hasOwn(WET_DAYS,world?.weather)?world.weather:'fair',day=Number(world?.day)||0,season=Math.floor(((day%360)+360)%360/90),chance=WET_DAYS[outlook][season],r=noise(Math.floor(day/3),(world?.seed|0)+977);
 if(r>=chance||day===openingDay(world))return outlook==='dry'&&season===1?'dry':'fair';
 return r<chance*(outlook==='storm'?.4:.08)?'storm':'rain';
}
export const visualFor=(type,definitions)=>definitions?.[type]?.visual||type;
// Foundations, walls, roof, finished building. The HUD still shows exact labour.
export const scaffoldStage = (p=100) => p<33?12:p<66?48:p<100?82:100;
export function sceneSignature(world,definitions){
 if(!world?.map)return '';
 const m=world.map;let h=2166136261;
 const feed=s=>{for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}};
 feed(`${world.startYearBCE}/${world.constitution?.phase||''}/${world.options?.scenario||''}`);
 if(world.civic)feed(JSON.stringify(streetMarks(world))+Math.min(8,Math.floor(world.day/360)));
 feed(`${m.width}/${m.height}/${world.geography?.atlasId||''}/${world.geography?.placeId||''}/${Math.floor((world.day||0)/90)}/${snowDepth(world)}/${Math.floor(townYears(world)/10)}/${+pavedStreets(world)}/${world.options?.climate||''}/${(world.logistics?.crops??[]).map(c=>c.crop[0]).join('')}/${(world.settlement?.groves??[]).map(g=>g.estate+g.crop[0]).join('')}`);
 // Mix the common unbuilt parcel directly, avoiding a formatted string for every tile each tick.
 const mix=n=>{h=Math.imul(h^n,16777619);};
 for(const t of m.tiles){
  mix(t.id);feed(t.terrain);mix(0);
  if(t.ground)feed(t.ground);
  mix(t.road?1:0);
  const b=t.building,v=b&&visualFor(b.type,definitions);
  // A market closes at the same condition threshold used by public
  // commissions. At that point visiting traders leave the square.
  if(b?.type==='market')mix(+functioning(t));
  if(v)feed(`${v}/${b.type}:${scaffoldStage(b.progress)}:${b.level??1}${b.condition===0?':ruin':b.condition<70?':repair':''}:${b.progress===100?wearStage(world,t,v):1}`);
  mix(59);
 }
 return h>>>0;
}
export {terrainHeights} from './landscape-engine.js';
export function heightAt(x,z,map,heights){
 const ix=clamp(Math.floor(x),0,map.width-1),iz=clamp(Math.floor(z),0,map.height-1),u=clamp(x-ix,0,1),v=clamp(z-iz,0,1),w=map.width+1;
 const a=heights[iz*w+ix]*(1-u)+heights[iz*w+ix+1]*u,b=heights[(iz+1)*w+ix]*(1-u)+heights[(iz+1)*w+ix+1]*u;
 return a*(1-v)+b*v;
}
export const isRoad=t=>!!t&&(t.road||t.building?.type==='road');
export function neighbors(tile,map){return [[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz])=>{const x=tile.x+dx,z=tile.y+dz;return x>=0&&z>=0&&x<map.width&&z<map.height?map.tiles[z*map.width+x]:null;}).filter(Boolean);}
// Half-lengths of street from each street parcel towards its neighbours, along the straightened line of the street
// (town-streets.js): a street stored as a staircase of parcels is drawn, and walked, as the straight street it was.
export function roadSegments(map){const out=[],plan=streetPlan(map);for(const t of map.tiles)if(isRoad(t)){const [x,z]=plan.point(t.id),ns=neighbors(t,map).filter(isRoad);if(ns.length)for(const n of ns){const [u,v]=plan.point(n.id);out.push({tile:t,x,z,dx:(u-x)*.51,dz:(v-z)*.51});}else out.push({tile:t,x,z,dx:.35,dz:0});}return out;}
// A visual hint, not an authority check. The onSelect consumer must validate.
export function placementHint(tile,type,map,definitions){
 if(!tile||!type)return 'blocked';
 const visual=visualFor(type,definitions),role=definitions?.[type]?.role||visual;
 if(role==='bridge')return tile.terrain==='water'&&!tile.road&&!tile.building?'eligible':'blocked';
 if(tile.owner!=='public'||tile.terrain==='water'||(tile.building&&!(role==='road'&&!tile.road)))return 'blocked';
 if(definitions?.[type]?.terrain&&tile.terrain!==definitions[type].terrain)return 'blocked';
 if(['mine','quarry'].includes(role)&&tile.terrain!=='hill')return 'blocked';
 if(role==='forester'&&tile.terrain!=='forest')return 'blocked';
 const beside=definitions?.[type]?.adjacentTerrain??(['landing','harbor','shipyard','fishery'].includes(role)?'water':null);
 if(beside&&!neighbors(tile,map).some(t=>t.terrain===beside))return 'blocked';
 return 'eligible';
}
// How old the town and each building look. Presentation only: read from the world, never stored.
// A project carries the day its work started; buildings standing when the campaign opens date
// from the town's foundation, houses rebuilt at different times since.
/** Foundation dates (years BCE). Ostia's castrum: c. 300 (Meiggs, Roman Ostia); Cosa: 273
 * (Velleius 1.14; Livy, Per. 14); Fregellae: 328 (Livy 8.22); Agyrium refounded by Timoleon, 339
 * (Diodorus 16.82). A generated colony is founded when the campaign opens. */
const UNDATED_AGE = 60; // a village that nobody founded is drawn two generations old when it is first named
export const FOUNDED = Object.freeze({ ostia: 300, agyrium: 339, ...Object.fromEntries(Object.values(TOWNS).map(t => [t.place, t.founded ?? t.named + UNDATED_AGE])) });
/** An Italian allied town is older than Rome's reach: its streets have stood for generations. */
const ALLIED_AGE = 250;
const CIVIC = new Set(['temple', 'forum', 'basilica', 'wall', 'gate', 'granary', 'well', 'market']);
/** Years the town had stood when the campaign opened. */
export function foundedYearsBefore(w) {
  if (w.options?.scenario === 'italian-allied-town') return ALLIED_AGE;
  // The Caesarian scheme began afresh. Junonia's law had been repealed
  // in 121 BCE, and the survey already depicts the ruins separately.
  if (w.geography?.placeId === 'carthage' && w.startYearBCE === 44) return 0;
  const founded = FOUNDED[w.geography?.placeId];
  return founded ? Math.max(0, founded - w.startYearBCE) : 0;
}
export const townYears = w => foundedYearsBefore(w) + Math.floor((w.day ?? 0) / 360);
/** Age of the building on tile `t` in years. */
export function buildingAge(w, t, visual = t.building.type) {
  const b = t.building;
  if (Number.isInteger(b.started)) return Math.max(0, Math.floor((w.day - b.started) / 360));
  // Anxur was already inhabited. Vary the wear of its roof tiles at the
  // handover. The visual range does not assign dates to individual houses.
  if (w.options?.scenario === 'tarracina-329' && (visual === 'housing' || visual === 'temple')) {
    return Math.floor((w.day ?? 0) / 360 + noise(t.id, 704) * 28);
  }
  const before = foundedYearsBefore(w);
  return Math.floor((w.day ?? 0) / 360) + (CIVIC.has(visual) ? Math.floor(before * (.8 + .2 * noise(t.id, 701))) : Math.floor(before * (.25 + .75 * noise(t.id, 702))));
}
/** Weathering stage 0–4 (see WEAR_STAGES): age, then neglect makes a building look older. */
export function wearStage(w, t, visual) {
  const age = buildingAge(w, t, visual), c = t.building.condition ?? 100;
  const stage = age < 4 ? 0 : age < 15 ? 1 : age < 40 ? 2 : age < 80 ? 3 : 4;
  return Math.min(4, stage + (c < 30 ? 2 : c < 55 ? 1 : 0));
}
/** Livy 41.27 distinguishes stone in Rome from gravel outside in the
 * contracts of 174 BCE. Specific roads had stone before that (10.47).
 * Use 174 as a convention for established towns, not a date for every road. */
const PAVING_YEAR_BCE=174;
/** How many houses round the forum are shown as the houses of the landed families. */
const STATELY_HOUSES=12;
/**
 * A house's standing by where it stands, apart from the comfort it has reached: the houses on the forum are the landed
 * families' (the nearest of all, 'family', is the player's own; nobody lives in a ruin), and a dwelling off by itself in the country is a 'hut'.
 * Returns tile id → 'family' | 'stately' | 'hut'; other houses are ordinary street houses.
 */
export function housingStanding(map,definitions){
 const home=t=>!!t?.building&&visualFor(t.building.type,definitions)==='housing',forum=map.tiles.find(t=>t.building?.type==='forum'),out=new Map();
 if(!forum)return out;
 const reach=t=>Math.max(Math.abs(t.x-forum.x),Math.abs(t.y-forum.y)),homes=map.tiles.filter(home);
 homes.filter(t=>t.building.condition!==0&&reach(t)<=3).sort((a,b)=>reach(a)-reach(b)||a.id-b.id).slice(0,STATELY_HOUSES).forEach((t,i)=>out.set(t.id,i?'stately':'family'));
 for(const t of homes){
  if(reach(t)<=9)continue;
  let near=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const x=t.x+dx,y=t.y+dy;if(x>=0&&y>=0&&x<map.width&&y<map.height&&home(map.tiles[y*map.width+x]))near++;}
  if(near<=3)out.set(t.id,'hut');
 }
 return out;
}
// Local building traditions coexist with the colonial houses. The same parcels
// carry their local features in the plan and the perspective view.
export function houseTradition(geography, tile, level) {
 if(level>=3 || noise(tile.id,735)>.64)return null;
 const culture=localCulture(geography);
 if(culture==='gallic'&&level===1)return 'timber';
 if(culture==='punic')return 'terrace';
 if(culture==='hellenic'&&level===2)return 'portico';
 if(culture==='iberian'&&level===1)return 'stoneBase';
 return null;
}

/** The comfort a house is drawn at: its own, or the least its standing allows. */
export const houseLevel=(tile,standing)=>Math.max(tile.building.level??1,{family:4,stately:3}[standing]??1);
export function pavedStreets(w){
 const years=Math.floor((w?.day??0)/360),place=w?.geography?.placeId;
 if(TOWNS[w?.options?.scenario]?.named||(w?.startYearBCE??240)-years>PAVING_YEAR_BCE)return false;
 // Give a new settlement a decade of gravel. Sinope, Buthrotum and
 // Carteia inherit streets. Even Caesar's new Carthage starts in tents.
 if(place==='carthage')return years>=10;
 return ['sinope','buthrotum','carteia'].includes(place)||townYears(w)>=10;
}
// The Greek temples that stood before the Romans came: Paestum's three Doric temples (the "Basilica" and the temples of
// Hera and Athena, sixth and fifth centuries) and the archaic temple of Apollo that survived the sack of Corinth. Parcels
// are the town plan's (towns.js), centred in the larger campaign map.
const GREEK_TEMPLES = Object.freeze({ 'paestum-273': [[28, 37], [28, 39], [31, 23]], 'corinth-44': [[30, 46]] });
// Surveyed coordinates differ from the padded legacy grid.
export function templeOrder(world,t){
 if(world.options.scenario!=='paestum-273')return [6,15];
 const row=t.y-(world.map.width-64)/2;
 const [athena,second,first]=world.map.width===96?[22,35,37]:[23,37,39];
 return row===first?[9,18]:row===second?[6,14]:row===athena?[6,13]:[6,15];
}
export function greekTemples(world) {
  const map = world?.map, list = GREEK_TEMPLES[world?.options?.scenario];
  if (!list || !map) return new Set();
  const pad = (map.width - 64) / 2, surveyed = map.width === 96 ? SURVEYED_GREEK_TEMPLES[world.options.scenario] ?? [] : [];
  // A surveyed sheet (1.64) sets the same temples on its own ground.
  return new Set([...list.map(([x, y]) => (y + pad) * map.width + x + pad), ...surveyed.map(([x, y]) => y * map.width + x)].filter(id => map.tiles[id]?.building?.type === 'temple'));
}
// Shared by the town, the country view, the stage and the walking camera.
export const masonryOf = world => defencesOf(world).style.masonry;
/** The tower that carries a relief: Minerva's at Tarraco, the first of the circuit. */
export const reliefTower = world => masonryOf(world) === 'cyclopean';
/**
 * How high the snow lies on a day of the year at a latitude, in metres. It comes down through the winter to its lowest in February, some 1150 m in the
 * Apennines and 750 m on the northern edge of the Alps, where the middle of the winters from 1961 to 2010 was 793 m (Hantel, Maurer and Mayer,
 * “The snowline climate of the Alps”), and is off the Apennines by June.
 */
export const snowLine = (latitude, day) => 2900 - 1750 * Math.max(0, Math.cos((day - 345) / 180 * Math.PI)) - 95 * (latitude - 42);
// Snow on the mountain towns in winter (Alba Fucens lies at a thousand metres in the Apennines, Equestris at four hundred below the Jura, Muranum at seven hundred under the Pollino): 0 to 1, deepest in January.
const SNOW = Object.freeze({ 'alba-fucens-303': 1, 'equestris-45': .35, 'muranum-132': .6 });
export function snowDepth(world) {
  const k = SNOW[world?.options?.scenario]; if (!k) return 0;
  const doy = ((world.day ?? 0) % 360 + 360) % 360, month = Math.floor(doy / 30);
  return k * ({ 8: .25, 9: .7, 10: 1, 11: .6, 0: .15 }[month] ?? 0);
}
