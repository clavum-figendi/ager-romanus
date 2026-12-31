// A likeness for each person known by name: the same bodies and painted heads as in the streets, taken from close by. Drawn
// once for each person and decade of life, kept as a small picture, and set wherever a page has left room for it.
import * as THREE from 'three';
import { createFigures } from './interior-figures.js';
import { faceMap, sheetMap } from './portrait-mesh.js';
import { STREET_MEDIA } from './street-media.js';
import { guise, guiseOf } from './guise.js';
import { personOf } from './polity/state.js';
import { ageOf } from './polity/people.js';
import { candid } from './candid.js';

const SIZE = 192;
const kept = new Map(), queue = [];
let studio = null, drawing = false, available = () => true;
export function schedulePortraits(ready) { available = ready; }
const initials = name => name.split(/\s+/).slice(0, 2).map(x => x[0]).join('');
/** The place on a page where a likeness goes. Until it is drawn, and where nothing can be drawn, the first letters of the name stand there. */
export const faceHTML = (id, name, size = '') => `<span class="face ${size}" data-portrait="${id ?? ''}" aria-hidden="true">${initials(name || '?').replace(/[<&]/g, '')}</span>`;

function open() {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = SIZE;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, 1, .05, 6);
  // The next likeness is drawn on another chip if this one is taken away.
  canvas.addEventListener('webglcontextlost', () => { if (studio?.canvas === canvas) studio = null; });
  renderer.setPixelRatio(1); renderer.setSize(SIZE, SIZE, false); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.3;
  scene.background = new THREE.Color('#b9a988'); const sun = new THREE.DirectionalLight('#fff0d8', 2.6); sun.position.set(-1.4, 2.6, 2.2); scene.add(sun, new THREE.HemisphereLight('#e8e2d2', '#6d5a44', 1.5));
  return { canvas, renderer, scene, camera, sheets: [faceMap(), sheetMap(STREET_MEDIA.portraits)] };
}
/** The painted heads are read once: nothing is drawn before they are there. */
const painted = map => map.image ? null : new Promise(done => { const look = () => map.image ? done() : setTimeout(look, 60); look(); });
const keyOf = (w, p) => `${w.constitution.id}/${w.seed}/${p.id}/${p.name}/${Math.floor(ageOf(w, p) / 10)}`;
// Do not drain the town's shader and drawing queue to read a portrait. Poll
// the fence from later tasks, then let the browser encode the full-size JPEG.
async function finish(renderer) {
  const gl = renderer.getContext(), fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!fence) return;
  gl.flush();
  try {
    while (!gl.isContextLost() && gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED)
      await new Promise(resolve => setTimeout(resolve, 16));
  } finally { gl.deleteSync(fence); }
}
async function likeness(seed, world, looks) {
  const own = studio, { canvas, renderer, scene, camera } = own, figures = createFigures(scene, seed, world, true);
  figures.set([{ ...looks, pose: 'stand', act: 'idle', x: 0, z: 0, turn: .22, label: '', text: '' }]);
  figures.update(1.1, .01, null); const tall = scene.children.at(-1).scale.y;
  camera.position.set(.05, 1.655 * tall, 1.15 * tall); camera.lookAt(0, 1.628 * tall, 0);
  try {
    if (!own.linked) {
      await renderer.compileAsync(scene, camera);
      await finish(renderer);
      own.linked = true;
    }
    renderer.render(scene, camera);
    await finish(renderer);
    if (studio !== own) throw new Error('Portrait unavailable');
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .86));
    if (!blob) throw new Error('Portrait unavailable');
    return URL.createObjectURL(blob);
  } finally { figures.dispose(); }
}
async function work() {
  if (drawing) return; drawing = true;
  try {
    while (!available()) await new Promise(resolve => setTimeout(resolve, 48));
    while (queue.length) {
      const { el, key, draw } = queue.shift(); if (!el.isConnected) continue;
      if (!kept.has(key)) {
        studio ??= open(); await Promise.all(studio.sheets.map(painted));
        const url = await draw();
        if (kept.size >= 256) {
          const oldest = kept.keys().next().value;
          URL.revokeObjectURL(kept.get(oldest)); kept.delete(oldest);
        }
        kept.set(key, url);
      }
      if (el.isConnected) show(el, kept.get(key));
      await new Promise(next => setTimeout(next));
    }
  } catch { queue.length = 0; } finally { drawing = false; }
}
function show(el, url) { el.style.backgroundImage = `url(${url})`; el.classList.add('drawn'); }
/** A likeness is drawn when its place comes into view, so that a long list costs no more than what is looked at. */
const due = new WeakMap(); let sight = null;
function want(el, key, draw) {
  if (kept.has(key)) return show(el, kept.get(key));
  if (!candid()) return;
  sight ??= new IntersectionObserver(places => { for (const { target, isIntersecting } of places) if (isIntersecting) { sight.unobserve(target); queue.push(due.get(target)); } if (queue.length) work(); }, { rootMargin: '60px' });
  due.set(el, { el, key, draw }); sight.observe(el);
}
/** Fills every place for a likeness under an element. Friends at Rome, `rome-0` and on, stand in no register of the town: they are senators, in the toga. */
export function paintFaces(root, w) {
  for (const el of root.querySelectorAll('[data-portrait]:not(.drawn)')) {
    const id = el.dataset.portrait, p = personOf(w, id);
    if (p) want(el, keyOf(w, p), () => likeness(w.seed, w, guiseOf(w, p)));
    else if (id.startsWith('rome-')) paintStranger(el, guise({ id, sex: 'm', age: 46 + 7 * id.slice(5), high: true }), w.seed, w);
  }
}
/** The likeness of somebody who is in nobody's register. */
export const paintStranger = (el, looks, seed, world = null) => want(el, `${seed}/${looks.id}`, () => likeness(seed, world, looks));
