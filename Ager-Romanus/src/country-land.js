// The country beyond the map of the rules, out to the horizon: measured hills and coasts (landform.js), woods, the plots of
// the centuriated plain, farms, roads and rivers. It is one surface with the town's own ground and wears the same soil.
// Presentation only: the rules never read it, and nothing here can be ordered about.
import * as THREE from 'three';
import { TREE, TREE_ATLAS_COLUMNS } from './city-sprites.js';
import { VILLAGE } from './border-villages.js';
import { noise, clamp, isRoad } from './scene-model.js';
import { placeForWorld } from './atlas-data.js';
import { localTrees, treeFor } from './place-look.js';
import { roadsFrom } from './roman-roads.js';
import { townMask } from './town-circuit.js';

/** Parcels from the middle of the map to the last ring of land; how far trees and farms are planted. */
export const LAND_REACH = 1050;
const HORIZON = 2600, WOODS = 190, FARMS = 175, WATER = -.012;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const value = (x, z, seed) => { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), s = seed * 57; return (noise(i + s, j) * (1 - u) + noise(i + 1 + s, j) * u) * (1 - v) + (noise(i + s, j + 1) * (1 - u) + noise(i + 1 + s, j + 1) * u) * v; };

/** Rings round the square of the map, each a little farther out than the last and as finely cut along its length as it is deep. */
function rings(map, fine) {
  const half = map.width / 2, around = map.width * (fine ? 4 : 2), step = 1 + 2 * 4 / around, sizes = [half - 3, half - 2, half - 1, half];
  for (let s = half * step; s < LAND_REACH; s *= step) sizes.push(s); sizes.push(HORIZON); return { half, around, sizes };
}
/** A point `u` (0–1) of the way round a square of half-side `s`, from its north-west corner by the east; the horizon is round. */
const onSquare = (u, s, cx, cz) => { if (s >= HORIZON) { const [x, z] = onSquare(u, 1, 0, 0), k = s / Math.hypot(x, z); return [cx + x * k, cz + z * k]; } const t = (u % 1) * 4, side = Math.floor(t), f = (t - side) * 2 - 1; return side === 0 ? [cx + f * s, cz - s] : side === 1 ? [cx + s, cz + f * s] : side === 2 ? [cx - f * s, cz + s] : [cx - s, cz - f * s]; };

/**
 * The height of the ground as it is drawn out there, at `(x, z)`: it is measured at the corners of the rings only, with flat faces between
 * them, which on a hillside lie half a parcel above or below the land itself. Whatever stands or lies on the ground asks here.
 */
export function drawnGround(map, land, fine) {
  const { half, around, sizes } = rings(map, fine), cx = half, cz = map.height / 2, grows = Math.log(sizes[4] / half), held = new Map();
  const corner = (r, k) => { const key = r * around + k % around; let h = held.get(key); if (h === undefined) held.set(key, h = land.at(...onSquare(k % around / around, sizes[r], cx, cz))); return h; };
  return (x, z) => {
    const u = x - cx, v = z - cz, s = Math.max(Math.abs(u), Math.abs(v)); if (s <= half || s >= sizes.at(-2)) return land.at(x, z);
    const [side, f] = v === -s ? [0, u / s] : u === s ? [1, v / s] : v === s ? [2, -u / s] : [3, -v / s], way = (side + (f + 1) / 2) / 4 * around, k = Math.floor(way), a = way - k;
    let r = 3 + Math.floor(Math.log(s / half) / grows); if (sizes[r] > s) r--; else if (sizes[r + 1] <= s) r++;
    // Each piece between two rings is two flat faces, parted from its near corner on the right to its far corner on the left.
    const b = (s - sizes[r]) / (sizes[r + 1] - sizes[r]), right = corner(r, k + 1), left = corner(r + 1, k), along = a * s / sizes[r];
    if (along + b <= 1) { const near = corner(r, k); return near + along * (right - near) + b * (left - near); }
    const far = corner(r + 1, k + 1); return far + (1 - a) * s / sizes[r + 1] * (left - far) + (1 - b) * (right - far);
  };
}

/** How far a place is worked, and how far it is wooded: level open ground near the town first, slopes and hollows left to
 *  trees. What the town's own map has along its edge runs on beyond it and thins out, so that no edge can be seen. */
