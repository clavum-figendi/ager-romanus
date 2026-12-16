// Prebuilt town-landscape SVG asset, painted once and reused as a CSS
// background image on the realm cards. It is generated from the look
// catalogue instead of reloaded every time the panel renders.
import { lookFor } from './place-look.js';

const CACHE = new Map();
let root = null;

function svgFor(look) {
  if (CACHE.has(look)) return CACHE.get(look);
  const svg = root ? `data:image/svg+xml;utf8,${encodeURIComponent(root(look))}` : null;
  CACHE.set(look, svg);
  return svg;
}

/** Regenerates the landscape asset used for the realm card backgrounds. */
export function invalidateTownLandscape() {
  CACHE.clear();
}

/** Builds the landscape SVG for a look object, used once on first paint. */
export function buildTownLandscape(look) {
  const { skyA = '#c7dcc0', skyB = '#bcd0a6', hillA = '#9fb07a', hillB = '#7e8f58', rimA = '#6c6145', lowA = '#7d6a45', lowB = '#5b4d32', radA = '#f6e7c4' } = look ?? {};
  const relief = (look && look.relief) ?? {};
  const hills = (relief.ranges ?? []).slice(0, 2).map(r => {
    const h = Math.max(8, Math.round(r.height * 3.2));
    const base = 52 - h * 0.82;
    const roll = relief.roll ?? 0;
    const a = [-roll * 6, -roll * 4 - h * 0.22, 0];
    return `M0 ${base} q ${a[0]} ${a[1]} 40 ${a[1]} q 34 ${-h*0.06 + a[2]} 68 ${a[1]+a[2]} T140 ${base + a[1] + a[2]} q 30 ${-h*0.08} 60 ${-h*0.02} T220 ${base - h*0.04} q 55 ${h*0.06} 78 ${h*0.03} T300 ${base + h*0.02} q 22 ${h*0.03} 44 ${h*0.04} T380 ${base - h*0.02} q 32 ${h*0.07} 64 ${h*0.12} T460 ${base + h*0.04} q 14 ${h*0.04} 28 ${h*0.03} T490 ${base} z`;
  });
  const low = hills[1] ? `M0 50 q 30 -8 64 -5 T138 50 q 26 -6 52 -3 T218 50 q 22 -7 46 -3 T288 50 q 30 -6 60 -2 T360 50 q 22 -7 44 -3 T424 50 q 22 -7 44 -3 T488 50 L490 62 L0 62 Z` : '';
  const sun = `<circle cx="386" cy="22" r="8.5" fill="${radA}"/>`;
  const hillPath = hills[0] ?? `M0 50 L490 50 L490 62 L0 62 Z`;
  const svg = `<svg viewBox="0 0 490 62" preserveAspectRatio="xMidYMax meet" focusable="false" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="The town’s surrounding country">
    <defs>
      <linearGradient id="bg-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${skyA}"/><stop offset="1" stop-color="${skyB}"/></linearGradient>
      <linearGradient id="bg-low" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lowA}"/><stop offset="1" stop-color="${lowB}"/></linearGradient>
    </defs>
    <rect x="0" y="0" width="490" height="62" fill="url(#bg-sky)"/>
    ${hillPath ? `<path d="${hillPath}" fill="url(#bg-low)"/>` : ''}
    ${low ? `<path d="${low}" fill="url(#bg-low)" opacity="0.7"/>` : ''}
    ${hills.map((p, i) => i === 0 ? `<path d="${p}" fill="${hillA}" opacity="0.85"/>` : `<path d="${p}" fill="${hillB}" opacity="0.7"/>`).join('')}
    <path d="M0 51 L490 51" stroke="${rimA}" stroke-width="1.4" opacity="0.85"/>
    ${sun}
  </svg>`;
  root = root ?? ((l) => {
    if (l == null) return svg;
    return svg.replace(skyA, l.skyA ?? skyA).replace(skyB, l.skyB ?? skyB).replace(hillA, l.hillA ?? hillA).replace(hillB, l.hillB ?? hillB).replace(rimA, l.rimA ?? rimA).replace(lowA, l.lowA ?? lowA).replace(lowB, l.lowB ?? lowB).replace(radA, l.radA ?? radA);
  });
  return svg;
}

/** Returns a stable asset URL for the realm card background of a geography's look. */
export function townLandscapeURL(geography) {
  const look = lookFor(geography);
  const key = JSON.stringify(look);
  if (CACHE.has(key)) return CACHE.get(key);
  const url = `data:image/svg+xml;utf8,${encodeURIComponent(buildTownLandscape(look))}`;
  CACHE.set(key, url);
  return url;
}

/** Applies the landscape asset to the page root so the CSS background can reuse it. */
export function applyTownLandscapeToRoot(geography) {
  if (root == null) buildTownLandscape(lookFor(geography));
  const url = townLandscapeURL(geography);
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.style.setProperty('--town-landscape', url);
  }
  return url;
}