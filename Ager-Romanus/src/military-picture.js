// What an onlooker would see of the town's soldiers and its enemies: sentries at their posts, the levy
// drilling in the forum, a war band camped at the edge of the territory, marching on the town and met
// outside it, and what is left on the ground afterwards. Presentation only: every figure is derived from
// the authoritative record (garrison, tumultus, the threat and the event log) and changes no state.
import {cityEncounter,encounterFrame} from './encounter.js';
import { visualFor } from './scene-model.js';
import { PLACE_COORDINATES } from './settlement-catalog.js';
import { HOME, THREAT_NAMES, defenceOf, responseStrength, targetOf } from './settlement-world.js';
import { townOf } from './towns.js';
import { fightOf } from './battle.js';

const OUTCOMES = Object.freeze({ 'Raiders driven off': 'repelled', 'The band is caught in the fields': 'repelled', 'An estate is plundered': 'plundered', 'War bands burn the farms': 'plundered', 'Brigands raid the farms': 'plundered', 'Foragers strip the countryside': 'plundered', 'Pirates strike': 'plundered' });
const AFTERMATH_DAYS = 5, CAMP_DAYS = 20, FIGHT_DAYS = 4, MAX_GUARDS = 16, GAP = 7;
// How a band is dressed and armed, from the people it belongs to. Italic hill peoples carry the oblong shield and a
// crested bronze helmet; Celts fight bare-chested behind tall oval shields with long swords; Iberians wear white
// tunics and carry the small round caetra; pirates and brigands have what they could find.
const CULTURES = Object.freeze({ gaul: ['Boii', 'Insubres', 'Carni', 'Volcae Arecomici', 'Volcae Tectosages'], iberian: ['Cessetani', 'Ilergetes', 'Lusitani', 'Turdetani'] });
export const cultureOf = (world, threat) => {
  if (threat.kind === 'pirates' || threat.kind === 'brigands') return threat.kind === 'pirates' ? 'pirate' : 'brigand';
  const name = townOf(world.options?.scenario)?.peoples?.find(p => p.from === threat.from)?.name;
  return Object.keys(CULTURES).find(k => CULTURES[k].includes(name)) ?? 'italic';
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const centre = t => ({ x: t.x + .5, z: t.y + .5 });

/** The compass bearing (map x east, z south) from which a threat comes. */
function bearing(world, from) {
  const home = PLACE_COORDINATES[HOME[world.options?.scenario]], there = PLACE_COORDINATES[world.neighbors?.[from]?.name];
  const angle = home && there && (home[0] !== there[0] || home[1] !== there[1]) ? Math.atan2(home[1] - there[1], (there[0] - home[0]) * Math.cos(home[1] * Math.PI / 180)) : from * 2.4;
  return { x: Math.cos(angle), z: Math.sin(angle) };
}

/** Where a band bound for an estate enters the map, goes, and is met: at that estate's fields, met on their town side. */
function toEstate(world, from, forum, site) {
  const map = world.map, fields = map.tiles.filter(t => t.estateId === site);
  if (!fields.length) return null;
  const c = fields.reduce((a, t) => ({ x: a.x + (t.x + .5) / fields.length, z: a.z + (t.y + .5) / fields.length }), { x: 0, z: 0 });
  const dir = bearing(world, from === 'sea' ? 0 : from), reach = Math.min(...[[dir.x, c.x, map.width], [dir.z, c.z, map.height]].map(([d, p, size]) => d > 0 ? (size - 1.5 - p) / d : d < 0 ? (1.5 - p) / d : Infinity));
  const toward = { x: forum.x - c.x, z: forum.z - c.z }, len = Math.hypot(toward.x, toward.z) || 1;
  return { sea: false, dir, from: { x: c.x + dir.x * reach, z: c.z + dir.z * reach }, to: c, meet: { x: c.x + toward.x / len * .7, z: c.z + toward.z / len * .7 }, field: true };
}
/** Where a band enters the map and where the town meets it. */
function approach(world, definitions, from, forum) {
  const map = world.map, tile = (x, z) => map.tiles[clamp(Math.floor(z), 0, map.height - 1) * map.width + clamp(Math.floor(x), 0, map.width - 1)], wet = p => tile(p.x, p.z).terrain === 'water';
  if (from === 'sea') {
    let start = null, gap = Infinity;
    for (const t of map.tiles) if (t.terrain === 'water' && (t.x === 0 || t.y === 0 || t.x === map.width - 1 || t.y === map.height - 1)) { const d = Math.hypot(t.x + .5 - forum.x, t.y + .5 - forum.z); if (d < gap) { gap = d; start = centre(t); } }
    if (start) {
      const dir = { x: (start.x - forum.x) / gap, z: (start.z - forum.z) / gap }; let to = start;
      for (let d = gap - 1; d > 2; d--) { const p = { x: forum.x + dir.x * d, z: forum.z + dir.z * d }; if (!wet(p)) break; to = p; }
      return { sea: true, dir, from: start, to: { x: to.x + dir.x * 1.5, z: to.z + dir.z * 1.5 }, meet: { x: to.x - dir.x * 1.5, z: to.z - dir.z * 1.5 } };
    }
  }
  const dir = bearing(world, from === 'sea' ? 0 : from), reach = Math.min(dir.x > 0 ? (map.width - 1.5 - forum.x) / dir.x : dir.x < 0 ? (1.5 - forum.x) / dir.x : Infinity, dir.z > 0 ? (map.height - 1.5 - forum.z) / dir.z : dir.z < 0 ? (1.5 - forum.z) / dir.z : Infinity);
  const at = d => ({ x: forum.x + dir.x * d, z: forum.z + dir.z * d });
  // The town meets them three parcels beyond its last house or wall on that side: outlying hamlets across open country do not count.
  const built = p => { for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const t = tile(p.x + dx, p.z + dz); if (t.road || (t.building && !['farm', 'pasture'].includes(visualFor(t.building.type, definitions)))) return true; } return false; };
  let edge = 0; for (let d = 1; d < reach - 5 && d - edge <= GAP; d++) if (built(at(d))) edge = d;
  let stand = Math.min(edge + 3, reach - 2); while (stand < reach - 2 && wet(at(stand))) stand++;
  return { sea: false, dir, from: at(reach), to: at(stand + .3), meet: at(stand - .3) };
}

