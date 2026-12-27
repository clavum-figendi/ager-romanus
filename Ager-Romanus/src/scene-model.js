import {streetMarks} from './street-business.js';
import {localDay} from './local-weather.js';
import {SURVEYED_GREEK_TEMPLES} from './surveyed-temples.js';
import {streetPlan} from './town-streets.js';
import {lookFor,localCulture} from './place-look.js';
// Pure presentation helpers. Never read or advance the simulation RNG.
import { TOWNS } from './towns.js';
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const renderBudget=(quality,software)=>quality==='ultra'?'high':quality==='low'||software?'economy':'high';
export function noise(a,b=0){let n=Math.imul(a|0,374761393)^Math.imul(b|0,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;}
/** Legacy sky for earlier campaigns. The rules know one outlook for the whole year (world.weather: fair, dry,
 * rain or storm); the wet days within that year are drawn here from the seed, in spells of three days, and summers are
 * nearly dry. A wet year has more such days and a stormy year more storms among them; the clear days of a dry year's summer are 'dry'. */
const WET_DAYS={fair:[.14,.03,.2,.24],dry:[.05,0,.08,.12],rain:[.3,.08,.38,.42],storm:[.3,.1,.4,.42]};
export function skyOf(world){
 if(world?.options?.settlementRevision==='settlement-v6')return localDay(world).sky;
 const outlook=Object.hasOwn(WET_DAYS,world?.weather)?world.weather:'fair',day=Number(world?.day)||0,season=Math.floor(((day%360)+360)%360/90),chance=WET_DAYS[outlook][season],r=noise(Math.floor(day/3),(world?.seed|0)+977);
 if(r>=chance)return outlook==='dry'&&season===1?'dry':'fair';
 return r<chance*(outlook==='storm'?.4:.08)?'storm':'rain';
}
export const visualFor=(type,definitions)=>definitions?.[type]?.visual||type;
// Foundations, walls, roof, finished building. The HUD still shows exact labour.
export const scaffoldStage = (p=100) => p<33?12:p<66?48:p<100?82:100;
export function sceneSignature(world,definitions){
 if(!world?.map)return '';
 const m=world.map;let h=2166136261;
 const feed=s=>{for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}};
 if(world.civic)feed(JSON.stringify(streetMarks(world))+Math.min(8,Math.floor(world.day/360)));
 feed(`${m.width}/${m.height}/${world.geography?.atlasId||''}/${world.geography?.placeId||''}/${Math.floor((world.day||0)/90)}/${snowDepth(world)}/${Math.floor(townYears(world)/10)}/${+pavedStreets(world)}/${world.options?.climate||''}/${(world.logistics?.crops??[]).map(c=>c.crop[0]).join('')}/${(world.settlement?.groves??[]).map(g=>g.estate+g.crop[0]).join('')}`);
 // Mix the common unbuilt parcel directly, avoiding a formatted string for every tile each tick.
 const mix=n=>{h=Math.imul(h^n,16777619);};
 for(const t of m.tiles){
  mix(t.id);feed(t.terrain);mix(0);
  if(t.ground)feed(t.ground);
  mix(t.road?1:0);
  const b=t.building,v=b&&visualFor(b.type,definitions);
  if(v)feed(`${v}/${b.type}:${scaffoldStage(b.progress)}:${b.level??1}${b.condition===0?':ruin':b.condition<70?':repair':''}:${b.progress===100?wearStage(world,t,v):1}`);
  mix(59);
 }
 return h>>>0;
}
// Hills are relief, not a tile tint: the hill share at each vertex is blurred
// over its 3×3 vertex neighbourhood so an arx rises in a smooth shoulder.
/** Smooth value noise in [0,1] for broad relief. */
const smoothNoise=(x,z,seed=0)=>{const ix=Math.floor(x),iz=Math.floor(z),u=x-ix,v=z-iz,a=u*u*(3-2*u),b=v*v*(3-2*v),n=(i,k)=>noise(i+seed*131,k);return (n(ix,iz)*(1-a)+n(ix+1,iz)*a)*(1-b)+(n(ix,iz+1)*(1-a)+n(ix+1,iz+1)*a)*b;};
const smooth01=v=>{const t=clamp(v,0,1);return t*t*(3-2*t);};
/** Steps (4-neighbour, capped) from every parcel to the nearest one passing `test`. */
function parcelDistance(map,test,cap){
 const {width,height,tiles}=map,d=new Uint8Array(width*height).fill(cap),queue=[];
 for(let i=0;i<tiles.length;i++)if(tiles[i]&&test(tiles[i])){d[i]=0;queue.push(i);}
 for(let q=0;q<queue.length;q++){const i=queue[q],x=i%width;if(d[i]>=cap)continue;for(const n of [x?i-1:-1,x<width-1?i+1:-1,i-width,i+width])if(n>=0&&n<d.length&&d[n]>d[i]+1){d[n]=d[i]+1;queue.push(n);}}
 return d;
}
/** Parcels of level ground shut in by a ring of hill: the top of a hilltop town, which stands as high as its slopes. */
function plateau(map){
 const {width,height,tiles}=map,open=new Uint8Array(width*height),queue=[];
 const enter=i=>{if(!open[i]&&tiles[i]?.terrain!=='hill'){open[i]=1;queue.push(i);}};
 for(let x=0;x<width;x++){enter(x);enter((height-1)*width+x);}for(let y=0;y<height;y++){enter(y*width);enter(y*width+width-1);}
 for(let q=0;q<queue.length;q++){const i=queue[q],x=i%width;if(x)enter(i-1);if(x<width-1)enter(i+1);if(i>=width)enter(i-width);if(i+width<open.length)enter(i+width);}
 return open;
}
/**
 * Height at every parcel corner. Hill parcels and the plateaux they ring stand up by the place's lift; water lies flat.
 * A place's look (place-look.js) adds the lie of its country where the land is wild: wooded ridges, a rise away from
 * the water, rolling ground, and high ground climbing toward the edges where its mountains stand. Worked land, streets
 * and buildings keep level ground, so nothing built ever stands on a slope it was not drawn for.
 */