function coverOf({ map: { width: W, height: H, tiles } }, land, look) {
  const CELL = 8, cols = Math.ceil(W / CELL), rows = Math.ceil(H / CELL), field = new Float32Array(cols * rows), forest = new Float32Array(cols * rows), count = new Float32Array(cols * rows);
  for (const t of tiles) { if (t.terrain === 'water') continue; const i = Math.floor(t.y / CELL) * cols + Math.floor(t.x / CELL); count[i]++; field[i] += t.terrain === 'field'; forest[i] += t.terrain === 'forest'; }
  for (let i = 0; i < count.length; i++) if (count[i]) { field[i] /= count[i]; forest[i] /= count[i]; }
  const within = (grid, x, z) => { const u = clamp(x / CELL - .5, 0, cols - 1), v = clamp(z / CELL - .5, 0, rows - 1), i = Math.min(cols - 2, Math.floor(u)), j = Math.min(rows - 2, Math.floor(v)), a = u - i, b = v - j, k = j * cols + i; return (grid[k] * (1 - a) + grid[k + 1] * a) * (1 - b) + (grid[k + cols] * (1 - a) + grid[k + cols + 1] * a) * b; };
  return (x, z, h, slope) => {
    const far = Math.hypot(x - land.centre.x, z - land.centre.z), out = Math.hypot(Math.max(-x, x - W, 0), Math.max(-z, z - H, 0)), patch = value(x * .035, z * .035, 3) * .65 + value(x * .11, z * .11, 4) * .35, own = 1 - smooth(4, 46, out + 26 * (value(x * .08, z * .08, 5) - .5)), dry = smooth(.04, .2, h);
    const till = smooth(.11, .035, slope) * smooth(.05, .14, h) * smooth(.24, .4, patch + .3 * smooth(150, 40, far)) * (1 - smooth(260, 420, far)), mine = own && within(field, x, z) * smooth(1, 9, out);
    const wood = smooth(.44, .7, patch + slope * 1.5 + smooth(1, 9, h) * .16 - (look.arid ?? 0) * .26) * (1 - till), planted = own && within(forest, x, z);
    return [till + (mine - till) * own, (wood + (planted - wood) * own) * dry];
  };
}

/** The last ring carries on what lies at the edge of the measured country, level: sea as sea, land as a plain. */
const edgeOf = (land, u, sizes, r, cx, cz) => clamp(land.at(...onSquare(u, sizes[r - 1], cx, cz)), -2, .1);

function terrain(world, land, cover, material, fine) {
  const { map } = world, { half, around, sizes } = rings(map, fine), cx = half, cz = map.height / 2, rows = sizes.length, n = rows * around;
  const position = new Float32Array(n * 3), normal = new Float32Array(n * 3), covering = new Float32Array(n * 2), heights = new Float32Array(n);
  for (let r = 0, i = 0; r < rows; r++) for (let k = 0; k < around; k++, i++) { const [x, z] = onSquare(k / around, sizes[r], cx, cz), h = r === rows - 1 ? edgeOf(land, k / around, sizes, r, cx, cz) : land.at(x, z); heights[i] = h; position[i * 3] = x; position[i * 3 + 1] = r < 3 ? h - .03 : h; position[i * 3 + 2] = z; }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), at = (r, k) => clamp(r, 0, rows - 1) * around + (k + around) % around;
  const between = (out, i, j) => out.set(position[j * 3] - position[i * 3], heights[j] - heights[i], position[j * 3 + 2] - position[i * 3 + 2]);
  for (let r = 0, i = 0; r < rows; r++) for (let k = 0; k < around; k++, i++) {
    between(a, at(r, k - 1), at(r, k + 1)); between(b, at(r - 1, k), at(r + 1, k)); a.cross(b).normalize(); if (a.y < 0) a.negate(); normal.set([a.x, a.y, a.z], i * 3);
    covering.set(cover(position[i * 3], position[i * 3 + 2], heights[i], Math.sqrt(1 - a.y * a.y) / Math.max(.2, a.y)), i * 2);
  }
  // On small economy maps a side has few enough faces to draw together.
  // Keep the near and distant belts separate for street-level culling.
  const group = new THREE.Group(), SECTORS = !fine && around <= 96 ? 4 : 8, shared = { position: new THREE.BufferAttribute(position, 3), normal: new THREE.BufferAttribute(normal, 3), cover: new THREE.BufferAttribute(covering, 2) };
  for (let s = 0; s < SECTORS; s++) for (const [from, to] of [[0, Math.floor(rows * .45)], [Math.floor(rows * .45), rows - 1]]) {
    const index = [], box = new THREE.Box3(); for (let r = from; r < to; r++) for (let k = Math.floor(s * around / SECTORS); k < Math.floor((s + 1) * around / SECTORS); k++) {
      const p = at(r, k), q = at(r, k + 1), t = at(r + 1, k), u = at(r + 1, k + 1); if (Math.max(heights[p], heights[q], heights[t], heights[u]) < -.35) continue;
      index.push(p, q, t, q, u, t); for (const v of [p, q, t, u]) box.expandByPoint(a.fromArray(position, v * 3));
    }
    if (!index.length) continue; const geometry = new THREE.BufferGeometry(); for (const [name, attribute] of Object.entries(shared)) geometry.setAttribute(name, attribute);
    geometry.setIndex(index); geometry.boundingBox = box; geometry.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); const mesh = new THREE.Mesh(geometry, material); mesh.name = 'country/land'; mesh.receiveShadow = true; group.add(mesh);
  }
  return group;
}