/**
 * The military scene for a world. `last` is the previous picture, which remembers where a band stood once the
 * threat itself is gone from the record.
 */
export function militaryPicture(world, definitions, last = null) {
  const realm = world?.settlement?.realm, threats = world?.settlement?.world?.threats, map = world?.map;
  if (!map || !threats) return { key: '', guards: [], drill: null, band: null, aftermath: null, column: false };
  const day = world.day ?? 0, visual = t => t.building?.progress === 100 && t.building.condition > 0 ? visualFor(t.building.type, definitions) : null;
  const forumTile = map.tiles.find(t => visual(t) === 'forum'), forum = forumTile ? centre(forumTile) : { x: map.width / 2, z: map.height / 2 };
  const garrison = realm?.garrison ?? 0, levy = (realm?.tumultusUntil ?? 0) > day, posts = map.tiles.filter(t => ['barracks', 'tower', 'wall'].includes(visual(t)));
  // Sentries pace in front of barracks, towers and gates: one for each post that stands, more as the garrison grows.
  const guards = [], wanted = Math.min(MAX_GUARDS, posts.length ? Math.max(posts.length, Math.ceil(garrison / 8)) : garrison ? Math.ceil(garrison / 16) : 0);
  for (let i = 0; i < wanted; i++) {
    const t = posts.length ? posts[i % posts.length] : forumTile ?? map.tiles[Math.floor(forum.z) * map.width + Math.floor(forum.x)], lap = Math.floor(i / Math.max(1, posts.length)), side = lap % 2 ? -1 : 1;
    guards.push({ tile: t.id, x: t.x + .5 - .38 * side, z: t.y + 1.06 + lap * .12, ax: t.x + .5 + .38 * side, az: t.y + 1.06 + lap * .12 });
  }
  const threat = threats[0], recent = (world.events ?? []).find(e => day - e.day < AFTERMATH_DAYS && (Object.hasOwn(OUTCOMES, e.title) || /^(Raid on the|The raid on the)/.test(e.title)));
  let band = null, aftermath = null;
  if (world.battles) {
    // Where every man is worked out for the fight itself (scene-battle.js draws them): the band stands where it will set out from.
    const l = world.battles.last, visible = threat && threat.arrives - day <= 4;
    if (visible && threat.prepared !== 'tribute') { const [x, y] = fightOf(world, threat).foe.from, at = { x: x / 100, z: y / 100 }; band = { id: threat.id, kind: threat.kind, culture: cultureOf(world, threat), name: THREAT_NAMES[threat.kind], target: threat.target, place: targetOf(world, threat), sally: threat.sally, sea: threat.from === 'sea', dir: { x: 0, z: 1 }, from: at, to: at, meet: at, phase: 'camp', progress: 1, days: threat.arrives - day, strength: threat.strength, prepared: threat.prepared, count: threat.strength, defenders: 0, fallen: { foe: 0, town: 0 }, sortie: null, muster: true }; }
    if (l && day - l.day < AFTERMATH_DAYS - 2 && l.burnt.length) aftermath = { event: l.day, title: '', outcome: 'burnt', sea: true, dir: { x: 0, z: 1 }, from: forum, to: forum, meet: forum, days: 1, culture: 'brigand', burning: l.burnt.filter(t => !world.fires?.some(f => f.tile === t)) };
  } else if (threat) {
    const left = Math.max(0, threat.arrives - day), phase = left > CAMP_DAYS ? 'camp' : left > FIGHT_DAYS ? 'march' : threat.prepared === 'tribute' ? 'parley' : 'fight';
    const field = threat.target === 'estate' || threat.target === 'village', way = (threat.target === 'estate' && toEstate(world, threat.from, forum, threat.site)) || approach(world, definitions, threat.from, forum);
    const progress = phase === 'camp' ? 0 : phase === 'march' ? (CAMP_DAYS - left) / (CAMP_DAYS - FIGHT_DAYS) : 1, defence = responseStrength(world,threat);
    // Who stands against them: the men sent out wherever the band strikes; at the town also the garrison, the levy and the muster.
    const stand = threat.prepared !== 'shelter' && threat.prepared !== 'tribute' && (threat.sally || threat.prepared === 'allies' || threat.prepared === 'muster' || (!field && (garrison || levy || posts.length)));
    const defenders = stand && phase !== 'camp' ? clamp(Math.ceil(defence / 8), 4, 20) : 0, count = clamp(6 + Math.floor(threat.strength / 5), 8, 24);
    // In the last days the line closes; men fall on both sides as the fight goes on.
    const fought = phase === 'fight' && defenders ? (FIGHT_DAYS - left) / FIGHT_DAYS : 0, winning = defence >= threat.strength;
    band = { formation:world.civic?.watch.formation, id: threat.id, kind: threat.kind, culture: cultureOf(world, threat), name: THREAT_NAMES[threat.kind], target: threat.target, place: targetOf(world, threat), sally: threat.sally, ...way, phase, progress, days: left, strength: threat.strength, defence, prepared: threat.prepared, count, defenders,
      // The men sent out march from the forum to where they will stand while the band comes on, and wait there.
      sortie: defenders && phase !== 'camp' ? { from: forum, progress: phase === 'march' ? Math.min(1, progress * 1.6) : 1 } : null,
      fallen: { foe: Math.floor(count * (winning ? .35 : .15) * fought), town: Math.floor(defenders * (winning ? .12 : .3) * fought) } };
  } else if (recent && Object.hasOwn(OUTCOMES, recent.title)) {
    const way = last?.band ?? last?.aftermath ?? approach(world, definitions, recent.title === 'Pirates strike' ? 'sea' : 0, forum), outcome = OUTCOMES[recent.title];
    // What burns lies out where they came in, not inside the town: holdings no nearer the forum than five parcels inside the meeting place.
    const out = Math.hypot(way.to.x - forum.x, way.to.z - forum.z) - 5, far = t => Math.hypot(t.x + .5 - forum.x, t.y + .5 - forum.z) >= out;
    const near = (kinds, n) => { const all = map.tiles.filter(t => kinds.includes(visual(t))), pool = way.sea || !all.some(far) ? all : all.filter(far); return pool.map(t => [Math.hypot(t.x + .5 - way.to.x, t.y + .5 - way.to.z), t.id]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, n).map(x => x[1]); };
    aftermath = { event: recent.id, title: recent.title, outcome, culture: last?.band?.culture ?? last?.aftermath?.culture ?? 'italic', sea: way.sea, dir: way.dir, from: way.from, to: way.to, meet: way.meet, days: AFTERMATH_DAYS - (day - recent.day),
      burning: outcome === 'plundered' ? near(way.sea ? ['landing', 'harbor', 'fishery'] : ['farm', 'pasture'], 3) : [] };
  }
  const column = !!recent && !Object.hasOwn(OUTCOMES, recent.title), drill = levy ? forum : null;
  return { key: `${guards.length}/${+levy}/${band ? `${band.id}:${band.phase}:${band.count}:${band.defenders}:${band.fallen.foe}:${band.fallen.town}:${band.sortie ? Math.round(band.sortie.progress * 10) : ''}` : ''}/${aftermath ? `${aftermath.event}:${aftermath.burning}` : ''}/${+column}`, guards, drill, band, aftermath, column, garrison, levy };
}
/**
 * What the alarm at the top of the screen says, or null when nothing threatens and nothing burns. Between the day a band is
 * known to be near and the day it can be seen from the wall there is nobody to draw: it is said all the same.
 */
