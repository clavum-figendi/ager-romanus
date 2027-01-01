// The town on foot: the same country as the map shows, seen at the height of a person's eyes. This moves the walker, keeps
// him out of walls and says what he is looking at; the picture itself is made by scene-air.js, as the map's is.
// Presentation only: it reads the world and never changes it.
import * as THREE from 'three';
import { ADULT_HEIGHT } from './scene-scale.js';
import { fencesOf } from './town-fabric.js';
import { walkGround, villageGround, arrival, standingAt } from './walk-path.js';
import { defencesOf, gatesBarred } from './fortifications.js';
import { clamp } from './scene-model.js';
import { STILL } from './scene-air.js';
import { createStreetDetail } from './street-detail.js';
import { streetVisibility } from './street-visibility.js';

/** Eye height of a standing adult, and the highest vantage the view can be raised to (about a tower's top). */
export const EYE = ADULT_HEIGHT * .93, VANTAGE = 3.2;
/** Parcels a second at a walk and at a run. A parcel is about ten paces, so the walk is brisk. */
const WALK = .5, RUN = 1.35, TURN = 1.7;
const FLORA = 20, FAR = 2600;

/** Eight winds for a heading: 0 looks south (+Z), as the scene has north at -Z. */
export function facing(heading) {
  const names = ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west'];
  return names[((Math.round(heading / (Math.PI / 4)) % 8) + 8) % 8];
}

/**
 * The street view of a town renderer (scene-renderer.js). `host` lends its scene, lights, lamps and shadow
 * map; everything made here is released by `dispose`.
 */
