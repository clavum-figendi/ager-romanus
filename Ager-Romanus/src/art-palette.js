// One palette for every view (3D town, painted 2D town, previews): fired terracotta, limewashed
// plaster, tufa and travertine, weathered timber and Mediterranean greens. Buildings age along a
// single weathering curve: fresh limewash and bright tiles darken with soot and rain-streaks, and
// old roofs grow lichen.
export const PALETTE = Object.freeze({
  roof: '#d6a28a', roofDark: '#b4846f', terracotta: '#b9694a', terracottaShade: '#9c5238', terracottaLight: '#dc9a6e',
  plaster: '#f2e2c3', ochre: '#d6b680', stone: '#cdbf9f', timber: '#b0966a', wood: '#cfad7f', door: '#4b3c2b',
  grime: '#5f5040', lichen: '#7c8a5a'
});
/** Weathering stages from newly built to ancient. */
export const WEAR_STAGES = Object.freeze(['new', 'settled', 'weathered', 'old', 'ancient']);
const GRIME = [-.07, 0, .12, .23, .34], LICHEN = [0, 0, .05, .12, .2];
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const hexOf = c => '#' + c.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const GRIME_RGB = rgb(PALETTE.grime), LICHEN_RGB = rgb(PALETTE.lichen), WHITE = [255, 250, 240];
const cache = new Map();
/** A colour at a weathering stage; new work is brighter, roofs (`moss`) gather lichen. */
export function weathered(hex, stage, moss = false) {
  if (stage === 1 || !/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const key = hex + stage + moss;
  let out = cache.get(key);
  if (!out) {
    let c = rgb(hex);
    c = GRIME[stage] < 0 ? mix(c, WHITE, -GRIME[stage]) : mix(c, GRIME_RGB, GRIME[stage]);
    if (moss) c = mix(c, LICHEN_RGB, LICHEN[stage]);
    cache.set(key, out = hexOf(c));
  }
  return out;
}
