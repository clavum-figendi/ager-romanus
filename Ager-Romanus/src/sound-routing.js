// Where the situational recordings are heard, how loud and how often: every level and time to be tuned is in this file.
// Gains are linear, before the bus and the master volume; times are real seconds. Pure: what plays them is in audio.js,
// town-bed.js and situation-score.js, and nothing here reads or moves the simulation's random numbers.
import { SITUATION_RECORDINGS } from './situation-recordings.js';
import { AUDIO_PACK } from './audio-pack-data.js';
import { STAGE_MUSIC } from './stage-music.js';
import { figureCall, tileCall } from './street-calls.js';

/** The recordings as clips, each fetched when it is first asked for. A feast of the vintage has a piece of the score. */
export const SITUATION_CLIPS = Object.freeze({ ...Object.fromEntries([SITUATION_RECORDINGS, STAGE_MUSIC].flatMap(from => Object.keys(from).map(key => [key, () => from[key]]))), 'ar-score-vintage': () => AUDIO_PACK['harvest-moon'].url });
/** How many decoded recordings of a kind are kept: a town bed or a piece of music is some 18 MB once decoded. */
export const KEPT = Object.freeze({ 'ar-town-': 1, 'ar-score-': 1, 'ar-detail-': 4 });

/** One steady bed for the town governed. The factors multiply, so a stormy night is quieter than either. */
export const TOWN = Object.freeze({ gain: .4, crossfade: 3, ease: .8, night: .5, scene: .5, rain: .6, storm: .15, roofed: .4 });

// The foreground is a single stereo loop. The town stays audible behind it.
// Keep the current source when two districts have nearly equal strength.
const DISTRICT_BEDS = new Map([
  ['port', 'local-quay'], ['ship', 'local-quay'], ['waves', 'local-quay'],
  ['market', 'local-forum'], ['trade', 'local-forum'],
  ['birds', 'local-grove'], ['leaves', 'local-grove'], ['songbirds', 'local-grove']
]);
const OPEN_GROUND = .35;
export function localBed({ view, inTown, fighting, roofed, weather, hour, district }, camera, inside, previous) {
  if (fighting || (view !== 'city' && view !== 'hinterland')) return null;
  const wet = weather === 'rain' || weather === 'storm';
  if (inside) {
    if (roofed && wet) return { key: 'local-rainroof', level: weather === 'storm' ? .92 : .66, pan: 0 };
    const fire = inside.plan?.props?.find(p => p.type === 'hearth' && p.lit);
    if (!fire) return null;
    const dx = fire.x - inside.x, dz = fire.z - inside.z, d = Math.hypot(dx, dz);
    if (d >= 8) return null;
    const lateral = -dx * Math.cos(inside.heading) + dz * Math.sin(inside.heading);
    return { key: 'local-hearth', level: 1.1 * (1 - d / 8) ** 2, pan: .64 * lateral / Math.max(d, 1) };
  }
  if (roofed || wet || (view === 'city' && (!inTown || !camera))) return null;
  const night = hour?.night > .6;
  let best = null, strength = 0;
  for (const { clip, near, pan } of district) {
    const key = DISTRICT_BEDS.get(clip);
    if (!key || (night && key !== 'local-quay')) continue;
    const terrain = view === 'city' && (clip === 'waves' || key === 'local-grove');
    const proximity = Math.min(1, terrain ? near / OPEN_GROUND : near);
    const score = proximity + (previous === key ? .12 : 0);
    if (score <= Math.max(.4, strength)) continue;
    strength = score;
    best = { key, level: (camera?.afoot ? 1 : .75) * proximity ** 2, pan: .53 * Math.max(-1, Math.min(1, pan)) };
  }
  if (best) return best;
  if (night && hour.warm) return { key: 'local-night', level: .32, pan: 0 };
  if (hour?.dawn) return { key: 'local-grove', level: .55, pan: 0 };
  return null;
}

/**
 * Situations with music of their own, the most pressing first. `dwell`: how long one must last before its piece begins; `fresh`: how late
 * it may still begin; `rest`: how long before the piece may be heard again.
 */
