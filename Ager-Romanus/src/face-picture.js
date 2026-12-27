// A likeness for each person known by name: the same bodies and painted heads as in the streets, taken from close by. Drawn
// once for each person and decade of life, kept as a small picture, and set wherever a page has left room for it.
import * as THREE from 'three';
import { createFigures } from './interior-figures.js';
import { faceMap } from './portrait-mesh.js';
import { personOf, you } from './polity/state.js';
import { ageOf } from './polity/people.js';

const SIZE = 192, WORKING = new Set(['labourers', 'tenants', 'freed', 'new', 'smallholders']), GROWN = 14;
const kept = new Map(), queue = [];
let studio = null, drawing = false;
const initials = name => name.split(/\s+/).slice(0, 2).map(x => x[0]).join('');
/** The place on a page where a likeness goes. Until it is drawn, and where nothing can be drawn, the first letters of the name stand there. */
export const faceHTML = (id, name, size = '') => `<span class="face ${size}" data-portrait="${id ?? ''}" aria-hidden="true">${initials(name || '?').replace(/[<&]/g, '')}</span>`;

function open() {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = SIZE;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, 1, .05, 6);
  renderer.setPixelRatio(1); renderer.setSize(SIZE, SIZE, false); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  scene.background = new THREE.Color('#b9a988'); const sun = new THREE.DirectionalLight('#fff0d8', 2.6); sun.position.set(-1.4, 2.6, 2.2); scene.add(sun, new THREE.HemisphereLight('#e8e2d2', '#6d5a44', 1.5));
  return { canvas, renderer, scene, camera, map: faceMap() };
}
/** The painted heads are one picture, read once: nothing is drawn before it is there. */
const painted = map => map.image ? Promise.resolve() : new Promise(done => { const look = () => map.image ? done() : setTimeout(look, 60); look(); });
const keyOf = (w, p) => `${w.constitution.id}/${w.options.seed}/${p.id}/${p.name}/${Math.floor(ageOf(w, p) / 10)}`;
export function portraitSubject(w, p) {
  const age = ageOf(w, p), child = age < GROWN, high = p.id === you(w) || p.roles.includes('council');
  return { id: p.id, role: child ? 'child' : p.sex === 'f' ? 'woman' : 'man', girl: p.sex === 'f', age, grey: age >= 52, dress: p.sex === 'f' ? WORKING.has(p.interest) ? 'workwoman' : 'palla' : high ? 'toga' : 'work' };
}
function likeness(w, p) {
  const { canvas, renderer, scene, camera } = studio, figures = createFigures(scene, w.options.seed, w, true);
  figures.set([{ ...portraitSubject(w, p), pose: 'stand', act: 'idle', x: 0, z: 0, turn: .22, label: '', text: '' }]);
  figures.update(1.1, .01, null); const tall = scene.children.at(-1).scale.y;
  camera.position.set(.05, 1.62 * tall, 1.42 * tall); camera.lookAt(0, 1.585 * tall, 0); renderer.render(scene, camera);
  const url = canvas.toDataURL('image/jpeg', .86); figures.dispose(); return url;
}
async function work() {
  if (drawing) return; drawing = true;
  try {
    studio ??= open(); await painted(studio.map);
    while (queue.length) {
      const { el, w, p, key } = queue.shift(); if (!el.isConnected) continue;
      if (!kept.has(key)) kept.set(key, likeness(w, p)); show(el, kept.get(key)); await new Promise(next => setTimeout(next));
    }
  } catch { queue.length = 0; } finally { drawing = false; }
}
function show(el, url) { el.style.backgroundImage = `url(${url})`; el.classList.add('drawn'); }
/** Fills every place for a likeness under an element. */
export function paintFaces(root, w) {
  for (const el of root.querySelectorAll('[data-portrait]:not(.drawn)')) { const p = personOf(w, el.dataset.portrait); if (!p) continue; const key = keyOf(w, p); if (kept.has(key)) show(el, kept.get(key)); else queue.push({ el, w, p, key }); }
  if (queue.length) work();
}
