// Within doors, drawn. interior-plan.js says what lies behind a door; this builds it and lets the player walk it.
//
// An interior is a small scene of its own, in metres, lit as a room is lit: the sun of the hour through the roof
// opening and the doors (roman-day.js, the same sun as the street's), the sky's light falling straight down into
// whatever is unroofed, the glow that comes in at a doorway, and after dark the hearth and the oil lamps. Rain
// falls through the compluvium into the basin. It takes the place of the street view's walker for as long as the
// player is inside (it answers to the same calls: look, key, update, draw, info), so the renderer, the strip and
// the sound need no second set of controls. Presentation only: it reads the world and never changes it.
import * as THREE from 'three';
import { walkable, standable, roomAt } from './interior-plan.js';
import { skyAt, phaseOfHourAngle, AFTERNOON } from './roman-day.js';
import { moonOf } from './moon.js';
import { facing } from './scene-walk.js';
import { skyColours } from './scene-air.js';
import { latitudeOf } from './scene-scale.js';
import { skyOf, clamp } from './scene-model.js';
import { localDay } from './local-weather.js';
import { sampleMap } from './portrait-mesh.js';
import { createFigures } from './interior-figures.js';
import { wearSurface, squared } from './forge.js';
import { waysOf } from './building-ways.js';
import { JARS, CLOTHS, mannersOf } from './local-life.js';

/** Eye height in metres, and the paces of a walk and a hurry indoors. */
const EYE = 1.56, WALK = 1.5, RUN = 2.7, TURN = 1.8;
const mix = (a, b, t) => a + (b - a) * t;

// ---- painted surfaces ------------------------------------------------------------------------------------------
// Every surface is painted once on a canvas when the door opens. A wall sheet is 4 m wide and 6 m high, so that the
// base, the main zone and the cornice of a decorated wall stand at their true heights.
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function sheet(w, h, paint, repeatX = true, repeatY = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); paint(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = repeatX ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.wrapT = repeatY ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = 4; return t;
}
function mottle(g, w, h, r, n, tones, alpha = .08, size = [20, 90]) {
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, s = size[0] + r() * (size[1] - size[0]); const grad = g.createRadialGradient(x, y, 0, x, y, s); grad.addColorStop(0, tones[Math.floor(r() * tones.length)]); grad.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = alpha * (.4 + r()); g.fillStyle = grad; g.fillRect(x - s, y - s, s * 2, s * 2); }
  g.globalAlpha = 1;
}
function grain(g, w, h, r, n, alpha = .06) { for (let i = 0; i < n; i++) { g.fillStyle = r() < .5 ? `rgba(0,0,0,${alpha * r()})` : `rgba(255,255,255,${alpha * r()})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } }
/** Soot under the ceiling and dirt at the foot: every room is darker at its top and its bottom edge. */
function age(g, w, h, top = .5, foot = .25) {
  let v = g.createLinearGradient(0, 0, 0, h * .45); v.addColorStop(0, `rgba(20,14,8,${top})`); v.addColorStop(1, 'rgba(20,14,8,0)'); g.fillStyle = v; g.fillRect(0, 0, w, h * .45);
  v = g.createLinearGradient(0, h, 0, h * .93); v.addColorStop(0, `rgba(30,22,14,${foot})`); v.addColorStop(1, 'rgba(30,22,14,0)'); g.fillStyle = v; g.fillRect(0, h * .9, w, h * .1);
}
const Y = (h, metres) => h - metres / 6 * h;   // a height above the floor, on a wall sheet
const WALLS = {
  // Limewash over a dark red base: the walls of a house before decoration in stucco reached Italy.
  plain(g, w, h, r) {
    g.fillStyle = '#e4dccb'; g.fillRect(0, 0, w, h); mottle(g, w, h, r, 60, ['#cfc4ad', '#f2ecdf', '#bdb199'], .1);
    g.fillStyle = '#6e241c'; g.fillRect(0, Y(h, 1.05), w, h); mottle(g, w, Y(h, 0) - Y(h, 1.05), r, 0, []);
    g.save(); g.translate(0, Y(h, 1.05)); mottle(g, w, h - Y(h, 1.05), r, 26, ['#4f1611', '#8a3628'], .16, [14, 60]); g.restore();
    g.fillStyle = '#2a1712'; g.fillRect(0, Y(h, 1.09), w, 3); grain(g, w, h, r, 2600); age(g, w, h);
  },
  // The First Style: stucco moulded and painted as courses of fine masonry.
  first(g, w, h, r) {
    g.fillStyle = '#ece6d8'; g.fillRect(0, 0, w, h); mottle(g, w, h, r, 40, ['#d8cfbb', '#f6f1e6'], .08);
    const block = (x, y0, bw, y1, fill) => { g.fillStyle = fill; g.fillRect(x, y0, bw, y1 - y0); g.save(); g.beginPath(); g.rect(x, y0, bw, y1 - y0); g.clip(); g.translate(x, y0); mottle(g, bw, y1 - y0, r, 5, ['rgba(255,255,255,.5)', 'rgba(0,0,0,.4)'], .12, [10, 50]); g.restore(); g.strokeStyle = 'rgba(255,255,255,.34)'; g.lineWidth = 2; g.strokeRect(x + 3, y0 + 3, bw - 6, y1 - y0 - 6); g.strokeStyle = 'rgba(0,0,0,.42)'; g.lineWidth = 1.5; g.strokeRect(x + .5, y0 + .5, bw - 1, y1 - y0 - 1); };
    block(0, Y(h, .38), w, Y(h, 0), '#c79a3e');
    const ortho = ['#1d1a1b', '#7a2418', '#1d1a1b', '#7a2418'];
    for (let i = 0; i < 4; i++) block(i * w / 4, Y(h, 1.72), w / 4, Y(h, .38), ortho[i]);
    g.fillStyle = '#f3eee2'; g.fillRect(0, Y(h, 1.82), w, Y(h, 1.72) - Y(h, 1.82)); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, Y(h, 1.72) - 2, w, 2);
    // Painted to pass for coloured stone: yellow Numidian, purple, green, alabaster.
    const veined = ['#bf9d55', '#6a3040', '#62755a', '#d6cbb4', '#84402f', '#c2a560', '#d6cbb4'];
    for (let row = 0; row < 3; row++) { const y1 = Y(h, 1.82 + row * .42), y0 = Y(h, 2.24 + row * .42), n = 5, off = row % 2 ? w / n / 2 : 0; for (let i = -1; i < n; i++) block(i * w / n + off, y0, w / n, y1, veined[(i + row * 3 + 7) % veined.length]); }
    // A moulded cornice with dentils closes the zone of blocks.
    const top = Y(h, 3.2); g.fillStyle = '#f6f2e8'; g.fillRect(0, top, w, Y(h, 3.08) - top); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, Y(h, 3.08) - 2, w, 3);
    for (let x = 0; x < w; x += 14) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, top + 5, 7, 8); }
    grain(g, w, h, r, 2200, .05); age(g, w, h, .45, .2);
  },
  // The Second Style: the wall painted away into columns on a podium, with panels of colour between.
  second(g, w, h, r) {
    g.fillStyle = '#e9e2d2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3b1512'; g.fillRect(0, Y(h, .95), w, h); g.fillStyle = '#7d5a2a'; g.fillRect(0, Y(h, 1.0), w, 5); g.fillStyle = '#1d0e0b'; g.fillRect(0, Y(h, .18), w, h);
    g.fillStyle = '#9c2a1c'; g.fillRect(0, Y(h, 3.1), w, Y(h, 1.0) - Y(h, 3.1)); mottle(g, w, h, r, 30, ['#b8402a', '#74170f'], .12);
    for (let i = 0; i < 2; i++) {
      const x = (i + .5) * w / 2, pw = w * .36; g.strokeStyle = '#d9b250'; g.lineWidth = 3; g.strokeRect(x - pw / 2, Y(h, 2.9), pw, Y(h, 1.2) - Y(h, 2.9)); g.strokeStyle = 'rgba(20,8,6,.6)'; g.lineWidth = 1; g.strokeRect(x - pw / 2 + 7, Y(h, 2.9) + 7, pw - 14, Y(h, 1.2) - Y(h, 2.9) - 14);
    }
    for (let i = 0; i < 2; i++) {
      const x = i * w / 2, cw = 26, grad = g.createLinearGradient(x - cw / 2, 0, x + cw / 2, 0); grad.addColorStop(0, '#8f8674'); grad.addColorStop(.35, '#f4efe3'); grad.addColorStop(1, '#a99f8b');
      for (const dx of [0, w]) { g.save(); g.translate(dx, 0); g.fillStyle = grad; g.fillRect(x - cw / 2, Y(h, 3.1), cw, Y(h, 1.0) - Y(h, 3.1)); g.fillStyle = '#efe8d8'; g.fillRect(x - cw / 2 - 6, Y(h, 3.22), cw + 12, 14); g.fillRect(x - cw / 2 - 4, Y(h, 1.0) - 10, cw + 8, 10); g.restore(); }
    }
    g.fillStyle = '#d8c8a2'; g.fillRect(0, Y(h, 3.42), w, Y(h, 3.22) - Y(h, 3.42)); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, Y(h, 3.22) - 2, w, 3);
    for (let x = 0; x < w; x += 22) { g.fillStyle = '#6a2a1c'; g.fillRect(x + 4, Y(h, 3.38), 12, 12); }
    grain(g, w, h, r, 2000, .05); age(g, w, h, .45, .2);
  },
  // Rough lime plaster over rubble, smoked by the hearth.
  rough(g, w, h, r) {
    g.fillStyle = '#cdbf9f'; g.fillRect(0, 0, w, h); mottle(g, w, h, r, 120, ['#a99a78', '#e2d8bd', '#8d7d5d', '#bfae87'], .16, [12, 70]);
    // Trowel strokes, and a few places where the coat has come away from the rubble behind it.
    g.lineWidth = 1; for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, a = (r() - .5) * .8; g.strokeStyle = r() < .5 ? 'rgba(255,248,225,.1)' : 'rgba(80,62,36,.1)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (14 + r() * 30), y + Math.sin(a) * 12); g.stroke(); }
    for (let i = 0; i < 4; i++) { const x = r() * w, y = h * .25 + r() * h * .6, s = 9 + r() * 16; g.fillStyle = 'rgba(120,108,88,.55)'; g.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, q = s * (.6 + r() * .6); k ? g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * .7) : g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q * .7); } g.fill(); } g.fillStyle = 'rgba(70,34,22,.5)'; g.fillRect(0, Y(h, .7), w, h); grain(g, w, h, r, 5000, .09); age(g, w, h, .7, .35);
  },
  // Daub on a frame of posts and woven rods.
  wattle(g, w, h, r) {
    g.fillStyle = '#9c8257'; g.fillRect(0, 0, w, h); mottle(g, w, h, r, 140, ['#7d6642', '#b59a6c', '#6a5535'], .2, [10, 60]);
    g.strokeStyle = 'rgba(60,44,24,.35)'; g.lineWidth = 1.2; for (let i = 0; i < 46; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - .5) * 30; y += r() * 26; g.lineTo(x, y); } g.stroke(); }
    for (let y = Y(h, 2.6); y < h; y += 11) { g.fillStyle = 'rgba(70,52,28,.16)'; g.fillRect(0, y, w, 3); }
    for (let i = 0; i < 3; i++) { const x = (i + .5) * w / 3; const grad = g.createLinearGradient(x - 9, 0, x + 9, 0); grad.addColorStop(0, '#2e2114'); grad.addColorStop(.5, '#5c4429'); grad.addColorStop(1, '#2a1d11'); g.fillStyle = grad; g.fillRect(x - 9, 0, 18, h); }
    grain(g, w, h, r, 5000, .1); age(g, w, h, .75, .4);
  },
  // A garden wall of rubble in mortar (opus incertum).
  garden(g, w, h, r) {
    g.fillStyle = '#a69a84'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const x = r() * w, y = r() * h, a = 4 + r() * 8, b = 3 + r() * 5, t = 128 + r() * 36; g.fillStyle = `rgb(${t + 16},${t + 8},${t - 10})`; g.beginPath(); const turn = (r() - .5) * .9; for (let k = 0; k < 6; k++) { const q = k / 6 * 6.283 + turn, m = .75 + r() * .4; k ? g.lineTo(x + Math.cos(q) * a * m, y + Math.sin(q) * b * m) : g.moveTo(x + Math.cos(q) * a * m, y + Math.sin(q) * b * m); } g.closePath(); g.fill(); g.strokeStyle = 'rgba(70,62,50,.3)'; g.lineWidth = .8; g.stroke(); }
    mottle(g, w, h, r, 30, ['#6f7a4e', '#58603c'], .12, [20, 80]); grain(g, w, h, r, 4000, .08); age(g, w, h, .1, .3);
  },
  // A granary's plaster washed with olive lees (Cato 92): dark, smooth and a little oily.
  lees(g, w, h, r) {
    g.fillStyle = '#8e7f5d'; g.fillRect(0, 0, w, h); mottle(g, w, h, r, 90, ['#6f6243', '#a39370', '#5d5237'], .16, [20, 90]);
    for (let i = 0; i < 40; i++) { const x = r() * w; g.fillStyle = `rgba(52,44,26,${.05 + r() * .09})`; g.fillRect(x, r() * h * .5, 2 + r() * 5, h); }
    grain(g, w, h, r, 3500, .07); age(g, w, h, .55, .3);
  }
};
const FLOORS = {
  earth(g, w, h, r) { g.fillStyle = '#7a6448'; g.fillRect(0, 0, w, h); mottle(g, w, h, r, 130, ['#5f4d36', '#96805f', '#6a563c'], .22, [10, 70]); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${150 + r() * 60},${135 + r() * 50},${110 + r() * 40},.5)`; g.beginPath(); g.ellipse(r() * w, r() * h, 1 + r() * 2.4, 1 + r() * 1.8, r() * 3, 0, 7); g.fill(); } grain(g, w, h, r, 6000, .1); },
  yard(g, w, h, r) { FLOORS.earth(g, w, h, r); g.strokeStyle = 'rgba(214,190,120,.5)'; g.lineWidth = 1; for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, a = r() * 6.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); g.stroke(); } },
  // Opus signinum: mortar reddened with crushed tile, set with rows of white stones in a lozenge net.
  signinum(g, w, h, r) {
    g.fillStyle = '#8a5340'; g.fillRect(0, 0, w, h); mottle(g, w, h, r, 90, ['#754131', '#9c6650', '#693a2b'], .2, [14, 80]);
    for (let i = 0; i < 2600; i++) { g.fillStyle = r() < .5 ? 'rgba(196,120,90,.5)' : 'rgba(70,34,24,.45)'; g.fillRect(r() * w, r() * h, 1.5 + r() * 2.5, 1.5 + r() * 2.5); }
    // White stones a thumb's width across, set in lines that cross to make lozenges about two feet wide.
    const n = 4, cell = w / n, per = 9; g.fillStyle = 'rgba(232,225,208,.82)';
    for (let c = 0; c < n; c++)for (let k = 0; k < n; k++)for (let i = 0; i < per; i++) { const f = i / per; for (const [x, y] of [[c + f / 2, k + .5 - f / 2], [c + .5 + f / 2, k + f / 2], [c + f / 2, k + .5 + f / 2], [c + .5 + f / 2, k + 1 - f / 2]]) g.fillRect(x * cell - 1.6, (y % n) * cell - 1.6, 3.2, 3.2); }
    grain(g, w, h, r, 3000, .06);
  },
  slabs(g, w, h, r) {
    g.fillStyle = '#9b9181'; g.fillRect(0, 0, w, h);
    const rows = 4, cols = 3; for (let j = 0; j < rows; j++)for (let i = -1; i < cols; i++) { const x = (i + (j % 2 ? .5 : 0)) * w / cols, y = j * h / rows, t = 134 + r() * 36; g.fillStyle = `rgb(${t + 8},${t},${t - 14})`; g.fillRect(x + 1, y + 1, w / cols - 2, h / rows - 2); }
    mottle(g, w, h, r, 70, ['#6f6656', '#c2b8a4'], .16, [10, 60]); g.strokeStyle = 'rgba(40,34,26,.55)'; g.lineWidth = 2;
    for (let j = 0; j <= rows; j++) { g.beginPath(); g.moveTo(0, j * h / rows); g.lineTo(w, j * h / rows); g.stroke(); for (let i = -1; i <= cols; i++) { const x = (i + (j % 2 ? .5 : 0)) * w / cols; g.beginPath(); g.moveTo(x, j * h / rows); g.lineTo(x, (j + 1) * h / rows); g.stroke(); } }
    grain(g, w, h, r, 4000, .08);
  },
  planks(g, w, h, r) {
    const n = 8; for (let i = 0; i < n; i++) { const t = 78 + r() * 34; g.fillStyle = `rgb(${t + 34},${t + 8},${t - 28})`; g.fillRect(i * w / n, 0, w / n, h); for (let k = 0; k < 46; k++) { g.strokeStyle = `rgba(40,24,10,${.05 + r() * .16})`; g.lineWidth = .8; const x = i * w / n + r() * w / n; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (r() - .5) * 7, h * .3, x + (r() - .5) * 7, h * .7, x + (r() - .5) * 4, h); g.stroke(); } g.fillStyle = 'rgba(20,12,6,.7)'; g.fillRect(i * w / n, 0, 2, h); }
    mottle(g, w, h, r, 30, ['#2a1a0c'], .12, [10, 50]);
  },
  garden(g, w, h, r) { g.fillStyle = '#4c5a2e'; g.fillRect(0, 0, w, h); mottle(g, w, h, r, 160, ['#3a4722', '#66773a', '#5a4a30', '#2f3a1c'], .28, [8, 50]); g.lineWidth = 1; for (let i = 0; i < 1500; i++) { const x = r() * w, y = r() * h; g.strokeStyle = `rgba(${90 + r() * 60},${120 + r() * 60},${50 + r() * 30},.55)`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 4, y - 3 - r() * 5); g.stroke(); } },
  thatch(g, w, h, r) { g.fillStyle = '#7d6a3c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const x = r() * w, y = r() * h; g.strokeStyle = `rgba(${130 + r() * 80},${105 + r() * 70},${45 + r() * 40},.6)`; g.lineWidth = .8 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 6, y + 16 + r() * 26); g.stroke(); } for (let y = 0; y < h; y += h / 6) { g.fillStyle = 'rgba(30,20,8,.5)'; g.fillRect(0, y, w, 5); } mottle(g, w, h, r, 40, ['#1c1408'], .3, [20, 90]); },
  street(g, w, h, r) { g.fillStyle = '#9a8a6c'; g.fillRect(0, 0, w, h); mottle(g, w, h, r, 120, ['#7c6d52', '#b6a685', '#6c5f48'], .22, [10, 80]); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${160 + r() * 50},${150 + r() * 45},${125 + r() * 40},.6)`; g.beginPath(); g.ellipse(r() * w, r() * h, 1 + r() * 3.2, 1 + r() * 2.4, r() * 3, 0, 7); g.fill(); } grain(g, w, h, r, 5000, .09); }
};
function fabric(g, w, h, r) { g.fillStyle = '#d9cfb8'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 3) { g.fillStyle = `rgba(90,70,40,${.08 + r() * .1})`; g.fillRect(x, 0, 1, h); } for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(255,250,235,${.06 + r() * .1})`; g.fillRect(0, y, w, 1); } for (const y of [h * .14, h * .2, h * .86]) { g.fillStyle = '#7d2a22'; g.fillRect(0, y, w, h * .025); } }

