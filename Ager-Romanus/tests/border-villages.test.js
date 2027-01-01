import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { VILLAGE, bordersOf, standingWord, villagesOn } from '../src/border-villages.js';
import { buildCountry, drawnGround, outerRoads } from '../src/country-land.js';
import { countryLife } from '../src/country-life.js';
import { countryVillages } from '../src/country-villages.js';
import { shapeLand } from '../src/landform.js';
import { LandNames, peopleNames } from '../src/land-names.js';
import { overlaps } from '../src/map-chrome.js';
import { lookFor } from '../src/place-look.js';
import { createWorld } from '../src/sim.js';
import { TOWNS, peoplesOf } from '../src/towns.js';
import { scenarios, startCampaign } from '../tools/start-campaign.mjs';

const started = id => { const w = startCampaign(id, { seed: 2 }), land = shapeLand(w); return { w, land, look: lookFor(w.geography), roads: outerRoads(w, land) }; };

test('in every opening each border people has a village of its own, on dry ground, clear of the town’s map, the rivers and the roads', () => {
  let villages = 0;
  for (const id of scenarios) {
    const { w, land, roads } = started(id), list = bordersOf(w), seats = villagesOn(w, land, roads), { width: W, height: H } = w.map; villages += seats.length;
    assert.deepEqual(seats.map(s => s.id), list.map(b => b.id), `${id}: nobody is left out`);
    for (const { x, y: z, def } of seats) {
      const where = `${id}: ${def.name}`; assert.ok(land.at(x, z) > .07, where); assert.ok(land.riverAt(x, z) > VILLAGE, where); assert.ok(x < -VILLAGE || z < -VILLAGE || x > W + VILLAGE || z > H + VILLAGE, where); assert.ok(Math.hypot(x - land.centre.x, z - land.centre.z) < 115, where);
      for (const line of roads) for (const [u, v] of line) assert.ok(Math.hypot(u - x, v - z) > VILLAGE * .7, where);
      for (const other of seats) if (other.def !== def) assert.ok(Math.hypot(other.x - x, other.y - z) >= 24, `${where} and ${other.def.name}`);
    }
  }
  assert.ok(villages > 70);
});
test('those who live over the sea or in a city of the map have no village, and everybody else has', () => {
  for (const [scenario, town] of Object.entries(TOWNS)) for (let era = 0; era <= (town.eras?.length ?? 0); era++) {
    const defs = peoplesOf({ scenario, era }), w = { options: { scenario, era }, settlement: { realm: { peoples: defs.map(({ stance, strength }, id) => ({ id, stance, strength })) } } }, seen = new Set(bordersOf(w).map(b => b.id));
    for (const [id, def] of defs.entries()) assert.equal(seen.has(id), !def.city && (!!def.subject || def.from !== 'sea'), `${scenario}/${era}: ${def.name}`);
  }
});
test('a village is seen while its people is there, larger for a larger people, with a dry way to the walls where there is one', () => {
  const { w, land, look, roads } = started('narbo-118'), ground = drawnGround(w.map, land, true), v = countryVillages(w, land, look, roads, ground), peoples = w.settlement.realm.peoples, cimbri = v.seats.find(s => s.def.name === 'Cimbri');
  const houses = () => v.group.children.filter(o => o.isInstancedMesh).reduce((n, m) => n + Array.from({ length: m.count }, (_, i) => m.instanceMatrix.array[i * 16 + 5] > 0).filter(Boolean).length, 0);
  assert.equal(cimbri.p.strength, 0); assert.equal(cimbri.earth.visible, false); const few = houses(); assert.equal(v.set(w), false); peoples[cimbri.id].strength = 60; assert.equal(v.set(w), true); assert.equal(cimbri.earth.visible, true); const more = houses(); assert.ok(more > few);
  peoples[cimbri.id].strength = 90; v.set(w); assert.ok(houses() >= more); for (const p of peoples) p.strength = 0; v.set(w); assert.equal(houses(), 0);
  assert.ok(v.seats.filter(s => s.path).length >= 3); for (const s of v.seats) if (s.path) { const [x, z] = s.path[0], end = s.path.at(-1); assert.ok(Math.hypot(x - s.x, z - s.y) < .01); assert.ok(end[0] > 0 && end[1] > 0 && end[0] < w.map.width && end[1] < w.map.height); for (const [u, t] of s.track) assert.ok(land.at(u, t) > .03 && land.riverAt(u, t) > .5); }
  v.dispose();
});
test('a people that comes to market is on the road from its village that day, and on the way home the next', () => {
  const { w, land, look, roads } = started('copia-193'), v = countryVillages(w, land, look, roads), life = countryLife(w, land, roads, { villages: v.seats }), guest = v.seats.reduce((a, b) => (b.path?.length ?? 0) > (a.path?.length ?? 0) ? b : a), mesh = life.group.children.at(-1), town = land.centre;
  const away = time => { life.update(time, w); const m = mesh.instanceMatrix.array, at = []; for (let i = 0; i < mesh.count; i++) if (m[i * 16 + 5] > 0) at.push(Math.hypot(m[i * 16 + 12] - town.x, m[i * 16 + 14] - town.z)); return at; };
  assert.equal(away(3).length, 0); w.day = 80; w.settlement.realm.guests = [{ people: guest.id, first: 80, day: 80, visits: 1, took: { good: 'salt', quantity: 5 }, brought: [{ good: 'wool', quantity: 5 }] }];
  const mean = list => list.reduce((n, v) => n + v, 0) / list.length, first = away(3), later = away(9); assert.equal(first.length, 9); assert.ok(mean(later) < mean(first)); w.day = 81; assert.ok(mean(away(9)) > mean(away(3))); w.day = 82; assert.equal(away(3).length, 0); assert.equal(life.counts().guests, 0); life.dispose(); v.dispose();
});
test('the small map batches both belts of each side without dropping or clipping coastal faces', () => {
  const w = createWorld(240), land = shapeLand(w), country = buildCountry(w, land, lookFor(w.geography), {}, { rich: false });
  const point = new THREE.Vector3(), triangles = new Set();
  let meshes = 0;
  country.group.traverse(mesh => {
    if (mesh.name !== 'country/land') return;
    meshes++;
    const { boundingBox, attributes, index } = mesh.geometry;
    for (const i of index.array) assert.ok(boundingBox.containsPoint(point.fromBufferAttribute(attributes.position, i)));
    for (let i = 0; i < index.count; i += 3) {
      const key = index.array.subarray(i, i + 3).join(',');
      assert.ok(!triangles.has(key), key);
      triangles.add(key);
    }
  });
  assert.equal(meshes, 8);
  assert.equal(triangles.size, 2804);
  country.dispose();
});
test('what stands in the country stands on the ground as it is drawn', () => {
  const { w, land, look, roads } = started('muranum-132');
  for (const rich of [true, false]) {
    const ground = drawnGround(w.map, land, rich), country = buildCountry(w, land, look, { land: new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }) }, { rich, roads, ground }), faces = []; country.group.traverse(o => { if (o.isMesh && o.name === 'country/land') faces.push(o); }); country.group.updateMatrixWorld(true); const ray = new THREE.Raycaster(); let rough = 0;
    for (let i = 0; i < 120; i++) { const a = i * 2.4, r = 52 + i * 1.3, x = land.centre.x + Math.cos(a) * r * 1.2, z = land.centre.z + Math.sin(a) * r * 1.2; ray.set(new THREE.Vector3(x, 80, z), new THREE.Vector3(0, -1, 0)); const [hit] = ray.intersectObjects(faces); if (!hit) continue; assert.ok(Math.abs(hit.point.y - ground(x, z)) < .003, `${x}, ${z}`); rough = Math.max(rough, Math.abs(hit.point.y - land.at(x, z))); }
    assert.ok(rough > .1, 'the land itself lies elsewhere between the corners'); country.dispose();
  }
});
test('names say how each people stands to the town, and at a narrow picture’s edge they point to the village', () => {
  const { w, land, roads } = started('equestris-45'), seats = villagesOn(w, land, roads), names = peopleNames(w, land, seats), by = name => names.find(n => n.name === name);
  assert.equal(by('Helvetii').note, 'at peace'); assert.equal(by('Raeti').note, 'at war'); assert.equal(by('Raeti').stance, 'hostile'); w.settlement.realm.guests = [{ people: by('Helvetii').people, day: w.day }]; assert.equal(peopleNames(w, land, seats).find(n => n.name === 'Helvetii').note, 'at your market today');
  for (const [def, p, word] of [[{ subject: true }, { stance: 'hostile', temper: 50 }, 'in revolt'], [{ subject: true }, { stance: 'tributary', temper: 80 }, 'loyal'], [{ subject: true }, { stance: 'tributary', temper: 20 }, 'sullen'], [{}, { stance: 'ally' }, 'allied'], [{ party: true }, { stance: 'truce' }, 'keeping quiet'], [{}, { stance: 'truce' }, 'truce']]) assert.equal(standingWord(def, p), word);
  const renderer = { width: 390, height: 844, rig: { state: { x: land.centre.x, z: land.centre.z, yaw: 0, pitch: .6 } } }, aside = (dx, dz, placed = []) => LandNames.prototype.aside.call({ renderer }, { x: land.centre.x + dx, z: land.centre.z + dz }, 120, 40, placed);
  const east = aside(90, 0), north = aside(0, -90), south = aside(0, 90); assert.ok(east.box[2] > 380 && Math.abs(east.way) < .01); assert.ok(north.box[1] < 12 && Math.abs(north.way + Math.PI / 2) < .01); assert.ok(south.box[3] > 830 && Math.abs(south.way - Math.PI / 2) < .01);
  const bar = [0, 0, 390, 230], clear = aside(0, -90, [bar]); assert.ok(!overlaps(bar, clear.box) && clear.box[1] < 260);
  // A face or a mark that stands there already is stepped round, along the edge.
  const face = [280, 380, 390, 440], round = aside(90, 0, [face]); assert.ok(!overlaps(face, round.box) && round.box[2] > 380);
});