/** The sea and the rivers beyond the map, in the same water as the map's own. */
function waters(world, land, material, fine) {
  const { map } = world, { half, around, sizes } = rings(map, fine), cx = half, cz = map.height / 2, use = sizes.slice(3), rows = use.length, n = rows * around, wet = new Uint8Array(n);
  const position = new Float32Array(n * 3), uv = new Float32Array(n * 2), shore = new Float32Array(n), bank = new Float32Array(n), salt = new Float32Array(n);
  for (let r = 0, i = 0; r < rows; r++) for (let k = 0; k < around; k++, i++) {
    const [x, z] = onSquare(k / around, use[r], cx, cz), h = r === rows - 1 ? edgeOf(land, k / around, use, r, cx, cz) : land.at(x + (x - cx) * 1e-4, z + (z - cz) * 1e-4), stream = land.riverAt(x, z), fresh = stream < 2 && h > -.2; position.set([x, WATER, z], i * 3); uv.set([x * 2, z * 2], i * 2);
    wet[i] = h < .16 || stream < 1.4 ? 1 : 0; shore[i] = r > rows - 3 ? 50 : fresh ? clamp(-stream, -1, 3) : h < 0 ? clamp((-h - .05) / .06, 0, 50) : -h * 6; bank[i] = r > rows - 3 ? -2 : h - WATER; salt[i] = stream < 9 && h > -.5 ? 0 : 1;
  }
  const index = [], at = (r, k) => r * around + (k + around) % around;
  for (let r = 0; r < rows - 1; r++) for (let k = 0; k < around; k++) { const p = at(r, k), q = at(r, k + 1), t = at(r + 1, k), u = at(r + 1, k + 1); if (wet[p] || wet[q] || wet[t] || wet[u]) index.push(p, q, t, q, u, t); }
  if (!index.length) return null;
  const geometry = new THREE.BufferGeometry(); for (const [name, data, size] of [['position', position, 3], ['uv', uv, 2], ['uv1', uv, 2], ['shore', shore, 1], ['bankHeight', bank, 1], ['salt', salt, 1], ['edges', new Float32Array(n * 4), 4], ['normal', new Float32Array(n * 3).map((_, i) => i % 3 === 1 ? 1 : 0), 3]]) geometry.setAttribute(name, new THREE.BufferAttribute(data, size));
  geometry.setIndex(index); const mesh = new THREE.Mesh(geometry, material); mesh.name = 'country/water'; mesh.frustumCulled = false; return mesh;
}

/** Rivers narrower than the rings are cut there need a ribbon of their own. */
function streams(land, material) {
  const position = [], shore = [], bank = [], index = [];
  for (const { line, wide } of land.rivers) for (let i = 0; i < line.length; i++) {
    const [x, z] = line[i], [px, pz] = line[Math.max(0, i - 1)], [qx, qz] = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(qx - px, qz - pz) || 1, nx = -(qz - pz) / l, nz = (qx - px) / l, half = wide * .55 + .5;
    for (const [side, deep] of [[-1, -.1], [0, wide * .5], [1, -.1]]) { position.push(x + nx * half * side, WATER + .004, z + nz * half * side); shore.push(deep); bank.push(side ? .03 : -.2); }
    if (i) { const b = position.length / 3 - 6; index.push(b, b + 1, b + 3, b + 1, b + 4, b + 3, b + 1, b + 2, b + 4, b + 2, b + 5, b + 4); }
  }
  if (!index.length) return null; const n = position.length / 3, geometry = new THREE.BufferGeometry(), set = (name, data, size) => geometry.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
  set('position', position, 3); set('uv', new Float32Array(n * 2), 2); set('uv1', new Float32Array(n * 2), 2); set('shore', shore, 1); set('bankHeight', bank, 1); set('salt', new Float32Array(n), 1); set('edges', new Float32Array(n * 4), 4); set('normal', new Float32Array(n * 3).map((_, i) => i % 3 === 1 ? 1 : 0), 3); geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, material); mesh.name = 'country/river'; mesh.frustumCulled = false; return mesh;
}