// ---- the kit ---------------------------------------------------------------------------------------------------
/** What stands in the forged surfaces' place for each material of the kit. */
const STUFF = { timber: 'wood', darkTimber: 'wood', paleTimber: 'wood', roofWood: 'wood', tufa: 'hewn', stone: 'hewn', lava: 'hewn', terracotta: 'clay', coarse: 'clay', clay: 'clay', wool: 'linen', red: 'linen', cloth: 'linen', sack: 'linen', bark: 'bark', soil: 'tilth', straw: 'thatch', thatch: 'thatch', papyrus: 'linen' };
const FLOORING = { earth: 'earth', yard: 'earth', slabs: 'stone', planks: 'wood', garden: 'grass', street: 'gravel', signinum: 'signinum', thatch: 'thatch' };
/**
 * `host` lends its forged surfaces where it has them: walls then keep their painting and gain the plaster's relief, and wood,
 * stone, clay and cloth are the street's own. Colours and jars follow the place (building-ways.js, local-life.js).
 */
function createKit(era, seed, host = null) {
  const forge = host?.materialSet?.forge?.value ? host.materialSet.forge : null, manners = mannersOf(host?.world), ways = waysOf(host?.world?.geography);
  const r = rng(seed * 2654435761 + 97), owned = [];
  const keep = x => { owned.push(x); return x; };
  const tex = (kind, paint, w = 512, h = 512, rx = true, ry = true) => keep(sheet(w, h, (g, W, H) => paint(g, W, H, r), rx, ry));
  const forged = (material, surface, more = {}) => forge && surface ? wearSurface(material, surface, forge, { unit: 1, ...more }) : material;
  const solid = (color, more = {}) => keep(new THREE.MeshStandardMaterial({ color, roughness: .9, metalness: 0, ...more }));
  // Share one close-grained board across furniture, structural posts and door leaves.
  const wood = tex('cedar', (g, w, h, r) => {
    g.fillStyle = '#e5c494'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 430; i++) {
      const x = r() * w;
      g.strokeStyle = r() < .5 ? '#5d361c42' : '#fff1cb66';
      g.lineWidth = .4 + r() ** 4 * 3;
      g.beginPath();
      for (let j = 0; j <= 64; j++) {
        const y = j / 64;
        g.lineTo(x + Math.sin(y * Math.PI * 4 + x * .02) * 4 +
          14 * Math.exp(-(((y - .42) * 10) ** 2)) * Math.sin(x * .06), y * h);
      }
      g.stroke();
    }
    grain(g, w, h, r, 7000);
    age(g, w, h, .16, .28);
  }, 256, 512);
  const kernels = tex('wheat', (g, w, h, r) => {
    g.fillStyle = '#92551e'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5600; i++) {
      const x = r()*w, y = r()*h, a = r()*Math.PI;
      g.fillStyle = ['#d49037','#efa945','#fdcd70','#e9b34e'][i%4];
      g.beginPath(); g.ellipse(x,y,7,3.4,a,0,7); g.fill();
      g.strokeStyle = '#6f3a1980'; g.stroke();
      g.beginPath(); g.moveTo(x,y); g.lineTo(x+6*Math.cos(a),y+6*Math.sin(a)); g.stroke();
    }
  });
  const plaster = keep(sampleMap(3,3)), metal = keep(sampleMap(2)), masonry = keep(sampleMap(5));
  // The house's own two colours, out of what is mixed in the place, with the line that parts them.
  const field = ways.walls[Math.floor(r() * ways.walls.length)], foot = ways.dados[Math.floor(r() * ways.dados.length)];
  const coat = (g, w, h, r) => {
    g.fillStyle = field; g.fillRect(0, 0, w, h); mottle(g, w, h, r, 90, ['#cfc4ad', '#f7f1e4', '#bdb199'], .1, [30, 160]);
    if (foot) { const top = Y(h, .95 + r() * .3); g.fillStyle = foot; g.fillRect(0, top, w, h); g.save(); g.beginPath(); g.rect(0, top, w, h - top); g.clip(); mottle(g, w, h, r, 60, ['#2a120c', '#d08a6a'], .1, [20, 90]); g.restore(); g.fillStyle = r() < .5 ? '#2a1712' : '#f3ead6'; g.fillRect(0, top - 6, w, 5); if (r() < .4) { g.fillStyle = foot; g.fillRect(0, top - 34, w, 7); } }
    grain(g, w, h, r, 5000); age(g, w, h);
  };
  const wallTex = {}, floorTex = {};
  const M = {
    wall(style) {
      const key = WALLS[style] ? style : 'plain';
      return wallTex[key] ??= keep(forge && (key === 'garden' || key === 'wattle')
        ? forged(new THREE.MeshStandardMaterial({ color: key === 'garden' ? '#d9d0bd' : '#e6d6bd', roughness: .95, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }), key === 'garden' ? 'rubble' : 'daub')
        : forged(new THREE.MeshStandardMaterial({ map: tex(key, key === 'plain' && forge ? coat : WALLS[key], forge ? 1024 : 512, forge ? 1536 : 768, true, false), bumpMap: plaster, bumpScale: .007, roughness: .95, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }), 'plaster', { painted: true }));
    },
    floor(kind) {
      const key = FLOORS[kind] ? kind : 'earth', ground = key === 'earth' || key === 'yard' ? ways.rock === 'cobble' && key === 'yard' ? 'cobble' : 'earth' : FLOORING[key];
      return floorTex[key] ??= keep(forge
        ? forged(new THREE.MeshStandardMaterial({ color: { earth: '#c9b290', yard: '#bfae8c', garden: '#8c9a6a', slabs: '#d8cfbd', planks: '#c9a57c' }[key] ?? '#ffffff', roughness: key === 'signinum' ? .55 : .95, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }), ground)
        : new THREE.MeshStandardMaterial({ map: tex(key, FLOORS[key]), roughness: key === 'signinum' ? .7 : .97, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }));
    },
    timber: solid('#926544', { map: wood, roughness: .85 }), darkTimber: solid('#33210f', { roughness: .9 }), paleTimber: solid('#d4ad80', { map: wood, roughness: .85 }),
    tufa: solid('#ccbda9', { map:masonry, side: THREE.DoubleSide }), stone: solid('#aba296',{map:plaster}), lava: solid('#4a4744'), terracotta: solid('#b5633d', { roughness: .8 }), coarse: solid('#a8713f'),
    gloss: solid('#191716', { roughness: .32, metalness: .1 }), bronze: solid('#ebcd91', { map:metal, roughness: .46, metalness: .62 }), iron: solid('#3b3a3c', { roughness: .6, metalness: .6 }),
    wool: solid('#e4dccb', { roughness: 1 }), red: solid('#7d2a22', { roughness: 1 }), straw: solid('#bfa35a', { roughness: 1 }), grainHeap: solid('#ffffff', { map: kernels, bumpMap: kernels, bumpScale: .015, roughness: 1 }), sack: solid('#d7ba88', { map: tex('sacking', fabric, 256, 256), roughness: 1 }),
    leaf: solid('#4f7a34', { roughness: 1, side: THREE.DoubleSide }), darkLeaf: solid('#34562a', { roughness: 1 }), soil: solid('#4a3a26', { roughness: 1 }), bark: solid('#6b5a48', { roughness: 1 }),
    wax: solid('#2a2018', { roughness: .5 }), papyrus: solid('#d8c79a'), clay: solid('#8b8378', { roughness: .95 }), paint: solid('#c8a24a', { roughness: .8 }), skin: solid('#c98b5f', { roughness: .8 }),
    ember: keep(new THREE.MeshStandardMaterial({ color: '#2a0d04', emissive: '#ff6a1c', emissiveIntensity: 2.2, roughness: 1 })), ash: solid('#5c5852', { roughness: 1 }),
    flame: keep(new THREE.MeshBasicMaterial({ color: '#ffb44a', transparent: true, opacity: .9, depthWrite: false })),
    water: keep(new THREE.MeshStandardMaterial({ color: '#1f3b3a', roughness: .08, metalness: .35, transparent: true, opacity: .86 })),
    dark: keep(new THREE.MeshBasicMaterial({ color: '#050404' })),
    slit: keep(new THREE.MeshBasicMaterial({ color: '#ffffff' })),
    cloth: keep(new THREE.MeshStandardMaterial({ map: tex('fabric', fabric, 256, 256), roughness: 1, side: THREE.DoubleSide })),
    roofWood: keep(new THREE.MeshStandardMaterial({ map: tex('planks', FLOORS.planks), color: '#8a7a6a', roughness: .95, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide })),
    thatch: keep(new THREE.MeshStandardMaterial({ map: tex('thatch', FLOORS.thatch), roughness: 1, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }))
  };
  if (forge) {
    // Timber and stone bring their own colour; the kit's tints only tell one wood or one clay from another.
    const tints = { timber: '#e0b98e', darkTimber: '#6b4a30', paleTimber: '#f0d8b0', roofWood: '#8f7a64', tufa: '#e2d4bb', stone: '#cfc6b6', lava: '#6a6662', terracotta: '#c9764a', coarse: '#b98858', clay: '#a59a8a', wool: '#efe6d2', cloth: '#ffffff', sack: '#d9c49a', bark: '#ffffff', soil: '#9a8262', straw: '#e6d29a', thatch: '#cdb884', papyrus: '#e8dab2' };
    tints.red = CLOTHS[manners.culture].flat()[Math.floor(r() * CLOTHS[manners.culture].flat().length)]; if (tints.red === '#ffffff') tints.red = '#a04a39';
    for (const [name, surface] of Object.entries(STUFF)) { M[name].color.set(tints[name] ?? '#ffffff'); forged(M[name], surface, { relief: surface === 'wood' ? .55 : 1 }); }
  }
  const smooth = forge ? 1.8 : 1, bushy = forge ? host.geometries?.bush : null, local = manners.jars;
  const geo = g => keep(g);
  const mesh = (g, m, x = 0, y = 0, z = 0, shadow = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; return o; };
  const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const g = geo(new THREE.BoxGeometry(w, h, d)); if (forge) squared(g, w, h, d); return mesh(g, m, x, y + h / 2, z); };
  const cyl = (rt, rb, h, m, x = 0, y = 0, z = 0, seg = 14) => mesh(geo(new THREE.CylinderGeometry(rt, rb, h, Math.round(seg * smooth))), m, x, y + h / 2, z);
  const lathe = (pts, m, seg = 18) => mesh(geo(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), Math.round(seg * smooth))), m);
  const ball = (rad, m, x, y, z, sy = 1) => { const leafy = bushy && (m === M.leaf || m === M.darkLeaf) && rad > .08, o = mesh(leafy ? bushy : geo(new THREE.SphereGeometry(rad, Math.round(12 * smooth), Math.round(9 * smooth))), m, x, y, z); if (leafy) o.scale.set(rad, rad * sy, rad); else o.scale.y = sy; return o; };
  const group = (...kids) => { const g = new THREE.Group(); for (const k of kids) if (k) g.add(k); return g; };
  // Jars, by their profiles. The Greco-Italic amphora is squat and top-shaped; the Dressel 1 that follows it about 140 BCE is tall and heavy.
  const PROFILE = {
    grecoitalic: [[0, 0], [.035, .02], [.05, .12], [.14, .34], [.165, .5], [.15, .62], [.07, .72], [.055, .86], [.075, .9], [.075, .93], [.05, .93]],
    dressel: [[0, 0], [.035, .03], [.05, .16], [.125, .36], [.14, .66], [.12, .8], [.062, .9], [.055, 1.08], [.078, 1.12], [.078, 1.17], [.052, 1.17]],
    dolium: [[0, 0], [.22, .02], [.42, .28], [.5, .58], [.44, .86], [.3, .98], [.3, 1.04], [.36, 1.06], [.36, 1.1], [.26, 1.1]],
    urna: [[0, 0], [.1, .01], [.2, .14], [.22, .3], [.14, .42], [.1, .5], [.14, .54], [.1, .54]],
    bowl: [[0, 0], [.035, .005], [.04, .02], [.085, .05], [.09, .06], [.08, .055]],
    cup: [[0, 0], [.03, .005], [.03, .02], [.05, .07], [.052, .08], [.045, .075]],
    jug: [[0, 0], [.05, .01], [.085, .08], [.08, .16], [.04, .22], [.035, .28], [.05, .3], [.04, .3]],
    cauldron: [[0, 0], [.14, .02], [.24, .12], [.25, .22], [.22, .27], [.24, .28]],
    puteal: [[.3, 0], [.36, 0], [.38, .06], [.33, .12], [.33, .56], [.39, .62], [.39, .7], [.29, .7], [.29, 0]],
    mortar: [[0, 0], [.16, 0], [.2, .1], [.22, .34], [.17, .34], [.12, .12], [0, .1]],
    basket: [[0, 0], [.13, 0], [.19, .26], [.2, .28], [.17, .28], [.12, .03], [0, .03]],
    stand: [[.1, 0], [.11, .02], [.03, .06], [.02, .5], [.03, .9], [.02, 1.2], [.07, 1.24], [.07, 1.26], [0, 1.26]],
    burner: [[.12, 0], [.13, .03], [.04, .08], [.03, .6], [.06, .7], [.11, .78], [.12, .82], [.1, .82], [0, .78]]
  };
  const jar = (name, m) => lathe(PROFILE[name], m);
  const handles = (o, y0, y1, rad, m) => { for (const s of [-1, 1]) { const h = mesh(geo(new THREE.TorusGeometry((y1 - y0) / 2, .012, 5, 10, Math.PI)), m, s * rad, (y0 + y1) / 2, 0); h.rotation.z = -s * Math.PI / 2; o.add(h); } return o; };
  const flame = (x, y, z, size = .05) => { const f = mesh(geo(new THREE.ConeGeometry(size * .5, size * 2, 6)), M.flame, x, y + size, z, false); f.userData.flame = true; return f; };
  return { r, M, local, forged: !!forge, mesh, box, cyl, lathe, ball, group, jar, handles, flame, geo, keep, dispose() { for (const x of owned) x.dispose?.(); } };
}

