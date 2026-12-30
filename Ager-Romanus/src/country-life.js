// What moves in the country beyond the map: people and ox carts on the roads, fishing boats, and in the sailing year the
// ships that go by. Ships keep to the season of the rules (10 March to 10 November, Vegetius 4.39), few at its beginning and
// its end; an inland lake has only its fishermen. On market days the roads fill towards the town, and a border people that
// has come to trade (border-trade.js) is seen on the way down from its village, the day after on the way home. Presentation
// only: none of them carries anything that is counted.
import * as THREE from 'three';
import { atMarket } from './border-trade.js';
import { NUNDINAE } from './civil-calendar.js';
import { drawnGround, painted } from './country-land.js';
import { openSea } from './logistics.js';
import { clamp, noise, skyOf } from './scene-model.js';
import { townOf } from './towns.js';

const DEEP = -.2, FISHERS = 4, WAY = 170, TAU = Math.PI * 2;
/** A people on its way to market: so many parties at a time, so many loads in each, so far apart. */
const PARTIES = 3, LOADS = 3, GAP = .62;
const PITCH = [.075, .05, .03], WALE = [.42, .2, .08], DECK = [.42, .3, .18], WOOD = [.2, .12, .06], LINEN = [.82, .76, .6], SEAM = [.7, .63, .47], HIDE = [.42, .24, .12], PALE = [.6, .52, .4], WOOL = [[.62, .5, .36], [.7, .66, .56], [.36, .16, .09]], SKIN = [.5, .27, .16];

const boxes = face => (c, x, y, z, w, h, d) => {
  const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, t = y + h;
  face(c, [a, y, f], [b, y, f], [b, t, f], [a, t, f]); face(c, [b, y, e], [a, y, e], [a, t, e], [b, t, e]); face(c, [b, y, f], [b, y, e], [b, t, e], [b, t, f]); face(c, [a, y, e], [a, y, f], [a, t, f], [a, t, e]); face(c, [a, t, f], [b, t, f], [b, t, e], [a, t, e]);
};
/** A merchantman: round at both ends, a broad square sail, and a small one over the bow. */
const shipShape = () => painted(face => {
  const box = boxes(face), N = 10, at = i => { const u = i / N * 2 - 1, half = .3 * Math.sqrt(Math.max(0, 1 - u * u * .96)); return { z: u * 1.12, half, low: -.1 + .14 * u * u * u * u, wale: .13 + .13 * u * u, deck: .2 + .2 * u * u }; };
  for (let i = 0; i < N; i++) {
    const a = at(i), b = at(i + 1);
    for (const s of [-1, 1]) {
      const strip = (c, ka, ya, kb, yb) => { const v = [[s * a.half * ka, a[ya], a.z], [s * b.half * ka, b[ya], b.z], [s * b.half * kb, b[yb], b.z], [s * a.half * kb, a[yb], a.z]]; face(c, ...(s > 0 ? v.reverse() : v)); };
      strip(PITCH, .35, 'low', 1, 'wale'); strip(WALE, 1, 'wale', 1.04, 'deck');
    }
    face(DECK, [-a.half, a.deck - .05, a.z], [-b.half, b.deck - .05, b.z], [b.half, b.deck - .05, b.z], [a.half, a.deck - .05, a.z]);
  }
  box(WOOD, 0, .15, .1, .05, 1.5, .05); box(WOOD, 0, 1.52, .13, 1.4, .035, .035); box(WALE, 0, .3, -.78, .34, .16, .34); box(PALE, 0, .4, -1.12, .04, .3, .04);
  const sail = (w, low, high, z, belly, columns) => { const rows = 4, spot = (i, j) => { const u = i / columns * 2 - 1, v = j / rows; return [u * w / 2 * (1 - .06 * v), low + (high - low) * v, z + belly * (1 - u * u) * Math.sin(Math.PI * (.12 + .8 * v))]; }; for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) face((i + j) % 2 ? LINEN : SEAM.map((c, k) => (c + LINEN[k]) / 2), spot(i, j), spot(i + 1, j), spot(i + 1, j + 1), spot(i, j + 1)); };
  sail(1.36, .5, 1.52, .14, .3, 6); sail(.44, .52, .88, 1.16, .1, 2); box(WOOD, 0, .32, 1.1, .03, .58, .03);
});
/** Two oxen before a cart, and the man beside them. */
const cartShape = () => painted(face => { const box = boxes(face); for (const s of [-1, 1]) { box(s > 0 ? PALE : HIDE, s * .045, .05, .2, .06, .075, .17); box(HIDE, s * .045, .09, .305, .04, .05, .05); box(WOOD, s * .1, 0, -.1, .015, .12, .12); } box(WOOD, 0, .07, -.1, .17, .07, .28); box(PALE, 0, .14, -.1, .13, .05, .22); box(WOOL[2], .15, .02, .12, .05, .11, .04); box(SKIN, .15, .13, .12, .03, .035, .03); });
/** Somebody on foot with a bundle, and a mule that carries the rest. */
const walkerShape = () => painted(face => { const box = boxes(face); box(WOOL[0], 0, .02, .1, .05, .11, .04); box(SKIN, 0, .13, .1, .03, .035, .03); box(WOOL[1], .035, .085, .08, .04, .04, .05); box(HIDE, .02, .05, -.06, .05, .065, .15); box(PALE, .02, .1, -.06, .11, .05, .07); box(HIDE, .02, .1, .04, .03, .045, .05); });