export function terrainHeights(map,geography={}){
 const W=map.width+1,H=map.height+1,share=new Float32Array(W*H),wood=new Float32Array(W*H),wild=new Float32Array(W*H),dry=new Float32Array(W*H),wet=new Uint8Array(W*H),out=new Float32Array(W*H),relief=lookFor(geography).relief,lift=relief.lift;
 const shaped=relief.wood||relief.inland||relief.roll||relief.ramps.length,open=plateau(map);
 const tame=shaped?parcelDistance(map,t=>t.terrain==='water'||t.terrain==='field'||t.road||!!t.building||t.owner!=='public',8):null,shore=shaped?parcelDistance(map,t=>t.terrain==='water',24):null;
 for(let z=0;z<H;z++)for(let x=0;x<W;x++){
  let hills=0,trees=0,far=0,inland=0,count=0;
  for(let dz=-1;dz<=0;dz++)for(let dx=-1;dx<=0;dx++){
   const xx=x+dx,zz=z+dz;if(xx<0||zz<0||xx>=map.width||zz>=map.height)continue;
   const i=zz*map.width+xx,t=map.tiles[i];if(!t)continue;count++;hills+=t.terrain==='hill'||(!open[i]&&t.terrain!=='water');trees+=t.terrain==='forest';wet[z*W+x]+=t.terrain==='water';
   if(shaped){far+=tame[i];inland+=shore[i];}
  }
  const i=z*W+x,n=Math.max(count,1);share[i]=hills/n;wood[i]=trees/n;wild[i]=smooth01((far/n-1)/6);dry[i]=Math.min(1,inland/n/20);
 }
 // Woodland is spread wide, so a wood stands on one swell of ground, not a bump under each parcel.
 const spread=(field,passes)=>{let a=field;for(let p=0;p<passes;p++){const b=new Float32Array(a.length);for(let z=0;z<H;z++)for(let x=0;x<W;x++){let sum=0,k=0;for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,zz=z+dz;if(xx>=0&&zz>=0&&xx<W&&zz<H){sum+=a[zz*W+xx];k++;}}b[z*W+x]=sum/k;}a=b;}return a;};
 const ridge=relief.wood?spread(wood,3):wood,size=Math.max(map.width,map.height);
 for(let z=0;z<H;z++)for(let x=0;x<W;x++){
  const i=z*W+x;
  // A corner with water on every side lies under it. Where land and water share a corner the bank is cut on the
  // slant: the corner of a parcel that juts into the water sinks, and the corner the water reaches into stands just
  // clear of it, so a river crossing the grid at an angle has a slanting bank, not a staircase.
  if(wet[i]){const around=(x>0&&x<W-1?2:1)*(z>0&&z<H-1?2:1);out[i]=wet[i]>=around?-.035:wet[i]*4>=around*3?-.05:wet[i]*2>=around?-.004:.03;continue;}
  let sum=share[i]*4,weight=4;
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,zz=z+dz;if((dx||dz)&&xx>=0&&zz>=0&&xx<W&&zz<H){sum+=share[zz*W+xx];weight++;}}
  const s=sum/weight;out[i]=.075+s*s*(3-2*s)*lift+noise(x,z)*.025;
  if(!shaped||!wild[i])continue;
  let rise=relief.wood*ridge[i]+relief.inland*dry[i]+relief.roll*(smoothNoise(x*.09,z*.09,3)+.5*smoothNoise(x*.21,z*.21,5)-.5);
  for(const [side,height,reach]of relief.ramps){const from=side==='n'?z:side==='s'?map.height-z:side==='w'?x:map.width-x,along=side==='n'||side==='s'?x:z;
   rise+=height*smooth01(1-from/(reach*size))*(.55+.75*smoothNoise(along*.07,from*.05,side.charCodeAt(0)));}
  out[i]+=Math.max(-.02,rise)*wild[i];
 }
 return out;
}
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
 if(['mine','quarry'].includes(role)&&tile.terrain!=='hill')return 'blocked';
 if(role==='forester'&&tile.terrain!=='forest')return 'blocked';
 if(role==='landing'&&!neighbors(tile,map).some(t=>t.terrain==='water'))return 'blocked';
 return 'eligible';
}
// How old the town and each building look. Presentation only: read from the world, never stored.
// A project carries the day its work started; buildings standing when the campaign opens date
// from the town's foundation, houses rebuilt at different times since.
/** Foundation dates (years BCE). Ostia's castrum: c. 300 (Meiggs, Roman Ostia); Cosa: 273
 * (Velleius 1.14; Livy, Per. 14); Fregellae: 328 (Livy 8.22); Agyrium refounded by Timoleon, 339
 * (Diodorus 16.82). A generated colony is founded when the campaign opens. */