/** Somebody under a blanket: the head on the bolster and the length of him. */
function sleeper({ M, ball }, x, y, z, size) {
  const head = ball(.1 * size, M.darkTimber, x, y + .1, z), body = ball(.17 * size, M.wool, x + .62 * size, y, z, .8), feet = ball(.12 * size, M.wool, x + 1.12 * size, y - .01, z, .8); body.scale.x = 3; feet.scale.x = 2.1; return [head, body, feet];
}
/** Furniture and stores, by type. Each returns a group standing on the floor at the origin, facing +z. */
function furnish(kit, p, era) {
  const { M, box, cyl, ball, group, jar, handles, flame, mesh, geo, r } = kit;
  switch (p.type) {
    case 'puteal': return group(kit.lathe([[.3, 0], [.36, 0], [.38, .06], [.33, .12], [.33, .56], [.39, .62], [.39, .7], [.29, .7], [.29, 0]], M.tufa), cyl(.29, .29, .02, M.dark, 0, .4, 0));
    case 'cartibulum': { const g = group(box(1.5, .09, .72, M.tufa, 0, .78, 0), box(.16, .78, .5, M.tufa, -.5, 0, 0), box(.16, .78, .5, M.tufa, .5, 0, 0)); const a = jar('jug', M.bronze); a.position.set(-.4, .87, 0); const b = jar('cauldron', M.bronze); b.scale.setScalar(.7); b.position.set(.15, .87, .05); const c = jar('bowl', M.bronze); c.scale.setScalar(1.6); c.position.set(.55, .87, -.1); g.add(a, b, c); return g; }
    case 'arca': { const g = group(box(1.1, .62, .62, M.darkTimber, 0, .06, 0), box(1.16, .06, .68, M.stone, 0, 0, 0)); for (const x of [-.42, 0, .42]) g.add(box(.05, .64, .64, M.iron, x, .05, 0)); g.add(box(1.12, .04, .64, M.iron, 0, .36, 0), box(.1, .12, .03, M.bronze, 0, .34, .32)); for (let i = 0; i < 10; i++) g.add(cyl(.018, .018, .012, M.bronze, -.45 + i * .1, .58, .315)); return g; }
    case 'chest': { const g = group(box(.9, .46, .46, M.timber, 0, .05, 0), box(.94, .05, .5, M.darkTimber, 0, .5, 0)); for (const x of [-.36, .36]) g.add(box(.04, .5, .48, M.iron, x, .04, 0)); return g; }
    case 'loom': {
      const w = p.small ? 1.1 : 1.5, h = p.small ? 1.7 : 2, g = group(cyl(.035, .04, h, M.timber, -w / 2, 0, 0), cyl(.035, .04, h, M.timber, w / 2, 0, 0)); const beam = cyl(.035, .035, w + .2, M.timber, 0, h - .05, 0); beam.rotation.z = Math.PI / 2; beam.position.y = h - .05; g.add(beam); g.rotation.x = -.14;
      const cloth = mesh(geo(new THREE.PlaneGeometry(w - .14, h * .42)), M.cloth, 0, h - .1 - h * .21, .02, false); g.add(cloth);
      for (let i = 0; i < 22; i++) { const x = -w / 2 + .1 + i * (w - .2) / 21; const thread = cyl(.004, .004, h * .44, M.wool, x, h * .12, .02, 4); g.add(thread); if (i % 2 === 0) { const wt = mesh(geo(new THREE.CylinderGeometry(.022, .034, .075, 6)), M.terracotta, x, h * .1, .03); g.add(wt); } }
      const rod = cyl(.014, .014, w, M.paleTimber, 0, h * .5, .05); rod.rotation.z = Math.PI / 2; rod.position.y = h * .5; g.add(rod); return group(g);
    }
    case 'woolbasket': { const g = group(jar('basket', M.straw)); g.add(ball(.15, M.wool, 0, .27, 0, .6)); const d = cyl(.008, .008, .5, M.paleTimber, .16, .1, .05); d.rotation.z = .5; g.add(d, ball(.045, M.wool, .28, .52, .05)); return g; }
    case 'pallet': {
      if (p.rolled) { const roll = cyl(.17, .17, .8, M.sack, 0, 0, 0, 12); roll.rotation.z = Math.PI / 2; roll.position.y = .17; const tie = [-.22, .22].map(x => { const t = mesh(geo(new THREE.TorusGeometry(.175, .012, 5, 14)), M.straw, x, .17, 0); t.rotation.y = Math.PI / 2; return t; }); return group(roll, ...tie, box(.5, .07, .36, M.wool, 0, .32, 0)); }
      const g = group(box(1.35, .1, 1, M.sack, 0, 0, 0)); for (let i = 0; i < p.asleep; i++) g.add(...sleeper(kit, -.5, .16, (i - (p.asleep - 1) / 2) * .3, .66)); return g;
    }
    case 'pegs': {
      const g = group(box(1.3, .07, .04, M.timber, 0, 1.66, .02)); for (const [i, x] of [-.48, -.12, .26, .5].entries()) { const peg = cyl(.012, .015, .12, M.timber, x, 1.66, .08, 6); peg.rotation.x = 1.2; g.add(peg); if (i === 3) { g.add(box(.2, .26, .07, M.sack, x, 1.34, .08)); continue; } if (i === 2) { if (p.hats) { const hat = kit.lathe([[.2, 0], [.19, .012], [.09, .03], [.08, .1], [0, .12]], M.straw, 16); hat.rotation.x = Math.PI / 2 - .2; hat.position.set(x, 1.62, .1); g.add(hat); } continue; } const cloak = kit.lathe([[.05, .92], [.1, .8], [.13, .4], [.17, .02], [.16, 0]], i ? M.red : M.wool, 9); cloak.scale.z = .45; cloak.position.set(x, .76, .1); g.add(cloak); }
      return g;
    }
    case 'tools': {
      const g = group(); for (const [i, kind] of p.list.entries()) {
        const x = (i - (p.list.length - 1) / 2) * .26, long = kind === 'sickle' || kind === 'axe' ? .75 : kind === 'basket' ? 0 : 1.45;
        if (!long) { const b = jar('basket', M.straw); b.scale.setScalar(1.35); b.position.set(x, 0, .18); g.add(b); continue; }
        const t = group(cyl(.016, .018, long, M.paleTimber, 0, 0, 0, 7)); if (kind === 'spade') t.add(box(.17, .27, .018, M.iron, 0, -.1, 0)); else if (kind === 'hoe') { const b = box(.13, .2, .016, M.iron, 0, long - .04, .09); b.rotation.x = 1.15; t.add(b); } else if (kind === 'rake') { t.add(box(.42, .03, .03, M.timber, 0, long, 0)); for (let k = 0; k < 6; k++) t.add(cyl(.006, .008, .1, M.timber, -.18 + k * .072, long - .1, 0, 5)); } else if (kind === 'axe') t.add(box(.14, .09, .03, M.iron, .07, long - .1, 0)); else { const b = mesh(geo(new THREE.TorusGeometry(.13, .009, 5, 16, 3.7)), M.iron, .1, long + .06, 0); b.rotation.z = -.9; t.add(b); }
        t.position.set(x, .02, .24); t.rotation.x = -.15; g.add(t);
      } return g;
    }
    case 'washing': {
      const g = group(...[-1, 1].map(s => cyl(.03, .035, 1.95, M.paleTimber, s * p.w / 2, 0, 0, 7))), cord = cyl(.006, .006, p.w, M.straw, 0, 0, 0, 5); cord.rotation.z = Math.PI / 2; cord.position.y = 1.84; g.add(cord);
      for (let i = 0; i < p.n; i++) { const w = .42 + r() * .4, h = .55 + r() * .5, sheet = geo(new THREE.BoxGeometry(w, h, .012, 6, 8, 1)), v = sheet.attributes.position; for (let k = 0; k < v.count; k++) { const down = .5 - v.getY(k) / h; v.setZ(k, v.getZ(k) + .035 * down * Math.sin(v.getX(k) * 17 + i) + .05 * down * down); } sheet.computeVertexNormals(); g.add(mesh(sheet, i % 3 === 1 ? M.red : M.wool, (i + .5) / p.n * (p.w - .5) - (p.w - .5) / 2, 1.83 - h / 2, .012)); }
      const tub = kit.lathe([[0, .03], [.27, .03], [.3, .3], [.33, .3], [.3, 0], [0, 0]], M.timber, 16); tub.position.set(p.w / 2 - .45, 0, .5); g.add(tub, cyl(.27, .27, .01, M.water, p.w / 2 - .45, .24, .5, 16)); return g;
    }
    case 'cradle': {
      const g = group(box(.72, .04, .36, M.timber, 0, .13, 0)); for (const s of [-1, 1]) { g.add(box(.72, .2, .03, M.timber, 0, .15, s * .18), box(.03, .24, .36, M.timber, s * .36, .15, 0)); const rocker = mesh(geo(new THREE.TorusGeometry(.42, .018, 5, 14, 1.1)), M.timber, s * .27, .43, 0); rocker.rotation.set(0, Math.PI / 2, 0); rocker.rotation.z = -Math.PI / 2 - .55; g.add(rocker); }
      const baby = ball(.11, M.wool, .05, .27, 0, .8); baby.scale.x = 2.2; g.add(baby, ball(.065, M.skin, -.23, .29, 0)); for (const x of [-.06, .08, .2]) { const band = mesh(geo(new THREE.TorusGeometry(.1, .008, 4, 12)), M.red, x, .27, 0); band.rotation.y = Math.PI / 2; g.add(band); } return g;
    }
    case 'toys': {
      const g = group(); for (let i = 0; i < 9; i++) g.add(ball(.017, M.bark, (r() - .5) * .5, .016, (r() - .5) * .34)); for (let i = 0; i < 4; i++) g.add(box(.03, .014, .016, M.wool, -.2 + r() * .3, 0, r() * .2)); g.add(ball(.022, M.bark, -.02, .044, 0));
      const horse = group(box(.13, .05, .045, M.terracotta, 0, .075, 0), box(.035, .09, .035, M.terracotta, .06, .1, 0), box(.07, .032, .03, M.terracotta, .085, .17, 0)); for (const x of [-.045, .045]) for (const z of [-.035, .035]) { const wheel = cyl(.03, .03, .012, M.terracotta, 0, 0, 0, 10); wheel.rotation.x = Math.PI / 2; wheel.position.set(x, .03, z); horse.add(wheel); } horse.position.set(.24, 0, .06); horse.rotation.y = .7; g.add(horse); return g;
    }
    case 'lectus': case 'bed': {
      const fine = p.type === 'lectus', w = fine ? 2 : 1.8, d = fine ? 1.05 : 1.1, g = group(box(w, .08, d, fine ? M.darkTimber : M.paleTimber, 0, .42, 0));
      for (const [x, z] of [[-w / 2 + .06, -d / 2 + .06], [w / 2 - .06, -d / 2 + .06], [-w / 2 + .06, d / 2 - .06], [w / 2 - .06, d / 2 - .06]]) g.add(fine ? kit.lathe([[0, 0], [.05, 0], [.03, .08], [.055, .16], [.025, .26], [.05, .36], [.04, .42], [0, .42]], M.bronze, 10).translateX(x).translateZ(z) : cyl(.035, .035, .42, M.paleTimber, x, 0, z, 6));
      g.add(box(w - .06, .12, d - .06, fine ? M.red : M.sack, 0, .5, 0)); const bolster = cyl(.11, .11, d - .12, fine ? M.wool : M.sack, -w / 2 + .2, .62, 0, 10); bolster.rotation.x = Math.PI / 2; bolster.position.y = .68; g.add(bolster);
      if (p.asleep) for (let i = 0; i < p.asleep; i++) g.add(...sleeper(kit, -w / 2 + .3, .66, (i - (p.asleep - 1) / 2) * .46, 1));
      if (fine) { const head = box(.06, .32, d, M.darkTimber, -w / 2 + .03, .5, 0); g.add(head, box(w * .6, .02, d - .04, M.wool, .2, .625, 0)); } else g.add(box(w * .55, .04, d - .1, M.wool, .25, .62, 0));
      return g;
    }
    case 'bench': return group(...[-.124,0,.124].map(z=>box(1.6,.06,.117,M.timber,0,.42,z)),box(1.36,.08,.055,M.timber,0,.22,0), box(.07, .42, .32, M.timber, -.66, 0, 0), box(.07, .42, .32, M.timber, .66, 0, 0));
    case 'stool': return group(box(.38, .05, .38, M.timber, 0, .4, 0), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => cyl(.022, .028, .4, M.timber, a * .15, 0, b * .15, 6)));
    case 'chair': { const g = group(box(.46, .05, .4, M.red, 0, .46, 0)); for (const s of [-1, 1]) for (const t of [-1, 1]) { const leg = cyl(.02, .02, .56, M.bronze, s * .2, 0, 0, 6); leg.rotation.x = t * .62; leg.position.set(s * .2, .23, 0); g.add(leg); } return g; }
    case 'table': {
      const g = group(box(1.2, .05, .7, M.timber, 0, .74, 0), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => cyl(.03, .035, .74, M.timber, a * .52, 0, b * .28, 6)));
      if (p.tablets) { for (let i = 0; i < 3; i++) { const t = box(.2, .016, .14, M.paleTimber, -.3 + i * .08, .79 + i * .018, -.05 + i * .03); t.rotation.y = i * .25; g.add(t); } const open = box(.2, .012, .28, M.paleTimber, .2, .79, 0); g.add(open, box(.17, .004, .11, M.wax, .2, .803, -.065), box(.17, .004, .11, M.wax, .2, .803, .065)); const stilus = cyl(.004, .002, .13, M.bronze, .38, .795, .05, 5); stilus.rotation.z = Math.PI / 2; stilus.position.y = .8; g.add(stilus); }
      if (p.bowls) { for (const [x, z] of [[-.3, .1], [.1, -.12], [.35, .15]]) { const b = jar('bowl', M.gloss); b.scale.setScalar(1.3); b.position.set(x, .79, z); g.add(b); } const j = handles(jar('jug', M.gloss), .12, .28, .06, M.gloss); j.position.set(-.05, .79, .2); g.add(j, cyl(.03, .025, .03, M.coarse, .42, .79, -.2, 8)); }
      if (p.game) { g.add(box(.4, .012, .3, M.paleTimber, 0, .79, 0)); for (let i = 0; i < 4; i++) g.add(box(.022, .014, .014, M.wool, -.08 + r() * .3, .802, -.1 + r() * .22)); for (let i = 0; i < 2; i++) { const c = jar('cup', M.gloss); c.position.set(-.42 + i * .84, .79, .2 - i * .35); g.add(c); } }
      return g;
    }
    case 'scrolls': { const g = group(box(.9, .04, .3, M.timber, 0, 1.2, 0), box(.9, .04, .3, M.timber, 0, .75, 0), box(.04, 1.5, .3, M.timber, -.45, 0, 0), box(.04, 1.5, .3, M.timber, .45, 0, 0)); for (let j = 0; j < 2; j++)for (let i = 0; i < 6; i++) { if (j ? i % 3 === 2 : false) continue; const t = box(.035, .22 + r() * .05, .17, j ? M.paleTimber : M.papyrus, -.36 + i * .14, j ? 1.24 : .79, 0); t.rotation.z = (r() - .5) * .2; g.add(t); } const c = cyl(.14, .14, .3, M.red, 0, 0, .05, 12); g.add(c); for (let i = 0; i < 5; i++) { const s = cyl(.025, .025, .36, M.papyrus, Math.cos(i * 1.26) * .07, .02, .05 + Math.sin(i * 1.26) * .07, 6); g.add(s); } return g; }
    case 'lampstand': { const g = group(kit.lathe([[.1, 0], [.11, .02], [.03, .06], [.02, .5], [.03, .9], [.02, 1.2], [.07, 1.24], [.07, 1.26], [0, 1.26]], M.bronze, 12)); for (const a of [0, 2.1, 4.2]) { const l = jar('bowl', M.gloss); l.scale.setScalar(.75); l.position.set(Math.cos(a) * .04, 1.27, Math.sin(a) * .04); g.add(l); } g.add(flame(0, 1.31, 0, .035)); g.userData.lightAt = 1.4; return g; }
    case 'lamp': { const y = p.high ?? .8, l = jar('bowl', M.gloss); l.scale.set(.8, .7, .8); l.position.y = y; const g = group(l, flame(.05, y + .03, 0, .028)); g.userData.lightAt = y + .12; return g; }
    case 'thymiaterion': { const g = group(kit.lathe([[.12, 0], [.13, .03], [.04, .08], [.03, .6], [.06, .7], [.11, .78], [.12, .82], [.1, .82], [0, .78]], M.bronze, 12), cyl(.09, .09, .02, M.ember, 0, .8, 0, 10)); g.userData.lightAt = .95; g.userData.smoke = .85; return g; }
    case 'figtree': { const g = group(cyl(.07, .11, 1.5, M.bark, 0, 0, 0, 7)); for (let i = 0; i < 5; i++) { const a = i * 1.26 + .4, b = cyl(.03, .05, 1.1, M.bark, 0, 0, 0, 5); b.position.set(Math.cos(a) * .3, 1.75, Math.sin(a) * .3); b.rotation.z = -Math.cos(a) * .7; b.rotation.x = Math.sin(a) * .7; g.add(b); g.add(ball(.62 + r() * .2, i % 2 ? M.leaf : M.darkLeaf, Math.cos(a) * .75, 2.25 + r() * .5, Math.sin(a) * .75, .72)); } g.add(ball(.8, M.leaf, 0, 2.8, 0, .7)); return g; }
    case 'beds': { const g = group(), w = p.w ?? 3, d = p.d ?? 2, rows = Math.max(2, Math.round(d / .75)); for (let j = 0; j < rows; j++) { const z = -d / 2 + (j + .5) * d / rows; const bed = box(w, .12, d / rows * .62, M.soil, 0, 0, z); bed.castShadow = false; g.add(bed); const n = Math.round(w / .42); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + .5) * w / n, kind = j % 3; if (kind === 0) g.add(ball(.15, M.leaf, x, .2, z, .8)); else if (kind === 1) { for (let k = 0; k < 3; k++) { const leaf = cyl(.004, .014, .34, M.darkLeaf, x + (k - 1) * .04, .1, z, 4); leaf.rotation.z = (k - 1) * .25; g.add(leaf); } } else g.add(ball(.1, M.darkLeaf, x, .17, z, 1.25)); } } return g; }
    case 'dolium': { const g = group(jar('dolium', M.coarse)); if (p.small) g.scale.setScalar(.72); if (p.fallen) { g.rotation.z = 1.45; g.position.y = .34; return group(g); } g.add(cyl(.3, .3, .03, M.timber, 0, 1.1, 0, 14)); return g; }
    case 'amphora': if (M.wall && kit.forged) { const make = kit.local[Math.floor(r() * kit.local.length)], squat = make === 'storage' || make === 'water', k = squat ? .72 : 1.02, g = kit.lathe(JARS[make].map(([a, b]) => [a * k, b * k]), M.terracotta, 22); if (!squat) handles(g, .74 * k, .97 * k, .075 * k, M.terracotta); if (p.lean) g.rotation.x = -.2; return group(g); }
    // falls through to the plain jar
    { const tall = era.amphora === 'dressel', g = handles(jar(tall ? 'dressel' : 'grecoitalic', M.terracotta), tall ? .88 : .7, tall ? 1.12 : .9, .07, M.terracotta); if (p.lean) { g.rotation.x = -.2; g.position.y = .01; } return group(g); }
    case 'waterjar': return group(handles(jar('urna', M.coarse), .3, .5, .15, M.coarse), jar('cup', M.coarse).translateX(.3));
    case 'quern': { const g = group(cyl(.24, .26, .12, M.lava, 0, .1, 0), cyl(.23, .23, .12, M.lava, 0, .23, 0), box(.5, .1, .5, M.timber, 0, 0, 0)); const h = cyl(.014, .014, .22, M.timber, .19, .35, 0, 5); g.add(h, ball(.06, M.grainHeap, 0, .345, 0, .5)); return g; }
    case 'saddlequern': { const g = group(kit.lathe([[0, 0], [.16, 0], [.2, .1], [.22, .34], [.17, .34], [.12, .12], [0, .1]], M.tufa, 12)); const pestle = cyl(.03, .045, .7, M.paleTimber, .06, .1, 0, 7); pestle.rotation.z = -.22; g.add(pestle); const slab = box(.5, .09, .3, M.lava, .55, 0, .1); slab.rotation.z = .08; g.add(slab); const rub = cyl(.06, .06, .3, M.lava, .5, .11, .1, 8); rub.rotation.x = Math.PI / 2; rub.position.y = .16; g.add(rub); return g; }
    case 'sacks': {
      const g = group();
      // Keep the empty folded sacks visible when the last grain is gone.
      if (p.n === 0) for (let i=0;i<3;i++) {
        const folded = box(.46,.036,.34,M.sack,0,i*.036,0);
        folded.rotation.y=i*.16;
        g.add(folded);
      }
      for (let i = 0; i < (p.n ?? 3); i++) {
        const bag = kit.lathe([[.13,0],[.21,.04],[.235,.19],[.19,.33],[.048,.41],[.09,.49],[.01,.46]], M.sack);
        bag.add(cyl(.052,.06,.035,M.timber,0,.39,0));
        bag.position.set((i%3-1)*.44, Math.floor(i/3)*.38, (i%2)*.22-.1);
        bag.rotation.z = (r()-.5)*.24;
        g.add(bag);
      }
      return g;
    }
    case 'hearth': {
      const g = group(p.low ? cyl(.46, .5, .12, M.stone, 0, 0, 0, 10) : box(1, .34, .78, M.tufa, 0, 0, 0)); const top = p.low ? .12 : .34;
      g.add(cyl(.3, .32, .03, M.ash, 0, top, 0, 12));
      if (p.lit) { g.add(cyl(.2, .22, .03, M.ember, 0, top + .02, 0, 10)); for (let i = 0; i < 3; i++) { const log = cyl(.035, .04, .42, M.darkTimber, 0, top + .04, 0, 6); log.rotation.z = Math.PI / 2 - .25; log.rotation.y = i * 2.1; log.position.y = top + .08; g.add(log); } g.add(flame(0, top + .06, 0, .12), flame(.08, top + .05, .05, .08), flame(-.07, top + .05, -.04, .07)); g.userData.lightAt = top + .3; g.userData.fire = true; g.userData.smoke = top + .3; }
      // The Lar's garland lies on the hearth; in a house of standing a small bronze of the Lar stands beside it.
      if (p.garland) { const ring = mesh(geo(new THREE.TorusGeometry(.1, .022, 5, 14)), M.leaf, p.low ? .34 : .36, top + .02, p.low ? .2 : -.24); ring.rotation.x = Math.PI / 2; g.add(ring); if (!p.low) { const lar = cyl(.025, .04, .16, M.bronze, -.36, top, -.26, 8); g.add(lar, ball(.026, M.bronze, -.36, top + .185, -.26)); } }
      return g;
    }
    case 'shrine': { const g = group(box(.7, .08, .3, M.tufa, 0, 1.05, .15), box(.7, .5, .04, M.wall('plain'), 0, 1.13, .02)); const ped = mesh(geo(new THREE.ConeGeometry(.42, .2, 4)), M.tufa, 0, 1.73, .1); ped.rotation.y = Math.PI / 4; ped.scale.z = .3; g.add(ped); for (const x of [-.18, .18]) g.add(cyl(.025, .04, .2, M.bronze, x, 1.13, .16, 8), ball(.028, M.bronze, x, 1.36, .16)); const l = jar('bowl', M.gloss); l.scale.setScalar(.7); l.position.set(0, 1.13, .2); g.add(l, flame(0, 1.16, .2, .025)); const ring = mesh(geo(new THREE.TorusGeometry(.2, .025, 5, 14, Math.PI)), M.leaf, 0, 1.6, .05); ring.rotation.z = Math.PI; g.add(ring); g.userData.lightAt = 1.3; return g; }
    case 'arms': { const g = group(); const sh = mesh(geo(new THREE.CylinderGeometry(.34, .34, 1.15, 14, 1, true, -.9, 1.8)), M.red, 0, 1.25, -.26); sh.material = M.red; sh.rotation.y = Math.PI; g.add(sh, box(.04, 1.1, .03, M.paleTimber, 0, .7, .09), ball(.09, M.iron, 0, 1.25, .1, 1)); const spear = cyl(.012, .012, 2.1, M.paleTimber, .42, .1, .04, 5); spear.rotation.z = .06; g.add(spear); const tip = mesh(geo(new THREE.ConeGeometry(.025, .22, 5)), M.iron, .36, 2.3, .04); g.add(tip); return g; }
    case 'cauldron': { const g = group(); for (const a of [0, 2.1, 4.2]) { const leg = cyl(.012, .012, .52, M.iron, Math.cos(a) * .2, .1, Math.sin(a) * .2, 4); leg.rotation.z = Math.cos(a) * .2; leg.rotation.x = -Math.sin(a) * .2; g.add(leg); } const pot = jar('cauldron', M.bronze); pot.position.y = .44; g.add(pot); return g; }
    case 'testum': return group(kit.lathe([[.3, 0], [.31, .02], [.26, .14], [.12, .22], [.03, .24], [.03, .29], [0, .29]], M.coarse, 14), box(.7, .06, .7, M.stone, 0, -.03, 0));
    case 'workbench': {
      const g = group(box(1.7, .07, .7, M.timber, 0, .8, 0), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => box(.08, .8, .08, M.timber, a * .76, 0, b * .28)));
      const t = p.trade;
      if (t === 'figulus') { g.add(cyl(.3, .3, .05, M.stone, 0, .87, 0, 16)); const pot = jar('urna', M.clay); pot.position.y = .92; g.add(pot); for (let i = 0; i < 4; i++) { const b = jar('bowl', M.clay); b.scale.setScalar(1.3); b.position.set(-.7 + i * .16, .87, -.2); g.add(b); } }
      else if (t === 'faber ferrarius') { g.add(box(.3, .16, .16, M.iron, 0, .87, 0), box(.2, .5, .2, M.timber, 0, .37, .6)); const h = cyl(.014, .014, .34, M.paleTimber, -.5, .9, .1, 5); h.rotation.z = Math.PI / 2; h.position.y = .9; g.add(h, box(.09, .06, .06, M.iron, -.66, .87, .1)); for (let i = 0; i < 3; i++) { const s = mesh(geo(new THREE.TorusGeometry(.14, .012, 4, 10, 2.4)), M.iron, .4 + i * .14, .89, -.15); s.rotation.x = Math.PI / 2; g.add(s); } }
      else if (t === 'sutor') { for (let i = 0; i < 3; i++) g.add(box(.09, .07, .24, M.paleTimber, -.5 + i * .16, .87, 0)); g.add(box(.6, .012, .4, M.sack, .4, .87, 0)); }
      else if (t === 'faber tignarius') { const saw = box(.7, .12, .012, M.iron, 0, .9, .1); g.add(saw, box(.04, .04, .7, M.paleTimber, .5, .87, 0), box(.9, 1.9, .05, M.paleTimber, 0, 0, -.55)); }
      else { for (let i = 0; i < 2; i++) g.add(kit.lathe([[0, 0], [.22, 0], [.28, .4], [.25, .4], [.2, .04], [0, .04]], M.coarse, 12).translateX(-.5 + i * .7).translateY(.87)); const frame = box(1.3, .03, .03, M.paleTimber, 0, 1.75, -.5); g.add(frame, mesh(geo(new THREE.PlaneGeometry(1.2, .9)), M.cloth, 0, 1.3, -.5, false)); }
      return g;
    }
    case 'counter': { const w = p.long ? 2.4 : 1.6, g = group(box(w, .9, .55, M.wall('rough'), 0, 0, 0), box(w + .06, .05, .62, M.tufa, 0, .9, 0)); if (p.cups) { for (let i = 0; i < 5; i++) { const c = jar('cup', M.gloss); c.position.set(-w / 2 + .25 + i * .22, .95, .1); g.add(c); } const k = jar('cauldron', M.gloss); k.scale.setScalar(.8); k.position.set(w / 2 - .4, .95, 0); g.add(k); } else { for (let i = 0; i < 3; i++) { const b = jar('bowl', M.gloss); b.scale.setScalar(1.4); b.position.set(-.4 + i * .4, .95, 0); g.add(b); } } return g; }
    case 'ladder': { const g = group(); for (const s of [-1, 1]) g.add(cyl(.025, .025, 2.6, M.paleTimber, s * .22, 0, 0, 5)); for (let i = 0; i < 8; i++) { const rung = cyl(.016, .016, .44, M.paleTimber, 0, .28 + i * .29, 0, 5); rung.rotation.z = Math.PI / 2; rung.position.y = .28 + i * .29; g.add(rung); } g.rotation.x = -.28; return group(g); }
    case 'scales': {
      const g = group(cyl(.038,.065,1.77,M.timber), box(.52,.085,.52,M.timber));
      for (const y of [.08,.14,1.49,1.53,1.7]) {
        const rad = .071 - y*.015;
        g.add(cyl(rad,rad,.026,M.bronze,0,y,0,24));
      }
      const beam = group(box(1.16,.038,.03,M.bronze,0,-.019,0));
      beam.position.set(0,1.62,-.06); beam.rotation.z = .06;
      beam.add(box(.012,.13,.012,M.bronze),ball(.024,M.bronze,0,.13,0));
      for (let i=-10; i<=10; i++) beam.add(box(.006, i%5 ? .014 : .032,.032,M.darkTimber,i*.05,-.017,0));
      g.add(beam,ball(.034,M.bronze,0,1.62,-.09));
      for (const side of [-1,1]) {
        const x = side*.5, y = 1.62+side*.03;
        const pan = kit.lathe([[0,0],[.095,.008],[.185,.045],[.214,.073],[.216,.084],[.204,.084],[.183,.055],[.09,.018],[0,.01]],M.bronze,40);
        pan.position.set(x,y-.64,-.06);
        for (let i=0;i<3;i++) {
          const a = i*Math.PI*2/3, dx = Math.cos(a)*.2, dz = Math.sin(a)*.2;
          const cord = cyl(.004,.004,Math.hypot(.56,.2),M.timber,dx/2,0,dz/2,6);
          cord.position.y = .36;
          cord.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(-dx,.56,-dz).normalize());
          pan.add(cord,ball(.012,M.bronze,dx,.082,dz));
        }
        g.add(pan,ball(.029,M.bronze,x,y,-.06));
      }
      // A level cylinder of internal radius 12 cm and depth 19.2 cm holds 8.69 L.
      const mod = group(cyl(.129,.129,.207,M.paleTimber,0,0,0,24),ball(.12,M.grainHeap,0,.207,0,.18));
      for (const y of [.01,.177]) mod.add(cyl(.132,.132,.022,M.iron,0,y,0,24));
      for (let i=0;i<12;i++) {
        const a=i*Math.PI/6;
        mod.add(ball(.005,M.bronze,.132*Math.sin(a),.188,.132*Math.cos(a)));
      }
      mod.position.set(.72,.63,.22);
      g.add(mod,box(.44,.07,.44,M.timber,.72,.56,.22));
      for (const x of [.56,.88]) for (const z of [.06,.38]) g.add(box(.06,.56,.06,M.timber,x,0,z));
      return g;
    }
    case 'bin': { const w = p.w ?? 2.4, d = p.d ?? 2.6, g = group(box(.06, 1.25, d, M.paleTimber, w / 2, 0, 0), box(w, 1.25, .06, M.paleTimber, 0, 0, -d / 2), box(w, 1.25, .06, M.paleTimber, 0, 0, d / 2)); for (const z of [-d / 2, d / 2]) g.add(box(.1, 1.4, .1, M.timber, w / 2, 0, z)); for (const y of [.1,1.12]) {
        g.add(box(.09,.09,d,M.timber,w/2,y,0));
        for (const z of [-d/2,d/2]) g.add(box(w,.09,.09,M.timber,0,y,z));
      }
      if (p.level > .03) { const heap = ball(1, M.grainHeap, -w * .1, 0, 0, 1); heap.scale.set(w * .55, .25 + p.level * 1.05, d * .47); heap.castShadow = false; g.add(heap); } else g.add(box(w - .2, .02, d - .2, M.floor('planks'), -.05, 0, 0)); return g; }
    case 'statue': {
      const g = group(box(1.1, .9, .9, M.tufa, 0, 0, 0), box(1.22, .08, 1, M.tufa, 0, .9, 0));
      const body = kit.lathe([[0, 0], [.26, 0], [.24, .1], [.2, .6], [.23, 1.0], [.27, 1.28], [.2, 1.42], [.09, 1.5], [.08, 1.56], [0, 1.56]], M.terracotta, 16); body.position.y = .98; body.scale.z = .72; g.add(body);
      g.add(ball(.13, M.terracotta, 0, 2.7, 0, 1.15), ball(.14, M.paint, 0, 2.76, -.02, .9));
      const arm = cyl(.045, .05, .5, M.terracotta, .3, 2.1, .1, 7); arm.rotation.x = -1.1; arm.rotation.z = -.2; g.add(arm); const dish = jar('bowl', M.paint); dish.scale.setScalar(1.6); dish.position.set(.36, 2.3, .4); g.add(dish);
      const staff = cyl(.016, .016, 1.9, M.paint, -.32, 1.0, .1, 5); g.add(staff); const hem = cyl(.275, .275, .05, M.red, 0, 1.02, 0, 16); hem.scale.z = .72; g.add(hem); const band = cyl(.235, .235, .05, M.red, 0, 1.95, 0, 16); band.scale.z = .72; g.add(band); return g;
    }
    case 'offeringtable': { const g = group(box(1.1, .08, .6, M.tufa, 0, .8, 0), box(.5, .8, .4, M.tufa, 0, 0, 0)); for (let i = 0; i < 3; i++) g.add(cyl(.07, .07, .025, M.grainHeap, -.3 + i * .12, .88, .05, 10)); const b = jar('bowl', M.bronze); b.scale.setScalar(1.7); b.position.set(.3, .88, 0); g.add(b, ball(.05, M.leaf, .05, .92, -.15), ball(.045, M.red, .13, .92, -.12)); return g; }
    case 'votives': case 'shelf': { const g = group(box(1.8, .05, .32, M.timber, 0, 1.0, .16), box(1.8, .05, .32, M.timber, 0, .5, .16), box(.05, 1.05, .32, M.timber, -.88, 0, .16), box(.05, 1.05, .32, M.timber, .88, 0, .16)); for (let j = 0; j < 2; j++)for (let i = 0; i < 7; i++) { const x = -.72 + i * .24, y = j ? 1.05 : .55; if (p.type === 'shelf') { const v = jar(i % 2 ? 'jug' : 'bowl', M.bronze); v.scale.setScalar(i % 2 ? .8 : 1.5); v.position.set(x, y, .16); g.add(v); } else if ((i + j) % 3 === 0) g.add(ball(.075, M.terracotta, x, y + .1, .16, 1.2), cyl(.04, .05, .06, M.terracotta, x, y, .16, 8)); else if ((i + j) % 3 === 1) { const babe = ball(.05, M.terracotta, x, y + .11, .16, 2.2); g.add(babe, ball(.035, M.terracotta, x, y + .235, .16)); } else g.add(cyl(.035, .04, .22, M.terracotta, x, y, .16, 7)); } return g; }
    default: return null;
  }
}