export const SCORE = Object.freeze({
  gain: .55, fadeIn: .6, fadeOut: 1.5, handover: 1.2, breath: 8, apart: 60, least: 12,
  order: Object.freeze(['raid', 'fire', 'race', 'comedy', 'tragedy', 'mourning', 'vintage', 'festival', 'senate', 'haggle', 'canvass', 'election', 'voyage', 'plague', 'harvest', 'night']),
  scenes: Object.freeze({
    raid: { dwell: 0, fresh: 20, rest: 20 }, fire: { dwell: .8, fresh: Infinity, rest: 90 }, race: { dwell: 0, fresh: 15, rest: 20 }, festival: { dwell: .3, fresh: 15, rest: 60 },
    comedy: { dwell: 0, fresh: 20, rest: 0 }, tragedy: { dwell: 0, fresh: 20, rest: 0 }, mourning: { dwell: 1.5, fresh: 40, rest: 240 }, vintage: { dwell: 1.5, fresh: 40, rest: 240 },
    senate: { dwell: 0, fresh: 15, rest: 60 }, haggle: { dwell: 1.2, fresh: 20, rest: 90 }, canvass: { dwell: 1.5, fresh: 20, rest: 180 }, election: { dwell: .6, fresh: 15, rest: 60 },
    voyage: { dwell: 2, fresh: 40, rest: 240 }, plague: { dwell: 2, fresh: 60, rest: 600 }, harvest: { dwell: 1.5, fresh: 30, rest: 300 }, night: { dwell: 8, fresh: 45, rest: 900 }
  })
});

/** Work heard close by. `trim` brings the recordings half the way to one loudness (measured in LUFS, not by ear). */
export const DETAIL = Object.freeze({
  gain: .28, enterSpan: 23, leaveSpan: 29, enterNear: .55, leaveNear: .34, dwell: .85, interval: Object.freeze([9, 21]), cooldown: 24, pan: .55, fadeOut: .35,
  rain: .48, night: Object.freeze(['fountain', 'street-watch', 'sanctuary']),
  trim: Object.freeze({ hearth: 1.37, trade: 1.45, port: 1.26, 'street-watch': 1.3, loom: 1.13, 'press-beam': .78, sanctuary: .9, courtyard: .9 })
});

/** What a building sounds like under the hand, by the clip its trade gives the street. */
export const SELECT = Object.freeze({
  gain: .22, debounce: .45, quiet: 1.5, alarm: 3, other: 'seal',
  by: Object.freeze({
    'care-house': 'cloth', 'clay-cutting': 'tile', 'soaking-vats': 'water', 'salting-fish': 'jar', leaves: 'stone', 'assembly-recorded': 'wax', flock: 'cloth', hearth: 'bolt', forge: 'bronze',
    pottery: 'tile', sanctuary: 'bronze', fountain: 'water', market: 'coin', loom: 'cloth', millstone: 'stone', 'street-watch': 'bronze', port: 'wood', farmyard: 'cloth', carpenter: 'wood',
    'press-beam': 'jar', courtyard: 'scroll', colonnade: 'scroll', trade: 'seal', ship: 'wood'
  })
});

/** Beds of the street that a town's own bed already holds: they are not laid over it. */
export const IN_TOWN_BED = Object.freeze(new Set(['waves', 'river', 'birds', 'leaves', 'port', 'trade', 'farmyard']));

const has = key => Object.hasOwn(SITUATION_CLIPS, key);
export const townKey = place => !place ? null : has('ar-town-' + place) ? 'ar-town-' + place : 'ar-town-italia';
export const detailKey = clip => has('ar-detail-' + clip) ? 'ar-detail-' + clip : null;
export const selectKey = clip => 'ar-select-' + (Object.hasOwn(SELECT.by, clip) ? SELECT.by[clip] : SELECT.other);

/**
 * What stands within earshot of the camera, in one pass over the map: `district`, the nearest of each clip as the street wants it, and
 * `works`, every finished building with a close-up recording that is on screen and near enough to be kept in view.
 * `clipOf` names the clip of a tile, `seen` says whether a tile is on screen.
 */
