// What the painters of the time put on a wall, as sheets of canvas: limewash, the masonry of the First Style, the columns of
// the Second, rough plaster, daub, rubble. The rooms behind the doors and the scenes in your own atrium hang the same ones.
import * as THREE from 'three';

// Every surface is painted once on a canvas when the door opens. A wall sheet is 4 m wide and 6 m high, so that the
// base, the main zone and the cornice of a decorated wall stand at their true heights.
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
export function sheet(w, h, paint, repeatX = true, repeatY = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); paint(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = repeatX ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.wrapT = repeatY ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = 4; return t;
}
export function mottle(g, w, h, r, n, tones, alpha = .08, size = [20, 90]) {
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, s = size[0] + r() * (size[1] - size[0]); const grad = g.createRadialGradient(x, y, 0, x, y, s); grad.addColorStop(0, tones[Math.floor(r() * tones.length)]); grad.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = alpha * (.4 + r()); g.fillStyle = grad; g.fillRect(x - s, y - s, s * 2, s * 2); }
  g.globalAlpha = 1;
}
export function grain(g, w, h, r, n, alpha = .06) { for (let i = 0; i < n; i++) { g.fillStyle = r() < .5 ? `rgba(0,0,0,${alpha * r()})` : `rgba(255,255,255,${alpha * r()})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } }
/** Soot under the ceiling and dirt at the foot: every room is darker at its top and its bottom edge. */
export function age(g, w, h, top = .5, foot = .25) {
  let v = g.createLinearGradient(0, 0, 0, h * .45); v.addColorStop(0, `rgba(20,14,8,${top})`); v.addColorStop(1, 'rgba(20,14,8,0)'); g.fillStyle = v; g.fillRect(0, 0, w, h * .45);
  v = g.createLinearGradient(0, h, 0, h * .93); v.addColorStop(0, `rgba(30,22,14,${foot})`); v.addColorStop(1, 'rgba(30,22,14,0)'); g.fillStyle = v; g.fillRect(0, h * .9, w, h * .1);
}
export const Y = (h, metres) => h - metres / 6 * h;   // a height above the floor, on a wall sheet
export const WALLS = {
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