/** A wall along one axis with doorways cut in it: returns the pieces as [u0, u1, y0, y1]. */
function wallPieces(u0, u1, height, cuts) {
  const out = [], sorted = cuts.filter(c => c.u1 > u0 && c.u0 < u1).sort((a, b) => a.u0 - b.u0); let at = u0;
  for (const c of sorted) { if (c.u0 > at) out.push([at, c.u0, 0, height]); if (c.height < height) out.push([Math.max(u0, c.u0), Math.min(u1, c.u1), c.height, height]); at = Math.max(at, c.u1); }
  if (at < u1) out.push([at, u1, 0, height]); return out;
}

function build(plan, kit, scene) {
  const { M, box, mesh, geo, group } = kit, root = new THREE.Group(), labelled = [], lights = [], flames = [], smokes = [], shafts = [], waters = [], portals = [];
  const quad = (a, b, c, d, material, uv, shadow = true) => {   // four corners in order, uv in metres
    const g = geo(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([...uv[0], ...uv[1], ...uv[2], ...uv[0], ...uv[2], ...uv[3]], 2)); g.computeVertexNormals();
    const o = new THREE.Mesh(g, material); o.castShadow = shadow; o.receiveShadow = true; root.add(o); return o;
  };
  // A stretch of wall. Along x (fixed z) or along z (fixed x); the sheet is 4 m wide and 6 m high.
  const wall = (axis, fixed, u0, u1, y0, y1, material) => {
    const P = (u, y) => axis === 'x' ? [u, y, fixed] : [fixed, y, u], uv = (u, y) => [u / 4, y / 6];
    quad(P(u0, y0), P(u1, y0), P(u1, y1), P(u0, y1), material, [uv(u0, y0), uv(u1, y0), uv(u1, y1), uv(u0, y1)]);
  };
  const bounds = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, top: 0 };
  for (const room of plan.rooms) {
    bounds.x0 = Math.min(bounds.x0, room.x0); bounds.x1 = Math.max(bounds.x1, room.x1); bounds.z0 = Math.min(bounds.z0, room.z0); bounds.z1 = Math.max(bounds.z1, room.z1); bounds.top = Math.max(bounds.top, room.height + 2);
    const { x0, x1, z0, z1, height: H } = room, wm = M.wall(room.walls), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
    // Walls, with the doorways of this room cut out of them.
    const cuts = { x0: [], x1: [], z0: [], z1: [] };
    for (const o of plan.openings) {
      if (o.a !== room.id && o.b !== room.id) continue;
      if (o.axis === 'x') { const side = Math.abs(o.z - z0) < .01 ? 'z0' : Math.abs(o.z - z1) < .01 ? 'z1' : null; if (side) cuts[side].push({ u0: o.x - o.width / 2, u1: o.x + o.width / 2, height: Math.min(o.height, H) }); }
      else { const side = Math.abs(o.x - x0) < .01 ? 'x0' : Math.abs(o.x - x1) < .01 ? 'x1' : null; if (side) cuts[side].push({ u0: o.z - o.width / 2, u1: o.z + o.width / 2, height: Math.min(o.height, H) }); }
    }
    // A room built against a taller one leaves the taller wall standing above it; that part is the neighbour's to draw.
    // Each room draws its own faces a finger's breadth inside its lines, so that two rooms never share a surface.
    const e = .012, tall = side => room.tall?.[side] ?? H, face = side => room.tall?.[side] ? M.wall(room.tallWalls ?? 'rough') : wm;
    for (const [u0, u1, y0, y1] of wallPieces(x0, x1, tall('z0'), cuts.z0)) wall('x', z0 + e, u0, u1, y0, y1, face('z0'));
    for (const [u0, u1, y0, y1] of wallPieces(x0, x1, tall('z1'), cuts.z1)) wall('x', z1 - e, u0, u1, y0, y1, face('z1'));
    for (const [u0, u1, y0, y1] of wallPieces(z0, z1, tall('x0'), cuts.x0)) wall('z', x0 + e, u0, u1, y0, y1, face('x0'));
    for (const [u0, u1, y0, y1] of wallPieces(z0, z1, tall('x1'), cuts.x1)) wall('z', x1 - e, u0, u1, y0, y1, face('x1'));
    // The floor, laid round the basin if there is one.
    const basin = plan.props.find(p => p.type === 'impluvium' && p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1), fm = M.floor(room.floor);
    const slab = (a0, a1, b0, b1, y = 0, material = fm) => { if (a1 - a0 < .01 || b1 - b0 < .01) return; quad([a0, y, b0], [a0, y, b1], [a1, y, b1], [a1, y, b0], material, [[a0 / 2, b0 / 2], [a0 / 2, b1 / 2], [a1 / 2, b1 / 2], [a1 / 2, b0 / 2]], false); };
    if (basin) { const bx0 = basin.x - basin.w / 2, bx1 = basin.x + basin.w / 2, bz0 = basin.z - basin.d / 2, bz1 = basin.z + basin.d / 2; slab(x0, x1, z0, bz0); slab(x0, x1, bz1, z1); slab(x0, bx0, bz0, bz1); slab(bx1, x1, bz0, bz1); }
    else slab(x0, x1, z0, z1);
    // The roof.
    const beams = M.timber, under = room.roof === 'thatch' ? M.thatch : M.roofWood;
    if (room.roof === 'flat') {
      quad([x0, H, z0], [x1, H, z0], [x1, H, z1], [x0, H, z1], under, [[x0 / 2, z0 / 2], [x1 / 2, z0 / 2], [x1 / 2, z1 / 2], [x0 / 2, z1 / 2]]);
      const along = w <= d; for (let u = (along ? z0 : x0) + .45; u < (along ? z1 : x1); u += .85) root.add(along ? box(w, .2, .14, beams, cx, H - .2, u) : box(.14, .2, d, beams, u, H - .2, cz));
    } else if (room.roof === 'compluvium') {
      const h = room.hole, hx0 = h.x - h.w / 2, hx1 = h.x + h.w / 2, hz0 = h.z - h.d / 2, hz1 = h.z + h.d / 2, R = H - 1.15, uv = (x, z) => [x / 2, z / 2];
      const slope = (a, b, c, e) => quad(a, b, c, e, under, [uv(a[0], a[2]), uv(b[0], b[2]), uv(c[0], c[2]), uv(e[0], e[2])]);
      slope([x0, H, z0], [x1, H, z0], [hx1, R, hz0], [hx0, R, hz0]); slope([x1, H, z1], [x0, H, z1], [hx0, R, hz1], [hx1, R, hz1]);
      slope([x0, H, z1], [x0, H, z0], [hx0, R, hz0], [hx0, R, hz1]); slope([x1, H, z0], [x1, H, z1], [hx1, R, hz1], [hx1, R, hz0]);
      // The two great beams that carry the roof across the room, and the trimmers between them, frame the opening.
      for (const z of [hz0 - .14, hz1 + .14]) root.add(box(w, .34, .26, beams, cx, R - .36, z));
      for (const x of [hx0 - .12, hx1 + .12]) root.add(box(.22, .26, h.d + .3, beams, x, R - .3, h.z));
      // Rafters run down the slopes to the opening.
      for (let i = 1; i < 8; i++) { const x = x0 + i * w / 8; if (x > hx0 - .3 && x < hx1 + .3) continue; for (const [za, zb] of [[z0, hz0], [z1, hz1]]) { const len = Math.hypot(zb - za, H - R), rb = box(.1, .12, len, beams, x, 0, 0); rb.position.set(x, (H + R) / 2 - .08, (za + zb) / 2); rb.rotation.x = Math.atan((H - R) / (zb - za)); root.add(rb); } }
      // The rim of tiles, with a spout at each corner where the rain runs off.
      for (const [x, z] of [[hx0, hz0], [hx1, hz0], [hx0, hz1], [hx1, hz1]]) root.add(box(.14, .1, .14, M.terracotta, x, R - .04, z));
      shafts.push({ x0: hx0, x1: hx1, z0: hz0, z1: hz1, y: R });
      portals.push({ x: h.x, y: R - .5, z: h.z, area: h.w * h.d * .5, reach: 13 });
    } else if (room.roof === 'pitched' || room.roof === 'thatch') {
      const rise = room.roof === 'thatch' ? 2.1 : 1.45, ridge = H + rise, uv = (x, z) => [x / 2, z / 2];
      quad([x0, H, z0], [x0, H, z1], [cx, ridge, z1], [cx, ridge, z0], under, [uv(x0, z0), uv(x0, z1), uv(cx, z1), uv(cx, z0)]);
      quad([x1, H, z1], [x1, H, z0], [cx, ridge, z0], [cx, ridge, z1], under, [uv(x1, z1), uv(x1, z0), uv(cx, z0), uv(cx, z1)]);
      for (const z of [z0, z1]) { const g = geo(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute([x0, H, z, x1, H, z, cx, ridge, z], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([x0 / 4, H / 6, x1 / 4, H / 6, cx / 4, ridge / 6], 2)); g.computeVertexNormals(); const gable = new THREE.Mesh(g, wm); gable.castShadow = true; gable.receiveShadow = true; root.add(gable); }
      root.add(box(.16, .2, d, beams, cx, ridge - .24, cz));
      for (let z = z0 + .5; z < z1; z += room.roof === 'thatch' ? .7 : 1.1) { root.add(box(w, .16, .14, beams, cx, H - .02, z)); for (const s of [-1, 1]) { const len = Math.hypot(w / 2, rise), rb = box(len, .1, .09, room.roof === 'thatch' ? M.paleTimber : beams, 0, 0, 0); rb.position.set(cx + s * w / 4, H + rise / 2 - .08, z); rb.rotation.z = -s * Math.atan2(rise, w / 2); root.add(rb); } }
    } else { bounds.open = true; portals.push({ x: cx, y: 2.4, z: cz, area: 5.5, reach: Math.max(w, d) * 1.1, open: true }); }
    if (room.loft) { const l = room.loft; root.add(box(w, .1, z1 - l.z0, M.paleTimber, cx, l.height, (l.z0 + z1) / 2), box(w, .22, .16, beams, cx, l.height - .22, l.z0 + .08)); for (let x = x0 + .5; x < x1; x += .9) root.add(box(.12, .16, z1 - l.z0, beams, x, l.height - .16, (l.z0 + z1) / 2)); root.add(box(w - 1.2, .5, .04, M.paleTimber, cx - .6, l.height + .1, l.z0), box(1.7, .5, .8, M.sack, x0 + 1.1, l.height + .1, z1 - .6)); }
    if (room.posts) for (let z = z0 + 3; z < z1 - 1; z += 3.1) for (const x of [x0 + w * .31, x1 - w * .31]) root.add(box(.22, H, .22, beams, x, 0, z));
    // High slits let the wind through a granary and little light.
    if (room.slits) for (let z = z0 + 2.4; z < z1 - 1; z += 3.1) for (const x of [x0, x1]) { const s = mesh(geo(new THREE.PlaneGeometry(.22, .8)), M.slit, x + (x === x0 ? .012 : -.012), H - 1, z, false); s.rotation.y = x === x0 ? Math.PI / 2 : -Math.PI / 2; s.userData.slit = true; flames.push(s); root.add(s); portals.push({ x: x + (x === x0 ? .5 : -.5), y: H - 1, z, area: 1.15, reach: 9, vent: true }); }
  }
  // Doorways: posts and a lintel, and what closes them.
  for (const o of plan.openings) {
    const frame = new THREE.Group(), t = .16; frame.position.set(o.x, 0, o.z); if (o.axis === 'z') frame.rotation.y = Math.PI / 2;
    frame.add(box(t, o.height, .3, M.darkTimber, -o.width / 2 + t / 2 - .02, 0, 0), box(t, o.height, .3, M.darkTimber, o.width / 2 - t / 2 + .02, 0, 0), box(o.width + .1, t, .32, M.darkTimber, 0, o.height - t + .02, 0), box(o.width, .05, .34, M.tufa, 0, -.02, 0));
    if (o.door === 'leaves') for (const s of [-1, 1]) { const leaf = box(o.width / 2 - t, o.height - t, .06, M.timber, 0, 0, 0); const hinge = new THREE.Group(); hinge.position.set(s * (o.width / 2 - t), 0, .1); hinge.rotation.y = s * 1.35; leaf.position.x = -s * (o.width / 2 - t) / 2; for (const y of [.5, o.height - .7]) leaf.add(box(o.width / 2 - t - .1, .05, .075, M.iron, 0, y - (o.height - t) / 2, 0)); hinge.add(leaf); frame.add(hinge); }
    if (o.door === 'shutters') { const stack = box(.5, o.height - t, .26, M.paleTimber, -o.width / 2 - .35, 0, .25); frame.add(stack); }
    if (o.door === 'hurdle') { const h = box(o.width - .2, o.height - .3, .05, M.straw, o.width / 2 + .5, 0, .3); h.rotation.z = .08; frame.add(h); }
    root.add(frame);
    const a = plan.rooms.find(r => r.id === o.a), b = plan.rooms.find(r => r.id === o.b), outside = o.a === 'street' || a?.roof === 'open' || b?.roof === 'open';
    if (outside) { const inward = o.a === 'street' || a?.roof === 'open' ? 1 : -1; portals.push(o.axis === 'x' ? { x: o.x, y: o.height * .6, z: o.z + inward * 1.1, area: o.width * o.height * .34, reach: 10 } : { x: o.x + inward * 1.1, y: o.height * .6, z: o.z, area: o.width * o.height * .34, reach: 10 }); }
  }
  // The street outside the door: trodden ground and the fronts across the way.
  const street = M.floor('street'), sx0 = bounds.x0 - 14, sx1 = bounds.x1 + 14;
  quad([sx0, -.03, -11], [sx0, -.03, 0], [sx1, -.03, 0], [sx1, -.03, -11], street, [[sx0 / 3, -11 / 3], [sx0 / 3, 0], [sx1 / 3, 0], [sx1 / 3, -11 / 3]], false);
  wall('x', -8, sx0, sx1, 0, 4.4, M.wall('rough'));
  for (let x = sx0 + 2; x < sx1; x += 4.2) { root.add(box(1.1, 2.1, .1, M.darkTimber, x, 0, -7.94)); root.add(box(.6, .7, .08, M.dark, x + 1.9, 2.6, -7.95)); }
  root.add(box(sx1 - sx0, .28, 1.2, M.terracotta, (sx0 + sx1) / 2, 4.4, -8));
  // The house's own front, seen from inside as the back of the door wall, needs nothing; but above an unroofed room
  // the neighbours' walls close the view.
  // Furniture.
  for (const p of plan.props) {
    if (p.type === 'impluvium') {
      const y = -.3, bx0 = p.x - p.w / 2, bx1 = p.x + p.w / 2, bz0 = p.z - p.d / 2, bz1 = p.z + p.d / 2, t = M.tufa;
      quad([bx0, y, bz0], [bx0, y, bz1], [bx1, y, bz1], [bx1, y, bz0], M.floor('slabs'), [[0, 0], [0, 1.4], [1.1, 1.4], [1.1, 0]], false);
      for (const [a, b] of [[[bx0, bz0], [bx1, bz0]], [[bx1, bz0], [bx1, bz1]], [[bx1, bz1], [bx0, bz1]], [[bx0, bz1], [bx0, bz0]]]) quad([a[0], y, a[1]], [b[0], y, b[1]], [b[0], 0, b[1]], [a[0], 0, a[1]], t, [[0, 0], [1, 0], [1, .2], [0, .2]], false);
      const rim = .2; root.add(box(p.w + rim * 2, .07, rim, t, p.x, 0, bz0 - rim / 2), box(p.w + rim * 2, .07, rim, t, p.x, 0, bz1 + rim / 2), box(rim, .07, p.d, t, bx0 - rim / 2, 0, p.z), box(rim, .07, p.d, t, bx1 + rim / 2, 0, p.z));
      const water = mesh(geo(new THREE.PlaneGeometry(p.w, p.d)), M.water, p.x, -.1, p.z, false); water.rotation.x = -Math.PI / 2; root.add(water); waters.push({ mesh: water, x: p.x, z: p.z, w: p.w, d: p.d });
      const mark = new THREE.Mesh(geo(new THREE.BoxGeometry(p.w, .3, p.d)), M.dark); mark.position.set(p.x, -.1, p.z); mark.visible = false; mark.userData = { label: p.label, text: p.text }; root.add(mark); labelled.push(mark);
      continue;
    }
    if (p.type === 'door' || p.type === 'curtain') {
      const g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = p.turn;
      if (p.type === 'door') g.add(box(1, 2.1, .06, M.timber, 0, 0, .05), box(1.16, .12, .1, M.darkTimber, 0, 2.1, .05), box(.1, 2.1, .1, M.darkTimber, -.55, 0, .05), box(.1, 2.1, .1, M.darkTimber, .55, 0, .05), box(.04, .12, .04, M.bronze, .34, 1.05, .1));
      else { const c = mesh(geo(new THREE.PlaneGeometry(1.2, 2.15, 10, 1)), M.cloth, 0, 1.08, .06, false); const pos = c.geometry.attributes.position; for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 16) * .035); c.geometry.computeVertexNormals(); g.add(c, box(1.3, .05, .05, M.darkTimber, 0, 2.2, .06)); }
      g.userData = { label: p.label, text: p.text }; root.add(g); labelled.push(g); continue;
    }
    const g = furnish(kit, p, plan.era); if (!g) continue;
    g.position.set(p.x, 0, p.z); g.rotation.y = p.turn; if (p.label) { g.userData.label = p.label; g.userData.text = p.text; labelled.push(g); }
    root.add(g);
    const top = g.children[0]?.userData?.lightAt !== undefined ? g.children[0] : g;
    if (top.userData.lightAt !== undefined || g.userData.lightAt !== undefined) lights.push({ x: p.x, y: top.userData.lightAt ?? g.userData.lightAt, z: p.z, fire: !!(top.userData.fire || g.userData.fire), ember: p.type === 'thymiaterion' });
    const smoke = top.userData.smoke ?? g.userData.smoke; if (smoke !== undefined) smokes.push({ x: p.x, y: smoke, z: p.z, thin: p.type === 'thymiaterion' });
    g.traverse(o => { if (o.userData.flame) flames.push(o); });
  }
  scene.add(root);
  return { root, labelled, lights, flames, smokes, shafts, waters, portals, bounds };
}