/** Loops over deep water, the nearest to the town first: middle, direction, half length, half breadth. */
function lanes(land, many) {
  if (!land.coastal) return [];
  const { x: cx, z: cz } = land.centre, found = [], sea = (x, z) => land.at(x, z) < DEEP;
  for (let i = 0; i < many * 14 && found.length < many; i++) {
    const a = noise(i, 401) * TAU, r = 34 + 230 * noise(i, 402) ** 1.4, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (!sea(x, z)) continue;
    let best = null;
    for (let t = 0; t < 5; t++) {
      const turn = a + Math.PI / 2 + (t - 2) * .36, u = [Math.cos(turn), Math.sin(turn)], broad = 3 + 4 * noise(i, 403);
      for (const long of [78, 46, 24]) {
        if (best && long <= best.long) break; let clear = true;
        for (let k = 0; k < 18 && clear; k++) { const p = k / 18 * TAU, along = Math.cos(p) * long, aside = Math.sin(p) * broad; clear = sea(x + u[0] * along - u[1] * aside, z + u[1] * along + u[0] * aside); }
        if (clear) { best = { x, z, u, long, broad, r, way: noise(i, 404) < .5 ? -1 : 1 }; break; }
      }
    }
    if (best) found.push(best);
  }
  return found.sort((a, b) => a.r - b.r);
}
/** A road as points one parcel apart, with the height of the ground. */
function paced(line, ground) {
  const out = []; let rest = 0;
  for (let i = 1; i < line.length && out.length < WAY; i++) { const [x0, z0] = line[i - 1], [x1, z1] = line[i], long = Math.hypot(x1 - x0, z1 - z0); for (; rest < long && out.length < WAY; rest++) { const t = rest / long, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; out.push([x, ground(x, z) + .015, z]); } rest -= long; }
  return out;
}
/** How many ships are out on a day, as a share of the most there can be. */
export function sailsOut(world) {
  const { seasonStart, seasonEnd } = openSea(world), day = ((world.day % 360) + 360) % 360, sky = skyOf(world); if (sky === 'storm' || day < seasonStart || day > seasonEnd) return 0;
  return clamp(Math.min((day - seasonStart) / 75, (seasonEnd - day) / 57), .3, 1) * (sky === 'rain' ? .6 : 1);
}

