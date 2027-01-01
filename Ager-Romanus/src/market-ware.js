// The same pot indoors, in the street and on the trader's board. Work in
// units of vessel height. JARS carries the proportions of each family.
import * as THREE from 'three';
import { JARS } from './local-life.js';

const turned = (profile, steps) => new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), steps);

// Keep the lathe, both handles and their normals in one indexed instance.
// Only the three attributes shared by lathes, boxes and tubes are needed.
function joined(parts) {
  const g = new THREE.BufferGeometry(), indices = [];
  let count = 0;
  for (const part of parts) {
    for (const i of part.index.array) indices.push(count + i);
    count += part.attributes.position.count;
  }
  for (const name of ['position', 'normal', 'uv']) {
    const stride = parts[0].attributes[name].itemSize, array = new Float32Array(count * stride);
    let offset = 0;
    for (const part of parts) {
      const a = part.attributes[name].array;
      array.set(a, offset); offset += a.length;
    }
    g.setAttribute(name, new THREE.BufferAttribute(array, stride));
  }
  return g.setIndex(indices);
}

export function vessel(make, fine) {
  const profile = JARS[make], [lip] = profile.at(-1);
  // Continue down inside the neck. A flat ring alone lets one see the
  // pavement through the open vessel when passing the stall.
  const wall = [[0, 0], ...profile, [lip * .83, .88], [0, .86]];
  const body = turned(wall, fine ? 28 : 12);
  if (make === 'storage') return body;
  const parts = [body];
  const [foot, top, out, gauge] = {
    grecoitalic: [.71, .91, .196, .023], dressel: [.74, .93, .139, .019],
    punic: [.66, .81, .183, .016], corinthian: [.76, .91, .212, .023],
    rhodian: [.71, .94, .158, .019], massaliote: [.745, .91, .207, .024],
    water: [.68, .90, .237, .027]
  }[make];
  const radius = y => {
    const i = profile.findIndex(p => p[1] >= y), [r, lo] = profile[i - 1], [s, hi] = profile[i];
    return r + (s - r) * (y - lo) / (hi - lo) - .008;
  };
  for (const side of [-1, 1]) {
    const p = (x, y) => new THREE.Vector3(side * x, y, 0);
    const path = new THREE.CatmullRomCurve3([
      p(radius(foot), foot), p(out * .95, foot + .033),
      p(out, top - .025), p(out * .85, top + .015), p(radius(top), top)
    ]);
    parts.push(new THREE.TubeGeometry(path, fine ? 12 : 6, gauge, fine ? 7 : 4));
  }
  return joined(parts);
}

// A whole fish on its side. The belly tapers to a narrow peduncle between
// the two lobes of the tail. +Z points to the head.
function catchShape() {
  const body = turned([[0, -.33], [.039, -.32], [.084, -.16], [.126, .1],
    [.11, .29], [.061, .43], [0, .5]], 12).rotateX(Math.PI / 2).scale(1.38, .68, 1);
  const parts = [body];
  for (const side of [-1, 1]) {
    const lobe = new THREE.SphereGeometry(1, 8, 5).scale(.045, .013, .157);
    parts.push(lobe.rotateY(-side * .62).translate(side * .074, 0, -.39));
  }
  return joined(parts);
}

export function marketWare(fine) {
  const imbrex = new THREE.LatheGeometry([[1, -.5], [1, .5], [.78, .5], [.78, -.5], [1, -.5]]
    .map(p => new THREE.Vector2(...p)), fine ? 18 : 9, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2);
  const tegula = joined([
    new THREE.BoxGeometry(1, .32, 1).translate(0, .16, 0),
    ...[-1, 1].map(side => new THREE.BoxGeometry(.08, .68, .89).translate(side * .46, .66, .055))
  ]);
  const sack = turned([[0, 0], [.74, 0], [.95, .08], [1, .43], [.76, .81],
    [.88, .91], [.86, 1], [.74, 1], [.68, .83], [0, .8]], fine ? 20 : 10);
  const shapes = { imbrex, tegula, sack, catch: catchShape() };
  for (const make of Object.keys(JARS)) {
    if (make === 'water' || make === 'storage') continue;
    shapes['trade-' + make] = vessel(make, fine);
  }
  return shapes;
}