export const FOUNDED = Object.freeze({ ostia: 300, agyrium: 339, ...Object.fromEntries(Object.values(TOWNS).map(t => [t.place, t.founded])) });
/** An Italian allied town is older than Rome's reach: its streets have stood for generations. */
const ALLIED_AGE = 250;
const CIVIC = new Set(['temple', 'forum', 'basilica', 'wall', 'gate', 'granary', 'well', 'market']);
/** Years the town had stood when the campaign opened. */
export function foundedYearsBefore(w) {
  if (w.options?.scenario === 'italian-allied-town') return ALLIED_AGE;
  const founded = FOUNDED[w.geography?.placeId];
  return founded ? Math.max(0, founded - w.startYearBCE) : 0;
}
export const townYears = w => foundedYearsBefore(w) + Math.floor((w.day ?? 0) / 360);
/** Age of the building on tile `t` in years. */
export function buildingAge(w, t, visual = t.building.type) {
  const b = t.building;
  if (Number.isInteger(b.started)) return Math.max(0, Math.floor((w.day - b.started) / 360));
  const before = foundedYearsBefore(w);
  return Math.floor((w.day ?? 0) / 360) + (CIVIC.has(visual) ? Math.floor(before * (.8 + .2 * noise(t.id, 701))) : Math.floor(before * (.25 + .75 * noise(t.id, 702))));
}
/** Weathering stage 0–4 (see WEAR_STAGES): age, then neglect makes a building look older. */
export function wearStage(w, t, visual) {
  const age = buildingAge(w, t, visual), c = t.building.condition ?? 100;
  const stage = age < 4 ? 0 : age < 15 ? 1 : age < 40 ? 2 : age < 80 ? 3 : 4;
  return Math.min(4, stage + (c < 30 ? 2 : c < 55 ? 1 : 0));
}
/** Streets are compacted gravel until the censors of 174 BCE contracted the first silex paving (Livy 41.27). */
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
export const pavedStreets=w=>(w?.startYearBCE??240)-Math.floor((w?.day??0)/360)<=PAVING_YEAR_BCE;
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
// How each town's walls were built. Cosa and Alba Fucens have circuits of polygonal limestone blocks fitted without
// mortar (third century). At Tarraco the lower courses are huge rough blocks and the upper ashlar, of the second century;
// one tower carries the relief of Minerva and the oldest Latin inscription in Spain (the Torre de Minerva). Elsewhere,
// squared ashlar.
const MASONRY = Object.freeze({ 'cosa-218': 'polygonal', 'alba-fucens-303': 'polygonal', 'tarraco-218': 'cyclopean' });
export const masonryOf = world => world?.options?.scenario==='tarraco-218'&&world.startYearBCE-Math.floor((world.day??0)/360)>200?'rampart':MASONRY[world?.options?.scenario] ?? 'ashlar';
/** The tower that carries a relief: Minerva's at Tarraco, the first of the circuit. */
export const reliefTower = world => masonryOf(world) === 'cyclopean';
// Snow on the mountain towns in winter (Alba Fucens lies at a thousand metres in the Apennines): 0 to 1, deepest in January.
const SNOW = Object.freeze({ 'alba-fucens-303': 1 });
export function snowDepth(world) {
  const k = SNOW[world?.options?.scenario]; if (!k) return 0;
  const doy = ((world.day ?? 0) % 360 + 360) % 360, month = Math.floor(doy / 30);
  return k * ({ 8: .25, 9: .7, 10: 1, 11: .6, 0: .15 }[month] ?? 0);
}