export function countryLife(world, land, roads, { rich = true, villages = [], ground = drawnGround(world.map, land, rich) } = {}) {
  const ways = roads.map(line => paced(line, ground)).filter(w => w.length > 12), loops = lanes(land, rich ? 16 : 9), boats = Math.min(FISHERS, loops.length), tall = townOf(world.options?.scenario)?.coastal === false ? 0 : loops.length, crowd = ways.length ? rich ? 44 : 22 : 0;
  // Drawn after the roads, whose soft edges are laid over the ground and would else be laid over the carts as well.
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true }), group = new THREE.Group(), d = new THREE.Object3D(); group.name = 'country/life';
  const many = (shape, count) => { if (!count) return null; const mesh = new THREE.InstancedMesh(shape(), material, count); mesh.name = 'country/life'; mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(mesh); return mesh; };
  const paths = new Map(villages.filter(v => v.path).map(v => [v.id, paced(v.path, ground)])), most = Math.min(3, paths.size);
  const ships = many(shipShape, tall + boats), carts = many(cartShape, Math.ceil(crowd / 3)), walkers = many(walkerShape, crowd - Math.ceil(crowd / 3)), guests = many(walkerShape, most * PARTIES * LOADS);
  let day = null, sailing = 0, fishing = 0, abroad = 0, inbound = .5, come = [];
  const put = (mesh, i, size) => { d.scale.setScalar(size); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); };
  /** Puts a figure `s` parcels along a way, to the right of its middle; those who go `back` along it look the other way. */
  const walk = (mesh, k, way, s, back, size) => { const j = Math.min(way.length - 2, Math.floor(s)), t = s - j, a = way[j], b = way[j + 1], dx = b[0] - a[0], dz = b[2] - a[2], keep = back ? .16 : -.16; d.position.set(a[0] + dx * t - dz * keep, a[1] + (b[1] - a[1]) * t, a[2] + dz * t + dx * keep); d.rotation.set(0, Math.atan2(dx, dz) + (back ? Math.PI : 0), 0); put(mesh, k, size); };
  const wrap = (s, long) => ((s % long) + long) % long;
  return {
    group,
    /** `time` is the clock of the figures, `night` how dark it is (0 to 1). */
    update(time, world, night = 0) {
      if (world.day !== day) { day = world.day; const market = day % NUNDINAE === 0, sky = skyOf(world); sailing = Math.round(sailsOut(world) * tall); fishing = sky === 'storm' ? 0 : boats; abroad = crowd * (market ? 1 : .45) * (sky === 'storm' ? .2 : sky === 'rain' ? .6 : 1); inbound = market ? .78 : .5; come = atMarket(world).filter(g => paths.has(g.people)); }
      if (ships) {
        for (let i = 0; i < ships.count; i++) {
          const fisher = i >= tall, lane = loops[fisher ? i - tall : i], out = fisher ? i - tall < fishing : i < sailing, share = fisher ? .3 : 1, long = lane.long * share, p = noise(i, 411) * TAU + lane.way * time * (fisher ? .1 : .5) / long;
          const along = Math.cos(p) * long, aside = Math.sin(p) * lane.broad, x = lane.x + lane.u[0] * along - lane.u[1] * aside, z = lane.z + lane.u[1] * along + lane.u[0] * aside, da = -Math.sin(p) * long * lane.way, db = Math.cos(p) * lane.broad * lane.way;
          d.position.set(x, -.02 + .012 * Math.sin(time * 1.3 + i), z); d.rotation.set(.02 * Math.sin(time * 1.1 + i), Math.atan2(lane.u[0] * da - lane.u[1] * db, lane.u[1] * da + lane.u[0] * db), .03 * Math.sin(time * .9 + i * 2)); put(ships, i, out ? fisher ? .42 : .85 + .4 * noise(i, 412) : 0);
        }
        ships.instanceMatrix.needsUpdate = true;
      }
      for (const [mesh, first, pace] of [[carts, 0, .16], [walkers, carts?.count ?? 0, .24]]) {
        if (!mesh) continue;
        for (let k = 0; k < mesh.count; k++) {
          const i = first + k, way = ways[i % ways.length], home = noise(i, 421) < inbound, long = way.length - 1;
          walk(mesh, k, way, wrap(noise(i, 422) * long + (home ? -1 : 1) * time * pace * (.85 + .3 * noise(i, 423)), long), home, i < abroad && night < .45 ? 1.15 : 0);
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
      if (guests) {
        for (let k = 0; k < guests.count; k++) {
          const g = come[Math.floor(k / (PARTIES * LOADS))], way = g && paths.get(g.people); if (!way) { d.position.set(0, 0, 0); put(guests, k, 0); continue; }
          // The loads of a party follow each other, on the first day towards the town and on the next away from it.
          const back = world.day > g.day, party = Math.floor(k / LOADS) % PARTIES, load = k % LOADS, long = way.length - 1, s = wrap((party + .2) / PARTIES * long + (back ? -1 : 1) * time * .22, long) + (back ? 1 : -1) * load * GAP;
          walk(guests, k, way, clamp(s, 0, long), back, night < .45 && s >= 0 && s <= long ? 1.25 : 0);
        }
        guests.instanceMatrix.needsUpdate = true;
      }
    },
    counts: () => ({ sailing, fishing, abroad: Math.round(abroad), guests: come.length }),
    dispose() { for (const m of group.children) { m.geometry.dispose(); m.dispose(); } material.dispose(); }
  };
}