/** The named Roman roads that leave the town, each as `{ road, x, z }`: a point some way along it, in the measure of the scene. Only where the land is the town's own. */
function romanWays(world, land) {
  const place = land.own ? placeForWorld(world) : null; if (!place) return [];
  return roadsFrom(place, (world.startYearBCE ?? 240) - Math.floor((world.day ?? 0) / 360)).map(({ road, lon, lat }) => { const [x, z] = land.project(lon, lat, place); return { road, x, z }; });
}
const apart = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
/** Gives each of the `ways` the nearest in bearing of `places` (`[x, z]`, seen from the town), one each: a map from the index of the place to the way. */
function matched(places, ways, { centre }, most) {
  const at = ([x, z]) => Math.atan2(z - centre.z, x - centre.x), given = new Map(), used = new Set();
  for (const { i, way } of places.flatMap((p, i) => ways.map(way => ({ i, way, off: apart(at(p), at([way.x, way.z])) }))).filter(m => m.off < most).sort((a, b) => a.off - b.off)) if (!given.has(i) && !used.has(way)) { given.set(i, way); used.add(way); }
  return given;
}
/** The way over the map's own roads from a point at its edge in to the walls, the walls first. */
export function inward(map, [x, z]) {
  const { width, height, tiles } = map, town = townMask(map), start = Math.floor(z) * width + Math.floor(x), from = new Map([[start, -1]]), queue = [start], run = []; let end = start;
  for (let k = 0; k < queue.length; k++) {
    const at = queue[k], u = at % width, v = (at - u) / width; if (town[at]) { end = at; break; }
    for (const [a, b] of [[u + 1, v], [u - 1, v], [u, v + 1], [u, v - 1]]) { const to = b * width + a; if (a >= 0 && b >= 0 && a < width && b < height && !from.has(to) && isRoad(tiles[to])) { from.set(to, at); queue.push(to); } }
  }
  for (let at = end; at >= 0; at = from.get(at)) run.push([at % width + .5, Math.floor(at / width) + .5]); return run;
}
const known = new WeakMap();
/** The outer roads that are Roman roads with a name, in from the horizon to the walls: `{ road, runs }` as roadNear takes them. Asked again each day, for a road may have been built since the scene was. */
export function namedWays(world, land, lines) {
  const held = known.get(lines); if (held?.day === world.day) return held.ways;
  const ways = [...matched(lines.map(line => line[Math.min(line.length - 1, 24)]), romanWays(world, land), land, .9)].map(([i, { road }]) => ({ road, runs: [lines[i], inward(world.map, lines[i][0])] }));
  known.set(lines, { day: world.day, ways }); return ways;
}
/** The ways out of the map, carried on across the country by easy slopes, each a list of points. One that is a Roman road makes for the place the road goes to. */
export function outerRoads(world, land) {
  const { map } = world, W = map.width, H = map.height, ends = [];
  for (const t of map.tiles) if (isRoad(t) && t.terrain !== 'water' && (t.x === 0 || t.y === 0 || t.x === W - 1 || t.y === H - 1)) { const side = t.y === 0 ? 0 : t.x === W - 1 ? 1 : t.y === H - 1 ? 2 : 3; if (!ends.some(e => e.side === side && Math.hypot(e.x - t.x, e.z - t.y) < 6)) ends.push({ side, x: t.x + .5, z: t.y + .5 }); }
  const bound = matched(ends.map(e => [e.x, e.z]), romanWays(world, land), land, 1.25);
  return ends.map(({ side, x, z }, n) => {
    const line = [[x, z]]; let out = [-Math.PI / 2, 0, Math.PI / 2, Math.PI][side], heading = out, goal = bound.get(n);
    for (let i = 0; i < 110; i++) {
      const stride = 1.4 + i * .035, here = land.at(x, z), pull = goal ? .5 : .1; let best = null;
      // Past its first goal a road keeps the course it was on.
      if (goal && Math.hypot(goal.x - x, goal.z - z) < stride * 5) goal = null; else if (goal && i > 2) out = Math.atan2(goal.z - z, goal.x - x);
      for (let t = -5; t <= 5; t++) { const a = heading + t * .13, off = apart(a, out); if (off > 1.2 && !goal) continue; const u = x + Math.cos(a) * stride * 3, v = z + Math.sin(a) * stride * 3, h = land.at(u, v), cost = Math.abs(h - here) * 2.4 + (h < .04 ? 9 : 0) + Math.abs(t) * .05 + off * pull; if (!best || cost < best.cost) best = { cost, a }; }
      if (!best || best.cost > 8) break; heading = best.a; x += Math.cos(heading) * stride; z += Math.sin(heading) * stride; if (land.at(x, z) < .03) break; line.push([x, z]);
    }
    return line;
  }).filter(l => l.length > 3);
}
/** Trodden earth, softer towards its edges and worn into two ruts. Its geometry says with `along` how far across a point lies (−1 to 1) and how far on. */
export function trodden(tone) {
  const material = new THREE.MeshLambertMaterial({ color: new THREE.Color(...tone.map(c => (c * 1.12) ** 2.1)), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide });
  material.onBeforeCompile = s => { s.vertexShader = `attribute vec2 along;varying vec2 vAlong;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlong=along;')}`; s.fragmentShader = `varying vec2 vAlong;\n${s.fragmentShader.replace('#include <map_fragment>', 'float across=abs(vAlong.x);diffuseColor.rgb*=1.-.22*(1.-smoothstep(.0,.14,abs(across-.45)));diffuseColor.a*=1.-smoothstep(.62,1.,across+.12*sin(vAlong.y*5.3)*sin(vAlong.y*1.7));')}`; };
  return material;
}
// The lane has to survive a street-level depth pass. A transparent
// overlay can lose the close strip when another pass paints the grass.
// Draw the worn centre in the solid pass and break up its edges in world
// space. Keep the softer transparent material for the village yards.
function trackSurface(tone) {
  const material=trodden(tone);
  material.transparent=false;
  material.depthWrite=true;
  material.polygonOffsetFactor=-1;
  material.onBeforeCompile=shader=>{
    const vary='varying vec2 vTrack;varying vec2 vSoil;\n';
    shader.vertexShader='attribute vec2 along;'+vary+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvTrack=along;vSoil=position.xz;');
    shader.fragmentShader=vary+`
      float speck(vec2 xy) {
        vec3 a=fract(xy.xyx*vec3(.1031,.0973,.1099));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float dust(vec2 p) {
        vec2 a=floor(p),f=smoothstep(0.,1.,fract(p));
        return mix(mix(speck(a),speck(a+vec2(1.,0.)),f.x),
                   mix(speck(a+vec2(0.,1.)),speck(a+1.),f.x),f.y);
      }
    `+shader.fragmentShader.replace('#include <map_fragment>',`
       float patches=dust(vSoil*6.),grit=dust(vSoil*87.);
       float across=abs(vTrack.x+.04*(patches-.5)+.027*sin(vTrack.y*3.7));
       across=clamp(across,0.,1.);
       float rut=1.-smoothstep(.02,.14,abs(across-.46));
       float detail=1.-smoothstep(.007,.04,length(fwidth(vSoil)));
       float sand=mix(.5,grit,detail);
       diffuseColor.rgb*=vec3(.98,.95,.90)*(.73+.26*patches+.32*sand-.21*rut);
       diffuseColor.rgb*=1.-.22*smoothstep(.57,.94,across);
    `);
  };
  material.customProgramCacheKey=()=> 'country-road';
  return material;
}
function roadMesh(lines, ground, tone) {
  const position = [], along = [], index = [];
  for (const line of lines) {
    let run=0;
    // Trace the two verges and the camber, with enough subdivisions for
    // hills at walking height. Keep distant roads at map resolution.
    const point=(x,z,nx,nz,progress)=>{
      const half=.268+progress*.0034;
      for(const side of [-1,0,1]){
        const spread=side*half*(.94+.1*noise(Math.floor(run*11),side+30));
        const u=x+nx*spread,v=z+nz*spread;
        const lift=.01+Math.min(progress*.0008,.062)+(side?0:.005);
        position.push(u,ground(u,v)+lift,v);
        along.push(side,run);
      }
      if(run)for(let j=0;j<2;j++){
        const b=position.length/3-6+j;
        index.push(b,b+1,b+3,b+1,b+4,b+3);
      }
    };
    const normals=line.map((_,i)=>{
      const [p,q]=line[Math.max(0,i-1)], [x,z]=line[Math.min(line.length-1,i+1)];
      const d=Math.hypot(x-p,z-q)||1;
      return [(q-z)/d,(x-p)/d];
    });
    point(...line[0],...normals[0],0);
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[u,v]=line[i], [a,b]=normals[i-1],[c,d]=normals[i];
      const length=Math.hypot(u-x,v-z), n=i<=12?Math.ceil(length/.16):1;
      for(let k=1;k<=n;k++){
        const t=k/n;run+=length/n;
        point(x+t*(u-x),z+t*(v-z),a+t*(c-a),b+t*(d-b),i-1+t);
      }
    }
  }
  if (!index.length) return null; const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); geometry.setAttribute('along', new THREE.Float32BufferAttribute(along, 2)); geometry.setIndex(index); geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, trackSurface(tone)); mesh.name = 'country/roads'; mesh.renderOrder = 1; mesh.frustumCulled = false; mesh.receiveShadow = true; return mesh;
}

