// Lines in a landscape are never ruled: balks, hedges, tracks, banks and frontiers wander. These helpers add a
// deterministic meander to drawn outlines. The offset of a point depends only on where it lies, so two parcels that
// share an edge trace the same line whichever way round each is drawn. Presentation only.
const wave = (x, y, s) => Math.sin((x * .61 + y * .34) / s) + .45 * Math.sin((x * 1.71 - y * 1.22) / s) + .22 * Math.cos((x * 2.61 + y * 2.27) / s);

/** The points of an open path (or closed ring) with each segment broken every `spacing` units and bent by up to about `amplitude`. Ends stay put. */
export function meander(points, spacing, amplitude, closed = false) {
  const out = [], n = points.length, last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const a = points[i], b = points[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy), steps = Math.ceil(length / spacing), flip = a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? 1 : -1;
    out.push(a);
    for (let j = 1; j < steps; j++) {
      const t = j / steps, x = a[0] + dx * t, y = a[1] + dy * t, d = amplitude * Math.sin(Math.PI * t) * wave(x, y, spacing) * flip / length;
      out.push([x - dy * d, y + dx * d]);
    }
  }
  if (!closed && n) out.push(points[n - 1]);
  return out;
}
/** A closed ring with meandering edges. */
export const roughRing = (points, spacing, amplitude) => meander(points, spacing, amplitude, true);