const skyShader = {
  vertex: 'varying vec3 dir;void main(){dir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
  fragment: `varying vec3 dir;uniform vec3 zenith,horizon,glow,sunDir;uniform float night,cover,sunlight;
  float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
  void main(){vec3 d=normalize(dir);float h=max(d.y,0.);vec3 c=mix(horizon,zenith,pow(h,.42));float s=max(dot(d,sunDir),0.);c+=glow*(pow(s,48.)*.35+pow(s,700.)*2.)*(1.-night)*sunlight;
  vec2 q=d.xz/(d.y+.14)*1.2;float n=vn(q)*.5+vn(q*2.1+3.)*.3+vn(q*4.3+9.)*.2;float k=smoothstep(1.-cover*.78,1.12-cover*.6,n+.18)*smoothstep(.0,.12,d.y);
  c=mix(c,mix(horizon*1.15,vec3(dot(horizon,vec3(.33)))*.8,cover*.5)*(1.-night*.4),k*.9);if(d.y<0.)c=horizon*.7;gl_FragColor=vec4(c,1.);}`
};

/**
 * The inside of a building for a town renderer (scene-renderer.js). It answers to the street walker's calls, so
 * that while it is entered the renderer treats it as the walker.
 */
export function createInterior(host) {
  const webgl = host.webgl, scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(68, 1, .05, 400); camera.rotation.order = 'YXZ';
  // The survey of the street view is kept, so the town's figures go on with their day while the player is indoors.
  const sun = new THREE.DirectionalLight(0xffffff, 0), sky = new THREE.DirectionalLight(0xffffff, 0), hemi = new THREE.HemisphereLight(0xffffff, 0xa08060, .2);
  for (const l of [sun, sky]) { l.castShadow = true; l.shadow.bias = -.00006; l.shadow.normalBias = .008; scene.add(l, l.target); }
  scene.add(hemi);
  const skyUniforms = { zenith: { value: new THREE.Vector3() }, horizon: { value: new THREE.Vector3() }, glow: { value: new THREE.Vector3() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, night: { value: 0 }, cover: { value: .4 }, sunlight: { value: 1 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 12), new THREE.ShaderMaterial({ uniforms: skyUniforms, vertexShader: skyShader.vertex, fragmentShader: skyShader.fragment, side: THREE.BackSide, depthWrite: false, toneMapped: true })); dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);
  // The finished frame goes through a tone curve of its own, with a little darkening at the corners.
  let target = null;
  const postUniforms = { imageMap: { value: null }, exposure: { value: 1 } };
  const post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: postUniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 st;uniform sampler2D imageMap;uniform float exposure;void main(){vec3 c=texture2D(imageMap,st).rgb*exposure;c*=1.-.42*dot(st-.5,st-.5);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); post.frustumCulled = false;
  const dimensions = new THREE.Vector2(), raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
  const state = { x: 0, z: 0, heading: 0, pitch: 0, stride: 0, moving: false, clock: undefined, left: false, room: null };
  const keys = new Set(); let figures = null, lastDraw = 0; let active = false, plan = null, kit = null, made = null, areas = null, bearing = 0, street = null, seen = null, lamps = [], portalLights = [], shaft = null, motes = null, rain = null, smoke = null, rings = [], exposure = 1;

  function place() {
    const bob = Math.sin(state.stride * 2) * .018;
    camera.position.set(state.x, EYE + bob, state.z); camera.rotation.set(state.pitch, state.heading + Math.PI, 0); camera.updateMatrixWorld(); host.dirty = true;
  }
  function resize() { camera.aspect = host.width / host.height; camera.fov = host.width < host.height ? 82 : 68; camera.updateProjectionMatrix(); }
  /** A direction of the town's sky, turned into the house's own frame (the house runs towards +z from its door). */
  const indoors = v => { const c = Math.cos(bearing), s = Math.sin(bearing); return [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c]; };

  function clear() {
    if (made) { scene.remove(made.root); made = null; }
    for (const l of [...lamps, ...portalLights]) scene.remove(l); lamps = []; portalLights = [];
    for (const o of [shaft, motes, rain, smoke, ...rings]) if (o) { scene.remove(o); o.geometry.dispose(); o.material.dispose(); }
    shaft = motes = rain = smoke = null; rings = []; kit?.dispose(); kit = null; figures?.dispose(); figures = null;
  }

  const api = {
    camera, indoors: true,
    get survey() { return host.walker?.survey ?? camera; },
    get active() { return active; },
    get plan() { return plan; },
    /** Opens a plan (interior-plan.js). `at` is the walker in the street: where they stand and which way they face. */
    enter(next, at = null) {
      if (!next?.rooms?.length) return false; clear();
      plan = next; street = at; bearing = at?.heading ?? 0; areas = walkable(plan);
      kit = createKit(plan.era, (plan.tile + 1) * 7919, host); made = build(plan, kit, scene);
      figures = createFigures(scene, plan.tile, host.world, host.budget !== 'economy'); figures.set(plan.people ?? [], plan.wayOut); lastDraw = 0;
      const b = made.bounds, economy = host.budget === 'economy', size = economy ? 1024 : 2048, span = Math.max(b.x1 - b.x0, b.z1 - b.z0) / 2 + 10;
      for (const l of [sun, sky]) { l.shadow.mapSize.set(size, size); l.shadow.map?.dispose(); l.shadow.map = null; const c = l.shadow.camera; c.left = -span; c.right = span; c.top = span; c.bottom = -span; c.near = 1; c.far = 120; c.updateProjectionMatrix(); l.target.position.set((b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2 - 3); }
      // Lamps and fires: a few warm points. Where there are many, the brightest few carry the room.
      for (const l of made.lights.slice(0, economy ? 3 : 5)) { const p = new THREE.PointLight(l.fire ? 0xffa45c : l.ember ? 0xff7a3a : 0xffc47c, 0, l.fire ? 11 : 7, 1.6); p.position.set(l.x, l.y, l.z); p.userData = { base: l.fire ? 6.5 : l.ember ? .8 : 3.4, fire: l.fire, seed: l.x * 3.1 + l.z }; lamps.push(p); scene.add(p); }
      // Daylight comes in at openings: a soft point at each stands for the light of the sky spreading into the room.
      // Stagger the vents along the hall so the far end also receives sky light.
      const ranked = made.portals.filter(o => !o.vent).sort((p, q) => q.area - p.area);
      const vents = made.portals.filter(o => o.vent);
      // One side per bay, alternating along the hall. Prefer the middle and far bays on economy.
      for (const i of [4, 7, 0, 3, 8]) if (vents[i]) ranked.push(vents[i]);
      ranked.splice(economy ? 3 : 6);
      for (const o of ranked) { const p = new THREE.PointLight(0xffffff, 0, o.reach, 1.5); p.position.set(o.x, o.y, o.z); p.userData = { area: o.area }; portalLights.push(p); scene.add(p); }
      // Under the roof opening: the shaft of light with the dust in it, and the rain when it rains.
      const hole = made.shafts[0];
      if (hole) {
        shaft = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xfff1d0, transparent: true, opacity: .07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); shaft.geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(72), 3)); shaft.frustumCulled = false; shaft.userData.hole = hole; scene.add(shaft);
        const n = economy ? 90 : 220, seeds = new Float32Array(n * 3); for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
        motes = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xfff2d4, size: .022, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true })); motes.geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); motes.userData.seeds = seeds; motes.frustumCulled = false; scene.add(motes);
      }
      const open = plan.rooms.filter(r => r.roof === 'open'), wet = [...(hole ? [{ x0: hole.x0, x1: hole.x1, z0: hole.z0, z1: hole.z1, top: hole.y + 1.5 }] : []), ...open.map(r => ({ x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, top: 7 }))];
      if (wet.length) {
        const n = economy ? 260 : 700, pos = new Float32Array(n * 6), drops = [];
        const total = wet.reduce((s, a) => s + (a.x1 - a.x0) * (a.z1 - a.z0), 0);
        for (let i = 0; i < n; i++) { let pick = Math.random() * total, area = wet[0]; for (const a of wet) { const s = (a.x1 - a.x0) * (a.z1 - a.z0); if (pick < s) { area = a; break; } pick -= s; } drops.push({ x: mix(area.x0, area.x1, Math.random()), z: mix(area.z0, area.z1, Math.random()), top: area.top, phase: Math.random(), speed: 8 + Math.random() * 3 }); }
        rain = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xcfd8e2, transparent: true, opacity: .34, depthWrite: false })); rain.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rain.userData.drops = drops; rain.frustumCulled = false; rain.visible = false; scene.add(rain);
        for (const w of made.waters) for (let i = 0; i < 5; i++) { const ring = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 20), new THREE.MeshBasicMaterial({ color: 0xdfe8ee, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.userData = { water: w, phase: i / 5, x: 0, z: 0 }; ring.visible = false; rings.push(ring); scene.add(ring); }
      }
      if (made.smokes.length) {
        const per = 14, n = made.smokes.length * per, seeds = new Float32Array(n); for (let i = 0; i < n; i++) seeds[i] = Math.random();
        const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32); grad.addColorStop(0, 'rgba(255,255,255,.5)'); grad.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
        const puff = kit.keep(new THREE.CanvasTexture(c));
        smoke = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: puff, color: 0x8a8580, size: .55, transparent: true, opacity: .16, depthWrite: false, sizeAttenuation: true })); smoke.geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); smoke.userData = { seeds, per }; smoke.frustumCulled = false; scene.add(smoke);
      }
      Object.assign(state, { x: plan.start.x, z: plan.start.z, heading: plan.start.heading, pitch: 0, stride: 0, moving: false, clock: undefined, left: false }); keys.clear(); seen = null;
      active = true; resize(); place(); return true;
    },
    leave() { if (!active) return; active = false; keys.clear(); clear(); plan = null; target?.dispose(); target = null; host.dirty = true; },
    resize,
    look(dx, dy) { state.heading += dx * .0042; state.pitch = clamp(state.pitch + dy * .0034, -1.1, 1.3); place(); },
    raise() { },
    key(name, down) { if (down) keys.add(name); else keys.delete(name); host.dirty = true; },
    /** A click walks towards the spot on the floor under it, if the way there is clear. */
    walkTo(p) {
      if (plan.type === 'horreum' && host.onInspect?.(api.hover(p)?.title)) return true;
      pointer.set(p.x / host.width * 2 - 1, 1 - p.y / host.height * 2); raycaster.setFromCamera(pointer, camera);
      // A click on someone walks up to them: what they have to say is heard at arm's length.
      raycaster.far = 14; let who = raycaster.intersectObjects(figures?.marks ?? [], true)[0]?.object ?? null; while (who && !who.userData?.person) who = who.parent;
      if (who) { const q = who.userData.person, dx = state.x - q.x, dz = state.z - q.z, d = Math.hypot(dx, dz) || 1, stand = [q.x + dx / d * 1.1, q.z + dz / d * 1.1]; if (standable(plan, stand[0], stand[1], areas)) { state.goal = stand; state.face = [q.x, q.z]; host.dirty = true; return true; } }
      const o = raycaster.ray.origin, d = raycaster.ray.direction; if (d.y >= -.02) return false; const t = -o.y / d.y, x = o.x + d.x * t, z = o.z + d.z * t;
      if (!standable(plan, x, z, areas)) return false; state.goal = [x, z]; host.dirty = true; return true;
    },
    /** What the pointer rests on, named: furniture and fittings carry a word and a line. */
    hover(p) {
      if (!active || !made) return null; pointer.set(p.x / host.width * 2 - 1, 1 - p.y / host.height * 2); raycaster.setFromCamera(pointer, camera); raycaster.far = 9;
      let o = raycaster.intersectObjects([...made.labelled, ...(figures?.marks ?? [])], true)[0]?.object ?? null; while (o && !o.userData?.label) o = o.parent;
      const next = o ? { title: o.userData.label, text: o.userData.text } : null;
      if (next?.title !== seen?.title || next?.text !== seen?.text) { seen = next; host.dirty = true; }
      return seen;
    },
    update() {
      if (!active) return false;
      const now = performance.now(), dt = Math.min(.25, Math.max(0, (now - (state.clock ?? now)) / 1000)); state.clock = now;
      const turn = (keys.has('turn-right') ? 1 : 0) - (keys.has('turn-left') ? 1 : 0); let moved = false;
      if (turn) { state.heading -= turn * TURN * dt; moved = true; }
      const ahead = (keys.has('forward') ? 1 : 0) - (keys.has('back') ? 1 : 0), aside = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0), pace = keys.has('run') ? RUN : WALK;
      let dx = 0, dz = 0;
      if (ahead || aside) { const s = Math.sin(state.heading), c = Math.cos(state.heading), k = pace * dt / Math.hypot(ahead, aside); dx = (s * ahead - c * aside) * k; dz = (c * ahead + s * aside) * k; state.goal = null; state.face = null; }
      else if (state.goal) { const [tx, tz] = state.goal, d = Math.hypot(tx - state.x, tz - state.z), step = pace * dt; if (d <= step) { dx = tx - state.x; dz = tz - state.z; state.goal = null; if (state.face) { state.heading = Math.atan2(state.face[0] - tx, state.face[1] - tz); state.face = null; moved = true; } } else { dx = (tx - state.x) / d * step; dz = (tz - state.z) / d * step; } }
      if (dx || dz) {
        const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .06)), ax = dx / n, az = dz / n, x0 = state.x, z0 = state.z;
        for (let i = 0; i < n; i++) { if (standable(plan, state.x + ax, state.z + az, areas)) { state.x += ax; state.z += az; } else if (ax && standable(plan, state.x + ax, state.z, areas)) state.x += ax; else if (az && standable(plan, state.x, state.z + az, areas)) state.z += az; else { state.goal = null; break; } }
        const gone = Math.hypot(state.x - x0, state.z - z0); if (gone > 1e-5) { state.stride += gone * 2.6; moved = true; }
      }
      // Over the threshold, the walker is in the street again.
      if (state.z < -.3) state.left = true;
      state.moving = moved; if (moved) place();
      // Flames, dust and rain keep the picture alive even when the walker stands still.
      host.dirty = true; return true;
    },
    pose(to = {}) {
      if (!active) return null;
      if (Number.isFinite(to.x) && Number.isFinite(to.z) && standable(plan, to.x, to.z, areas)) { state.x = to.x; state.z = to.z; state.goal = null; }
      if (Number.isFinite(to.heading)) state.heading = to.heading; if (Number.isFinite(to.pitch)) state.pitch = clamp(to.pitch, -1.1, 1.3);
      place(); return api.info();
    },
    /** Who is in the rooms has changed (the hour has turned, a petition was answered): newcomers appear, the rest walk out. */
    people(list, wayOut = plan?.wayOut) { if (!active || !figures) return; plan.people = list; figures.set(list, wayOut); host.dirty = true; },
    /** True once the walker has stepped back over the threshold; the renderer then returns to the street. */
    get left() { return state.left; },
    info() {
      const r = plan ? roomAt(plan, state.x, state.z) : null; if (r) state.room = r;
      return { x: street?.x ?? 0, z: street?.z ?? 0, heading: state.heading + bearing, height: EYE, raised: false, facing: facing(state.heading + bearing), place: state.room ? `In ${state.room.name}` : 'On the threshold', walking: state.moving, indoors: { tile: plan?.tile, type: plan?.type, room: state.room?.id ?? null, latin: state.room?.latin ?? '', x: state.x, z: state.z, heading: state.heading, roofed: state.room ? state.room.roof !== 'open' : true, near: figures?.near(state.x, state.z, 2.1)?.id ?? null, people: figures?.count ?? 0 }, seen };
    },
    draw() {
      const world = host.world; webgl.getDrawingBufferSize(dimensions); const { x: w, y: h } = dimensions, economy = host.budget === 'economy';
      if (!target || target.width !== w || target.height !== h) { target?.dispose(); target = new THREE.WebGLRenderTarget(w, h, { type: webgl.extensions.has('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType, samples: economy ? 0 : Math.min(4, webgl.capabilities.maxSamples), depthBuffer: true }); postUniforms.imageMap.value = target.texture; }
      const latitude = latitudeOf(world), phase = host.lightPhase() ?? phaseOfHourAngle(latitude, world.day, AFTERNOON), hour = skyAt(latitude, world.day, phase, moonOf(world)), weather = skyOf(world), colours = skyColours(hour, weather), t = host.reducedMotion ? 0 : performance.now() / 1000;
      const elapsed = lastDraw ? Math.max(0, t - lastDraw) : 0;
      figures?.update(t, host.reducedMotion ? Infinity : elapsed, state);
      lastDraw = t;
      const s = indoors(hour.sun), up = Math.max(0, s[1]), day = 1 - hour.night, sunlight = colours.sunlight * day * clamp(up * 6, 0, 1), overcast = weather === 'rain' || weather === 'storm';
      // The sun, through whatever is open to it.
      const b = made.bounds, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2 - 3, len = Math.hypot(s[0], s[1], s[2]) || 1;
      sun.position.set(cx + s[0] / len * 60, Math.max(.05, s[1] / len) * 60, cz + s[2] / len * 60); sun.intensity = 5.2 * sunlight; sun.color.setRGB(1, mix(.62, .96, clamp(up * 2.2, 0, 1)), mix(.36, .88, clamp(up * 2.2, 0, 1))); sun.castShadow = sun.intensity > .02;
      // The sky, falling straight down: at night it is the moon's share of light.
      const moonlight = hour.night * (hour.moonlight ?? 0) * (hour.moon && hour.moon.elevation > 0 ? 1 : .25), skyGain = day * (overcast ? .95 : 1.25) + moonlight * .1;
      sky.position.set(cx + 2, 60, cz + 3); sky.intensity = skyGain; sky.color.setRGB(mix(.55, .8, day * (overcast ? 1 : .2)), mix(.66, .86, day * .4), mix(.95, .98, day * .2));
      hemi.intensity = (plan.type === 'horreum' ? .4 : .2) * day + .035 * hour.night + moonlight * .03; hemi.color.setRGB(...colours.horizon.map(v => Math.min(1, v + .15)));
      const tint = colours.horizon;
      // By day what comes in at a door is mostly sunlight thrown back off the ground and the walls outside: warm, not sky-blue.
      const warm = clamp(sunlight * 1.4, 0, 1);
      for (const p of portalLights) { p.intensity = p.userData.area * (day * (overcast ? 2.4 : 3.6) + moonlight * .3); p.color.setRGB(mix(Math.min(1, tint[0] + .25), 1, warm), mix(Math.min(1, tint[1] + .25), .93, warm), mix(Math.min(1, tint[2] + .2), .8, warm)); }
      // Lamps are lit as the light fails; a fire burns all day.
      const dusk = clamp((hour.night - .15) * 2.2 + (overcast ? .25 : 0) + (plan.type === 'templum' ? .7 : 0), 0, 1);
      for (const p of lamps) { const flick = .86 + .14 * Math.sin(t * (9 + p.userData.seed % 3) + p.userData.seed) * Math.sin(t * 5.3 + p.userData.seed * 2); p.intensity = p.userData.base * flick * (p.userData.fire ? 1 : dusk); }
      for (const f of made.flames) { if (f.userData.slit) { f.material.color.setRGB(...colours.horizon.map(v => v * (day + .03) * .9)); continue; } const k = .85 + .25 * Math.sin(t * 11 + f.position.x * 40) * Math.sin(t * 7.1 + f.position.z * 31); f.scale.set(1, k, 1); f.visible = f.parent?.userData?.fire || f.parent?.parent?.userData?.fire || dusk > .05 || f.parent?.userData?.lightAt === undefined; }
      skyUniforms.zenith.value.set(...colours.zenith); skyUniforms.horizon.value.set(...colours.horizon); skyUniforms.glow.value.set(...colours.glow); skyUniforms.sunDir.value.set(s[0], s[1], s[2]).normalize(); skyUniforms.night.value = hour.night; skyUniforms.cover.value = colours.cover; skyUniforms.sunlight.value = colours.sunlight;
      // The shaft under the opening: the beam where the sun strikes in, drawn as its lit edges.
      if (shaft) {
        const hole = shaft.userData.hole, lit = sunlight > .3 && up > .22 && !overcast; shaft.visible = motes.visible = lit;
        if (lit) {
          const k = hole.y / s[1], ox = -s[0] * k, oz = -s[2] * k, top = [[hole.x0, hole.z0], [hole.x1, hole.z0], [hole.x1, hole.z1], [hole.x0, hole.z1]], pos = shaft.geometry.attributes.position.array; let n = 0;
          for (let i = 0; i < 4; i++) { const a = top[i], c = top[(i + 1) % 4]; for (const v of [[a[0], hole.y, a[1]], [c[0], hole.y, c[1]], [c[0] + ox, 0, c[1] + oz], [a[0], hole.y, a[1]], [c[0] + ox, 0, c[1] + oz], [a[0] + ox, 0, a[1] + oz]]) { pos[n++] = v[0]; pos[n++] = v[1]; pos[n++] = v[2]; } }
          shaft.geometry.attributes.position.needsUpdate = true; shaft.material.opacity = .028 * sunlight;
          const seeds = motes.userData.seeds, mp = motes.geometry.attributes.position.array;
          for (let i = 0; i < seeds.length / 3; i++) { const u = seeds[i * 3], v = seeds[i * 3 + 1], q = (seeds[i * 3 + 2] + t * (.012 + u * .01)) % 1, y = hole.y * (1 - q), f = 1 - y / hole.y; mp[i * 3] = mix(hole.x0, hole.x1, u) + ox * f + Math.sin(t * .4 + i) * .06; mp[i * 3 + 1] = y; mp[i * 3 + 2] = mix(hole.z0, hole.z1, v) + oz * f + Math.cos(t * .33 + i * 1.7) * .06; }
          motes.geometry.attributes.position.needsUpdate = true; motes.material.opacity = .5 * sunlight;
        }
      }
      if (rain) {
        rain.visible = overcast;
        if (overcast) {
          // On a frosty wet day in the hills it is snow that comes down through the roof (local-weather.js): slow, short, white, drifting.
          const snowing = world.options?.settlementRevision === 'settlement-v6' && !!localDay(world).snow, pos = rain.geometry.attributes.position.array, heavy = snowing ? .09 : weather === 'storm' ? 1.3 : 1, len = snowing ? .035 : .32;
          rain.userData.drops.forEach((d, i) => { const y = d.top * (1 - ((d.phase + t * d.speed * heavy / d.top) % 1)), sway = snowing ? Math.sin(t * .7 + i) * .12 : 0; pos[i * 6] = d.x + sway; pos[i * 6 + 1] = y; pos[i * 6 + 2] = d.z; pos[i * 6 + 3] = d.x + sway + (snowing ? .03 : .01); pos[i * 6 + 4] = y + len; pos[i * 6 + 5] = d.z; });
          rain.geometry.attributes.position.needsUpdate = true; rain.material.opacity = (snowing ? .9 : .3) * (day * .8 + .2); rain.userData.snowing = snowing;
        }
        for (const ring of rings) { ring.visible = overcast && !rain.userData.snowing; if (!ring.visible) continue; const u = (ring.userData.phase + t * .9) % 1, cycle = Math.floor(ring.userData.phase * 5 + t * .9), w0 = ring.userData.water; const hx = Math.sin(cycle * 12.9898 + ring.userData.phase * 78.2) * 43758.5453, hz = Math.sin(cycle * 4.1414 + ring.userData.phase * 39.3) * 24634.6345; ring.position.set(w0.x + ((hx - Math.floor(hx)) - .5) * (w0.w - .5), -.09, w0.z + ((hz - Math.floor(hz)) - .5) * (w0.d - .5)); ring.scale.setScalar(.05 + u * .32); ring.material.opacity = (1 - u) * .5 * (day * .8 + .2); }
      }
      if (smoke) { const { seeds, per } = smoke.userData, pos = smoke.geometry.attributes.position.array; made.smokes.forEach((sm, j) => { for (let i = 0; i < per; i++) { const k = j * per + i, q = (seeds[k] + t * (sm.thin ? .09 : .14)) % 1; pos[k * 3] = sm.x + Math.sin(q * 5 + k) * .12 * q * (sm.thin ? .5 : 1.6); pos[k * 3 + 1] = sm.y + q * (sm.thin ? 1.6 : 2.6); pos[k * 3 + 2] = sm.z + Math.cos(q * 4 + k * 2) * .12 * q * (sm.thin ? .5 : 1.6); } }); smoke.geometry.attributes.position.needsUpdate = true; }
      for (const w0 of made.waters) w0.mesh.position.y = -.1 + Math.sin(t * .8) * .003;
      // The eye opens in a dark room and narrows in the garden.
      const roofed = state.room ? state.room.roof !== 'open' : true, want = roofed ? mix(1.9, 1.25, clamp(sunlight + day * .3, 0, 1)) * (hour.night > .5 ? 1.9 : 1) : mix(2.2, .82, day);
      exposure += (want - exposure) * .06; postUniforms.exposure.value = exposure;
      const shadows = webgl.shadowMap.enabled, kind = webgl.shadowMap.type, clearColor = webgl.autoClear;
      webgl.shadowMap.enabled = true; webgl.shadowMap.type = THREE.PCFSoftShadowMap; webgl.autoClear = true;
      try { webgl.setRenderTarget(target); webgl.render(scene, camera); const stats = { ...webgl.info.render }; webgl.setRenderTarget(null); webgl.render(post, camera); return stats; }
      finally { webgl.shadowMap.enabled = shadows; webgl.shadowMap.type = kind; webgl.autoClear = clearColor; }
    },
    dispose() { api.leave(); clear(); dome.geometry.dispose(); dome.material.dispose(); post.geometry.dispose(); post.material.dispose(); for (const l of [sun, sky]) l.shadow.map?.dispose(); target?.dispose(); }
  };
  return api;
}