/** Whether a point lies outside every one of the border peoples' villages, with `room` to spare. */
const clearOf = (villages, x, z, room) => villages.every(v => Math.hypot(v.x - x, v.y - z) > VILLAGE + room);
/** Trees of the place out to where one can no longer be told from the next; beyond that the ground itself is coloured as woodland. */
function woods(world, land, ground, look, cover, material, many, roads, villages) {
  const { map } = world, cx = map.width / 2, cz = map.height / 2, extra = localTrees(world.geography), rows = [], near = new Set([...roads, ...villages.map(v => v.track)].flatMap(l => l.map(([x, z]) => `${Math.round(x)}/${Math.round(z)}`)));
  const plant = (x, z, height, kind, seed) => rows.push([x, ground(x, z), z, height, kind === 'cypress' ? TREE.cypress : TREE[kind] ?? TREE.oak, seed]);
  for (let i = 0, tries = many * 5; i < tries && rows.length < many; i++) {
    // Thick near the map, thinner outward, so that as many stand in each part of the picture.
    const a = i * 2.399963, r = 49 + (WOODS - 49) * ((i + .5) / tries) ** 1.35, x = cx + Math.cos(a) * r * 1.12 + (noise(i, 5) - .5) * 3, z = cz + Math.sin(a) * r * 1.12 + (noise(i, 6) - .5) * 3;
    if (x > -.5 && z > -.5 && x < map.width + .5 && z < map.height + .5) continue; const h = land.at(x, z); if (h < .05 || near.has(`${Math.round(x)}/${Math.round(z)}`) || !clearOf(villages, x, z, .5)) continue;
    const slope = Math.hypot(land.at(x + 1.5, z) - h, land.at(x, z + 1.5) - h) / 1.5, [till, wood] = cover(x, z, h, slope), draw = noise(i, 7), along = land.riverAt(x, z);
    if (draw > Math.max(wood * 1.2, till > .5 ? .035 : .11, along < 3 && along > .4 ? .5 : 0)) continue;
    const orchard = till > .5 && look.scrubOlive !== false && noise(i, 9) > .4;
    plant(x, z, (.42 + .5 * noise(i, 8)) * (1 + r / 420), orchard ? 'olive' : treeFor(look, noise(i, 10), extra), noise(i, 11));
  }
  if (!rows.length) return null; const corners = [[0, 0], [1, 0], [1, 1], [0, 1]], n = rows.length * 4, position = new Float32Array(n * 3), offset = new Float32Array(n * 2), variation = new Float32Array(n * 2), uv = new Float32Array(n * 2), index = new Uint32Array(rows.length * 6);
  rows.forEach(([x, y, z, height, species, seed], i) => {
    // Hide the clear border at the foot of the atlas cells in the soil.
    const root = species >= TREE.palm ? .062 : .033;
    corners.forEach(([u, v], k) => {
      const at = i * 4 + k;
      position.set([x, y - .014 - height * root, z], at * 3); offset.set([(u - .5) * height, v * height * (1 + root)], at * 2); variation.set([seed, seed > .5 ? -1 : 1], at * 2); uv.set([((species % TREE_ATLAS_COLUMNS) + u) / TREE_ATLAS_COLUMNS, 1 - (Math.floor(species / TREE_ATLAS_COLUMNS) + 1 - v) / 2], at * 2); });
    index.set([0, 1, 2, 0, 2, 3].map(k => i * 4 + k), i * 6);
  });
  const geometry = new THREE.BufferGeometry(); for (const [name, data, size] of [['position', position, 3], ['offset', offset, 2], ['variation', variation, 2], ['uv', uv, 2]]) geometry.setAttribute(name, new THREE.BufferAttribute(data, size));
  geometry.setIndex(new THREE.BufferAttribute(index, 1)); const mesh = new THREE.Mesh(geometry, material); mesh.name = 'country/woods'; mesh.frustumCulled = false; return mesh;
}