export function earshot(map, context, clipOf, seen = () => true) {
  if (!context || !map || context.span > 44) return { district: [], works: [] };
  const { span, center, right } = context, reach = Math.max(4, span * .55), zoom = Math.min(1, (44 - span) / 26), heard = new Map(), works = [];
  for (const t of map.tiles) {
    const b = t.building, dx = t.x + .5 - center.x, dz = t.y + .5 - center.z, d = Math.hypot(dx, dz); if (d > reach) continue;
    const site = b && b.progress < 100, close = (1 - d / reach) * zoom, pan = (dx * right.x + dz * right.z) / reach, offer = (clip, near) => { const old = heard.get(clip); if (!old || near > old.near) heard.set(clip, { clip, near, pan }); };
    const call = tileCall(t), clip = site ? null : clipOf(t); if (call) offer(call, close * (site ? .8 : .62)); if (!clip) continue;
    offer(clip, close * (clip === 'hearth' ? .5 : b ? 1 : OPEN_GROUND));
    if (b && span < DETAIL.leaveSpan && close >= DETAIL.leaveNear && detailKey(clip) && seen(t.id)) works.push({ tile: t.id, clip, close, near: heard.get(clip).near, pan });
  }
  return { district: [...heard.values()].sort((a, b) => b.near - a.near).slice(0, 8), works };
}

/** Which building the camera has come to rest on. A building heard once must be left before it is heard again. */
export class CloseLook {
  constructor() { this.clear(); }
  clear() { this.at = null; this.since = 0; this.heard = new Set(); this.pose = null; }
  /** Takes the view as it is now; returns whether the building looked at is another one, or none. */
  look(now, context, works) {
    const pose = context ? [context.center.x, context.center.z, context.span, context.right.x, context.right.z] : null;
    const still = !!pose && !!this.pose && pose.every((v, i) => Math.abs(v - this.pose[i]) < .02), close = context?.span <= DETAIL.enterSpan, before = this.at?.tile;
    this.pose = pose;
    const here = new Map(works.map(w => [w.tile, w]));
    for (const tile of this.heard) if (!here.has(tile)) this.heard.delete(tile);
    this.at = here.get(before) ?? null;
    const best = close ? works.reduce((a, b) => b.close >= DETAIL.enterNear && (!a || b.near > a.near) ? b : a, null) : null;
    if (best && best.tile !== before) this.at = best;
    if (!still || this.at?.tile !== before) this.since = now;
    return this.at?.tile !== before;
  }
  /** The building to be heard now, or null. */
  settled(now) { return this.at && this.at.close >= DETAIL.enterNear && !this.heard.has(this.at.tile) && now - this.since >= DETAIL.dwell ? this.at : null; }
}

// On foot, centre the stereo field on the listener, even when a source
// passes behind them. Keep source identity to follow a moving cart.
const streetClips = {forum:'street-doves',temple:'street-doves',well:'street-doves',fountain:'street-doves',
  market:'street-clay',pottery:'street-clay',tavern:'street-clay',winepress:'street-clay'};
export function streetSources(map, camera, actors = []) {
  if (!camera?.afoot || !map) return [];
  const {center,right} = camera, nearby = [];
  function source(id,clip,x,z,reach) {
    const dx=x-center.x, dz=z-center.z, distance=Math.hypot(dx,dz);
    if (distance>=reach) return;
    const pan=.83*(dx*right.x+dz*right.z)/Math.max(.5,distance);
    nearby.push({id,clip,pan,near:1-distance/reach});
  }
  for (const actor of actors) {
    if (actor.visible===false||actor.asleep||!actor.matrix) continue;
    const m=actor.matrix.elements, call=figureCall(actor);
    if (call) source(actor,call,m[12],m[14],4.5);
    if (actor.stock==='cart'&&actor.moving) source(actor,'street-cart',m[12],m[14],3.5);
  }
  const i=Math.floor(center.x),j=Math.floor(center.z);
  for(let z=Math.max(0,j-3);z<=Math.min(map.height-1,j+3);z++){
    for(let x=Math.max(0,i-3);x<=Math.min(map.width-1,i+3);x++){
      const tile=map.tiles[z*map.width+x], b=tile?.building, clip=streetClips[b?.type];
      if (clip && b.progress>=100 && b.condition!==0) source(tile.id,clip,x+.5,z+.5,clip==='street-clay'?2.4:3.3);
      const call=tile&&tileCall(tile);
      if (call) source('call'+tile.id,call,x+.5,z+.5,b.progress<100?4.2:2.2);
    }
  }
  return nearby.sort((a,b)=>b.near-a.near);
}