export function alarmText(world, field) {
  const threat = world.settlement?.world?.threats[0], band = field?.band, left = threat ? Math.max(0, threat.arrives - world.day) : 0;
  if (threat && !cityEncounter(threat, world.day)) return `Country · ${threat.kind} · ${left} d ↗`;
  if (band) {
    if (band.phase === 'fight') return band.defenders ? `Fighting at ${band.place}` : band.prepared === 'shelter' ? 'The enemy is at the empty farms' : `The enemy is at ${band.place}`;
    return band.phase === 'parley' ? 'The raiders wait for their price' : `${band.sea ? 'Pirates offshore' : band.phase === 'camp' ? 'War band camped' : 'War band on the march'} · ${band.days} d${band.sally ? ` · ${band.sally} men out` : ''}`;
  }
  if (threat) return threat.prepared === 'tribute' ? 'The raiders wait for their price' : `${threat.from === 'sea' ? 'Pirates offshore' : 'War band on the march'} · ${left} d${threat.sally ? ` · ${threat.sally} men out` : ''}`;
  return field?.aftermath ? field.aftermath.outcome === 'repelled' ? 'The enemy is driven off' : 'Farms are burning' : null;
}
// Preserve the full strategic picture for observers; only the last leg is drawable here.
export function cityPicture(w,definitions,last=null){
 const m=militaryPicture(w,definitions,last),b=m.band;
 if(w.battles)return m;
 if(b&&!cityEncounter(w.settlement.world.threats[0],w.day))m.band=null;
 else if(b){
  b.progress=Math.min(1,(8-b.days)/4);
  if(b.sortie)b.sortie.progress=Math.min(1,b.progress*1.6);
  if(b.phase==='fight'&&b.prepared!=='shelter'&&(b.defence>0||b.formation==='withdraw')){
   if(b.formation==='withdraw')b.withdrawing=defenceOf(w,w.settlement.world.threats[0])+b.sally;
   const units=encounterFrame(b.strength,b.withdrawing??b.defence,0).units;
   b.count=units.filter(u=>u.side==='foe').length;b.defenders=units.length-b.count;
   b.fallen={foe:0,town:0}; // spent strength means withdrawal, not population loss
  }
 }
 if(['An estate is plundered','The band is caught in the fields'].includes(m.aftermath?.title))m.aftermath=null;
 m.key+=`/gate:${m.band?.phase??'-'}:${m.band?.sortie?.progress??''}`;
 return m;
}