test('an edge arrow keeps its action if a message clears before the click, then becomes a name on arrival', () => {
  let click, action;
  const layer = { addEventListener(type, fn) { if (type === 'click') click = fn; } };
  const element = {
    hidden: true, dataset: { name: 'people/0' }, style: { setProperty() {} },
    classList: { toggle(k, on) { this[k] = on; }, contains(k) { return !!this[k]; } },
    closest() { return this; }
  };
  const view = {
    width: 390, height: 844, span: 170, yaw: 0, eye: { position: { x: 0, y: 160, z: 0 } },
    rig: { state: { x: 0, z: 0, yaw: 0, pitch: .6 } },
    screenFor: () => ({ x: 195, y: 260, z: 0 })
  };
  const names = new LandNames(layer, view, (item, aside) => { action = aside ? 'fly' : 'read'; });
  names.items.push({ element, key: 'people/0', kind: 'people', x: 66, y: 1, z: 0, wide: 100, near: 28, far: 400 });
  names.place(true, [[[0, 100, 390, 396]]]);
  assert.ok(!element.hidden && element.classList.contains('aside'));
  const first = element.style.transform;
  names.place(true, [[]]);
  click({ target: element });
  assert.equal(action, 'fly');
  assert.equal(element.style.transform, first);
  view.eye.position.x = view.rig.state.x = 66;
  view.span = 40;
  names.place(true, [[]]);
  assert.ok(!element.hidden && !element.classList.contains('aside'));
  click({ target: element });
  assert.equal(action, 'read');
});