export function createWalk(host) {
  const lighting = host.lighting;
  // Shadows of people and posts are resolved where the player stands.
  const REACH = host.budget === 'economy' ? 6 : 10;
  const visibility = streetVisibility(), visible = (eye, render) => visibility.draw(eye, [host.landscape?.group, host.activity?.group, detail], render);
  let detail = null;
  const camera = new THREE.PerspectiveCamera(64, 1, .025, FAR); camera.rotation.order = 'YXZ';
  // Looking straight down on the walker: decides which figures are alive (scene-activity.js culls by an orthographic view).
  const survey = new THREE.OrthographicCamera(-44, 44, 44, -44, .1, 400); survey.rotation.set(-Math.PI / 2, 0, 0);

  const state = { x: 0, z: 0, heading: 0, pitch: 0, height: EYE, stride: 0, path: null, moving: false, film: null };
  const keys = new Set(); let ground = null, groundKey = null, active = false;
  const focus = new THREE.Vector3(), forward = new THREE.Vector3();
  let village = null, lane = null, houseCount = null;
  const level = () => village ? village.ground(state.x, state.z) : host.ground(state.x, state.z);
  function footing() {
    if (village) {
      if (groundKey !== village || houseCount !== village.count) { ground = villageGround(village); groundKey = village; houseCount = village.count; }
      return ground;
    }
    const fight=host.battlefield?.live?.fight;
    const bars=fight ? 'live'+fight.ground.gates.map(g=>+g.open).join('')+'/'+fight.breaches.join() :
      gatesBarred(host.world) ? 'shut'+host.world.battles.gates.map(g=>g.gate) : 'open';
    const key = host.signature + '/' + (host.world?.map.tiles.length ?? 0) + '/' + host.rebuilds + '/' + bars;
    if (key !== groundKey || !ground) { groundKey = key; const w = host.world; ground = walkGround(w.map, host.definitions, { world:w,fight,lane,...defencesOf(w),fences:[...fencesOf(host.landscape?.lots??[]), ...host.landscape?.stalls?.values() ?? []] }); }
    return ground;
  }
  function place() {
    const y = level() + state.height + (state.height < EYE * 1.5 ? Math.sin(state.stride * 2) * .0035 : 0);
    camera.position.set(state.x, y, state.z); camera.rotation.set(state.pitch, state.heading + Math.PI, 0); camera.updateMatrixWorld();
    survey.position.set(state.x, 120, state.z); survey.updateMatrixWorld();
    host.dirty = true;
  }
  function resize() {
    const film = state.film; camera.aspect = host.width / host.height; camera.fov = film ? camera.aspect > 1 ? 50 : 74 : camera.aspect < 1 ? 78 : 64;
    if (film?.shift) camera.setViewOffset(host.width, host.height, 0, host.height * film.shift, host.width, host.height); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }

  // Told anew for every few steps, day and order: the walker is asked for it with every picture.
  const stood = { world: null, key: '', text: '' };
  const standing = () => {
    if (village) return village.def.name;
    if (lane && (state.x<0 || state.z<0 || state.x>=host.world.map.width || state.z>=host.world.map.height)) return 'On the country road';
    const w = host.world; if (!w) return '';
    const key = `${w.day}/${w.journal?.length}/${Math.round(state.x * 5)}/${Math.round(state.z * 5)}`;
    if (stood.world !== w || stood.key !== key) Object.assign(stood, { world: w, key, text: standingAt(w, host.definitions, state.x, state.z) });
    return stood.text;
  };
  function advance(dt) {
    const g = footing(), turn = (keys.has('turn-right') ? 1 : 0) - (keys.has('turn-left') ? 1 : 0);
    let moved = false;
    if (turn) { state.heading -= turn * TURN * dt; moved = true; }
    const ahead = (keys.has('forward') ? 1 : 0) - (keys.has('back') ? 1 : 0), aside = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0), pace = (keys.has('run') ? RUN : WALK) * (1 + (state.height - EYE) * 1.2);
    let dx = 0, dz = 0;
    if (ahead || aside) {
      const s = Math.sin(state.heading), c = Math.cos(state.heading), k = pace * dt / Math.hypot(ahead, aside);
      dx = (s * ahead - c * aside) * k; dz = (c * ahead + s * aside) * k;
    } else if (host.unit) {
      // Walking with someone: keep a few paces behind a cart, a herd or a building gang, and watch a boat from the bank.
      const quarry = host.unit, e = quarry.matrix?.elements;
      if (!e || quarry.visible === false) host.selectUnit(null);
      else {
        const tx = e[12], tz = e[14], d = Math.hypot(tx - state.x, tz - state.z), keep = quarry.kind === 'boat' ? 2.4 : .7;
        if (d > keep + .05) { const stride = Math.min(d - keep, RUN * 1.6 * dt); dx = (tx - state.x) / d * stride; dz = (tz - state.z) / d * stride; }
        const want = Math.atan2(tx - state.x, tz - state.z), delta = Math.atan2(Math.sin(want - state.heading), Math.cos(want - state.heading));
        if (Math.abs(delta) > .01) { state.heading += clamp(delta, -TURN * 1.6 * dt, TURN * 1.6 * dt); moved = true; }
        state.path = null;
      }
    } else if (state.path?.length) {
      if (state.guided && state.height > EYE) {
        state.height = Math.max(EYE, state.height - 3 * dt);
        moved = true;
      }
      // The faster view follows every bend, with the same collision checks.
      // A short cap keeps even a slow machine from skipping over a street.
      const [tx, tz] = state.path[0], d = Math.hypot(tx - state.x, tz - state.z);
      const stepLength = state.guided ? Math.min(.38, (state.hurry ? 3.8 : Math.max(.95, keys.has('run') ? RUN : 0)) * dt) : pace * dt;
      if (d <= stepLength) {
        dx = tx - state.x; dz = tz - state.z;
        if (!state.guided || state.path.length > 1 || state.height === EYE) state.path.shift();
        if (!state.path.length) state.path = null;
      }
      else { dx = (tx - state.x) / d * stepLength; dz = (tz - state.z) / d * stepLength; }
      // The head comes round to the way being walked.
      const want = Math.atan2(tx - state.x, tz - state.z), delta = Math.atan2(Math.sin(want - state.heading), Math.cos(want - state.heading));
      if (d > .2) state.heading += clamp(delta, -TURN * 1.3 * dt, TURN * 1.3 * dt);
    }
    if (dx || dz) {
      const [x, z] = g.step(state.x, state.z, dx, dz), gone = Math.hypot(x - state.x, z - state.z);
      if (gone < 1e-5 && Math.hypot(dx, dz) > 1e-5) state.path = null;
      state.x = x; state.z = z; state.stride += gone * 22; moved = true;
    }
    // If the town was rebuilt under the walker (a new house on the spot), step out of it.
    if (g.blocked(state.x, state.z, 0)) { const out = g.nearest(state.x, state.z); if (out) { state.x = out[0]; state.z = out[1]; moved = true; } }
    state.moving = moved; if (moved) place();
    return moved || !!state.path || !!host.unit;
  }
  const api = {
    camera, survey,
    get active() { return active; },
    useLane(points) { lane=points;groundKey=null;return footing(); },
    /** Sets the walker down: at a point of the map if one is given and can be stood on, else in the street by the forum. */
    enter(at = null) {
      if (!host.world?.map) return false;
      if (at?.village && !at.village.active) return false;
      village = at?.village ?? null;
      const g = footing(); let spot = at && Number.isFinite(at.x) ? g.nearest(at.x, at.z) : null, heading = at?.heading;
      if (!spot && village) { village = null; return false; }
      if (!spot) { const a = arrival(host.world.map, host.definitions, g); if (!a) return false; spot = [a.x, a.z]; heading ??= a.heading; }
      // Set down beside a parcel, the walker faces it.
      else if (heading === undefined && Math.hypot(at.x - spot[0], at.z - spot[1]) > .05) heading = Math.atan2(at.x - spot[0], at.z - spot[1]);
      Object.assign(state, { x: spot[0], z: spot[1], heading: heading ?? 0, pitch: at?.pitch ?? 0, height: at?.height ?? EYE, path: null, guided: false, stride: 0, clock: undefined }); keys.clear();
      active = true; if (!village && host.quality !== 'low' && !detail) { detail = createStreetDetail(host); detail.mesh.layers.set(STILL); } resize(); place(); return true;
    },
    leave() {
      if (!active) return; active = false; village = null; if(lane){lane=null;groundKey=null;} keys.clear(); state.path = null; detail?.dispose(); detail = null; host.dirty = true;
    },
    resize,
    /** Lends the walker's eyes to a scene played in the town: `eye` and `aim` in parcels, `shift` the share of the picture left to a panel. Null gives them back. */
    film(to) {
      if (!to) { state.film = null; resize(); place(); return; }
      const film = state.film ??= { shift: 0 }; if (to.shift !== undefined || !film.eye) { film.shift = to.shift ?? film.shift; resize(); }
      if (to.eye) { film.eye = true; camera.position.copy(to.eye); camera.up.set(0, 1, 0); camera.lookAt(to.aim); camera.updateMatrixWorld(); state.x = to.eye.x; state.z = to.eye.z; survey.position.set(state.x, 120, state.z); survey.updateMatrixWorld(); host.dirty = true; }
    },
    /** A drag turns the head. */
    look(dx, dy) { if (state.film) return; state.heading += dx * .0042; state.pitch = clamp(state.pitch + dy * .0034, -.75, 1.25); place(); },
    /** The wheel raises the viewpoint from the street to a tower's height and back. */
    raise(factor) { state.height = clamp(state.height * factor, EYE, VANTAGE); if (state.height < EYE * 1.06) state.height = EYE; place(); },
    key(name, down) { if (down) { keys.add(name); if (/^(forward|back|left|right)$/.test(name)) { state.path = null; if (host.unit) host.selectUnit(null); } } else keys.delete(name); host.dirty = true; },
    /** Walks to the place under a point of the canvas, round whatever stands in the way. */
    walkTo(p) {
      const hit = host.landHit(p, 40); if (!hit) return false;
      return api.routeTo(hit.x, hit.z);
    },
    /** A local guide uses the same ground as a click. A movement key or a fresh click takes over. */
    routeTo(x, z, guided = false) {
      const path = footing().route([state.x, state.z], [x, z]); if (!path || path.length < 2) return false;
      state.path = path.slice(1); state.guided = guided; state.hurry = false; state.clock = performance.now(); host.dirty = true; return true;
    },
    // A route on an approach road has already been checked against this
    // walk ground. Accept a copy so that stopping and resuming never consume
    // the itinerary kept by the visit panel.
    follow(points) {
      if (!active || !points?.length) return false;
      state.path = points.slice(); state.guided = true; state.hurry = false;
      keys.clear(); state.clock = performance.now(); host.dirty = true; return true;
    },
    get guided() { return !!(state.path && state.guided); },
    get ground() { return footing(); },
    hurry(on) { state.hurry = on; },
    get remaining() {
      if (!state.path) return 0;
      let x = state.x, z = state.z, distance = 0;
      for (const [u, v] of state.path) { distance += Math.hypot(u - x, v - z); x = u; z = v; }
      return distance;
    },
    stopGuide() { if (state.guided) state.path = null; },
    /** Moves the walker for a frame of `dt` seconds; true while there is motion to draw. */
    update() {
      if (!active || !host.world?.map || state.film) return false;
      // The walker keeps to the wall clock: a slow frame must not slow the stride.
      const now = performance.now(), dt = Math.min(.25, Math.max(0, (now - (state.clock ?? now)) / 1000)); state.clock = now;
      if (!state.guided || !state.hurry || !state.path || dt <= .1) return advance(dt);
      // A slow frame need not throw away most of a hurried walk. Keep the same limit per
      // collision check, including at corners, and keep the quarter-second cap after a stall.
      let moving = false;
      const steps = Math.ceil(dt / .1);
      for (let n = 0; n < steps && state.path; n++) moving = advance(dt / steps) || moving;
      return moving;
    },
    /** Sets the walker's place and gaze directly (any of x, z, heading, pitch, height), for tours and tests. */
    pose(to = {}) {
      if (!active) return null; const g = footing();
      if (Number.isFinite(to.x) && Number.isFinite(to.z)) { const spot = g.nearest(to.x, to.z); if (spot) { state.x = spot[0]; state.z = spot[1]; state.path = null; } }
      if (Number.isFinite(to.heading)) state.heading = to.heading; if (Number.isFinite(to.pitch)) state.pitch = clamp(to.pitch, -.75, 1.25); if (Number.isFinite(to.height)) state.height = clamp(to.height, EYE, VANTAGE);
      place(); return api.info();
    },
    /** What of the town's people is in sight, out to `reach` parcels. */
    sight(reach) { return { x: state.x, z: state.z, dx: Math.sin(state.heading), dz: Math.cos(state.heading), height:state.height, reach }; },
    /** Where the walker stands, for the header, the sound and anything that wants to follow. */
    info() {
      return { x: state.x, z: state.z, heading: state.heading, pitch: state.pitch, height: state.height, raised: state.height > EYE * 1.5, facing: facing(state.heading), place: standing(), walking: state.moving };
    },
    /** One picture through the walker's eyes. Shadows are kept round the ground in front of him. */
    draw(options) {
      camera.getWorldDirection(forward); forward.y = 0; forward.normalize();
      focus.set(state.x + forward.x * REACH * .45, level(), state.z + forward.z * REACH * .45);
      detail?.follow(state.x, state.z);
      host.landscape?.updateView?.(survey, { x: state.x, z: state.z, reach: FLORA }, host.pace.at); if (!village) host.standGrass(state.x + forward.x * 1.1, state.z + forward.z * 1.1);
      return lighting.draw(host, camera, { focus, radius: REACH, reach: REACH, visible, ...options });
    },
    dispose() { api.leave(); }
  };
  return api;
}