/** A thing seen from afar, made of flat painted faces: `build` is given `face(colour, a, b, c, d?)`, corners against the clock. */
export function painted(build) {
  const position = [], normal = [], color = [], up = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3();
  build((c, ...v) => { p.fromArray(v[1]).sub(up.fromArray(v[0])); q.fromArray(v[2]).sub(up); p.cross(q).normalize(); for (const k of v.length > 3 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]) { position.push(...v[k]); normal.push(p.x, p.y, p.z); color.push(...c); } });
  const geometry = new THREE.BufferGeometry(); for (const [name, data] of [['position', position], ['normal', normal], ['color', color]]) geometry.setAttribute(name, new THREE.Float32BufferAttribute(data, 3)); return geometry;
}
const WALL = [.8, .72, .58], ROOF = [.55, .25, .15], STONE = [.6, .55, .44];
/** A farm as it is seen from a mile off: a house with its yard, a barn or a tower, a wall round it. */
export const farmShape = kind => painted(face => {
  const house = (x, z, w, d, h, rise, along) => {
    const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, o = .035, t = h + rise;
    face(WALL, [a, 0, f], [b, 0, f], [b, h, f], [a, h, f]); face(WALL, [b, 0, e], [a, 0, e], [a, h, e], [b, h, e]); face(WALL, [b, 0, f], [b, 0, e], [b, h, e], [b, h, f]); face(WALL, [a, 0, e], [a, 0, f], [a, h, f], [a, h, e]);
    if (along) { face(ROOF, [a - o, h, f + o], [b + o, h, f + o], [b + o, t, z], [a - o, t, z]); face(ROOF, [b + o, h, e - o], [a - o, h, e - o], [a - o, t, z], [b + o, t, z]); face(WALL, [b, h, f], [b, h, e], [b, t - .01, z]); face(WALL, [a, h, e], [a, h, f], [a, t - .01, z]); }
    else { face(ROOF, [b + o, h, f + o], [b + o, h, e - o], [x, t, e - o], [x, t, f + o]); face(ROOF, [a - o, h, e - o], [a - o, h, f + o], [x, t, f + o], [x, t, e - o]); face(WALL, [a, h, f], [b, h, f], [x, t - .01, f]); face(WALL, [b, h, e], [a, h, e], [x, t - .01, e]); }
  };
  const wall = (x, z, w, d) => { const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, h = .16; face(STONE, [a, 0, f], [b, 0, f], [b, h, f], [a, h, f]); face(STONE, [b, 0, e], [a, 0, e], [a, h, e], [b, h, e]); face(STONE, [b, 0, f], [b, 0, e], [b, h, e], [b, h, f]); face(STONE, [a, 0, e], [a, 0, f], [a, h, f], [a, h, e]); };
  if (kind === 0) { house(0, 0, 1.5, .62, .42, .2, true); house(-.52, .72, .5, .9, .34, .16, false); wall(.2, .85, 1.5, .03); wall(.95, .45, .03, .85); }
  else if (kind === 1) { house(0, 0, .9, .6, .36, .19, true); house(.75, .1, .42, .44, .26, .12, false); wall(.1, .75, 1.6, .03); }
  else { house(0, 0, 1.8, .7, .5, .24, true); house(-.65, .95, .55, 1.3, .4, .19, false); house(.65, .95, .55, 1.3, .4, .19, false); house(.0, -.1, .5, .5, .95, .16, true); wall(0, 1.62, 1.9, .03); }
});
function farms(world, land, ground, look, cover, many, villages) {
  const { map } = world, cx = map.width / 2, cz = map.height / 2, spots = [[], [], []], wealthy = (world.startYearBCE ?? 240) < 170;
  for (let i = 0; i < many * 9; i++) {
    const a = i * 2.399963 + .7, r = 52 + (FARMS - 52) * Math.sqrt((i + .5) / (many * 9)), x = cx + Math.cos(a) * r * 1.15, z = cz + Math.sin(a) * r * 1.15; if (x > -2 && z > -2 && x < map.width + 2 && z < map.height + 2) continue;
    const h = land.at(x, z), slope = Math.hypot(land.at(x + 2, z) - h, land.at(x, z + 2) - h) / 2; if (h < .09 || slope > .12 || cover(x, z, h, slope)[0] < .45 || noise(i, 21) > .42 || land.riverAt(x, z) < 2.4 || !clearOf(villages, x, z, 2)) continue;
    // Great houses with towers belong to the second century and later; before that the country is full of small holdings.
    const kind = noise(i, 22) < (wealthy ? .2 : .05) ? 2 : noise(i, 22) < .55 ? 0 : 1; spots[kind].push([x, Math.min(ground(x, z), ground(x - .6, z), ground(x + .6, z), ground(x, z + .9)) - .02, z, Math.floor(noise(i, 23) * 4) * Math.PI / 2 + (noise(i, 24) - .5) * .3, .85 + .35 * noise(i, 25)]);
  }
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), tints = look.tints ?? {}, tint = new THREE.Color(...(tints.plaster ?? [1, 1, 1])), group = new THREE.Group(), d = new THREE.Object3D();
  spots.forEach((list, kind) => { if (!list.length) return; const mesh = new THREE.InstancedMesh(farmShape(kind), material, list.length); list.forEach(([x, y, z, turn, size], i) => { d.position.set(x, y, z); d.rotation.set(0, turn, 0); d.scale.setScalar(size); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); mesh.setColorAt(i, tint.clone().multiplyScalar(.9 + .2 * noise(i, 31 + kind))); }); mesh.name = 'country/farms'; mesh.castShadow = mesh.receiveShadow = true; mesh.computeBoundingSphere(); group.add(mesh); });
  group.userData.places = spots.flat().map(([x, y, z]) => ({ x, y, z })); return group;
}

