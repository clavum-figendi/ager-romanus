// Prepare a handful of nearby silhouettes while the eye is turned away.
// Rebuild the wish list from the current view, so a jump across town never
// makes a new neighbour wait for a queue of people in the last street.
import * as THREE from 'three';

function launch() {
  const file = document.documentElement.dataset.sculpt;
  if (file) return new Worker(new URL(file, document.baseURI));
  const block = document.getElementById('ager-sculpt');
  if (!block?.readText) return null;
  const url = URL.createObjectURL(new Blob([block.readText()], { type: 'text/javascript' }));
  try { return new Worker(url); } finally { URL.revokeObjectURL(url); }
}

export function shapeQueue(fine, pools, start = launch) {
  const ready = new Map(), wanted = new Map();
  let active = false, worker, hits = 0;
  function stop() {
    worker?.terminate();
    worker = null;
    ready.clear();
    wanted.clear();
  }
  function pump() {
    if (active || !wanted.size || worker === null) return;
    if (worker === undefined) {
      try { worker = start(); } catch { stop(); return; }
      if (!worker) return;
      worker.onerror = event => { event.preventDefault(); stop(); };
      worker.onmessage = ({ data: { key, fields, index } }) => {
        if (!worker) return;
        active = false;
        if (!pools[key]) {
          const g = new THREE.BufferGeometry();
          for (const [name, data, size, normal] of fields)
            g.setAttribute(name, new THREE.BufferAttribute(data, size, normal));
          g.setIndex(new THREE.BufferAttribute(index, 1));
          ready.set(key, g);
        }
        pump();
      };
    }
    if (ready.size >= 16) return;
    let key, closest = Infinity;
    for (const [candidate, distance] of wanted) {
      if (distance < closest && !ready.has(candidate) && !pools[candidate]) {
        key = candidate;
        closest = distance;
      }
    }
    if (key) {
      active = true;
      wanted.delete(key);
      worker.postMessage({ key, fine });
    }
  }
  return {
    get hits() { return hits; },
    begin() { wanted.clear(); },
    offer(key, distance) {
      if (worker !== null && !pools[key] && distance < (wanted.get(key) ?? Infinity))
        wanted.set(key, distance);
    },
    finish() {
      for (const key of ready.keys()) if (!wanted.has(key)) ready.delete(key);
      pump();
    },
    take(key) {
      const g = ready.get(key);
      if (g) { ready.delete(key); hits++; }
      return g;
    },
    stop
  };
}