/** The towns of the neighbours, a cluster of roofs inside a wall wherever one lies within sight. */
function townships(land, ground, places) {
  const list = []; places.forEach(({ x, z, size = 1 }, t) => { for (let i = 0; i < 16 * size; i++) { const a = i * 2.4, r = .75 * Math.sqrt(i) * (1 + .2 * noise(i, t)), u = x + Math.cos(a) * r, v = z + Math.sin(a) * r, h = land.at(u, v); if (h > .06) list.push([u, ground(u, v) - .05, v, noise(i, t + 40) * 1.5, .7 + .6 * noise(i, t + 41)]); } }); if (!list.length) return null;
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), mesh = new THREE.InstancedMesh(farmShape(1), material, list.length), d = new THREE.Object3D(); list.forEach(([x, y, z, turn, size], i) => { d.position.set(x, y, z); d.rotation.set(0, turn, 0); d.scale.set(size, size * 1.5, size); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); });
  mesh.name = 'country/towns'; mesh.computeBoundingSphere(); return mesh;
}

/** Everything beyond the map. `materials` are those of the art: `land`, `sea`, `paintedTrees`; `villages` the seats of the border peoples, which wood and farms leave clear. */
export function buildCountry(world, land, look, materials, { rich = true, towns = [], roads = outerRoads(world, land), villages = [], ground = drawnGround(world.map, land, rich) } = {}) {
  const group = new THREE.Group(); group.name = 'country'; const cover = coverOf(world, land, look), holdings = farms(world, land, ground, look, cover, rich ? 90 : 45, villages);
  const parts = [terrain(world, land, cover, materials.land, rich), materials.sea && waters(world, land, materials.sea, rich), materials.sea && streams(land, materials.sea), roadMesh(roads, ground, look.earth), materials.paintedTrees && woods(world, land, ground, look, cover, materials.paintedTrees, rich ? 9000 : 3200, roads, villages), townships(land, ground, towns), holdings].filter(Boolean);
  group.add(...parts);
  return { group, roads, farms: holdings.userData.places, dispose() { const own = new Set(); group.traverse(o => { o.geometry?.dispose(); o.isInstancedMesh && o.dispose(); if (o.name === 'country/roads' || o.name === 'country/farms' || o.name === 'country/towns') own.add(o.material); }); for (const m of own) m.dispose(); } };
}
