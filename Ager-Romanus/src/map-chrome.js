// What lies over a map: the bars and buttons of the page, and whatever is pinned to a place on it. Boxes are
// [left, top, right, bottom] in pixels of the window; a name, a face or a mark keeps clear of those that were there before.
export const overlaps = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
/** The box of something `wide` and `tall` that stands with the middle of its foot at a point. */
export const footed = (x, y, wide, tall) => [x - wide / 2, y - tall, x + wide / 2, y];
/** The same box to the right of all that it would lie on. It begins at the very number at which its neighbour ends: worked out from the middle, rounding could leave the two a hair one over the other for ever. */
export function beside(box, taken) { for (let before; before = taken.find(b => overlaps(b, box));) box = [before[2], box[1], before[2] + box[2] - box[0], box[3]]; return box; }
export const within = (box, width, height) => box[0] >= 0 && box[1] >= 0 && box[2] <= width && box[3] <= height;
// Try the nearest unobstructed pin within two diameters. On a short
// screen a whole row of civic buildings can lie under the map controls.
const PIN_OFFSETS = [];
for (let dy = -84; dy <= 84; dy += 12) for (let dx = -84; dx <= 84; dx += 12) {
  const distance = Math.hypot(dx, dy);
  if (distance && distance <= 84) PIN_OFFSETS.push({ dx, dy, distance });
}
PIN_OFFSETS.sort((a, b) => a.distance - b.distance || Math.abs(a.dy) - Math.abs(b.dy));

/** A last resort for an on-screen building. Offsets are relative to the
 * ordinary marker position and the line runs from the rim to its parcel. */
export function spareLandmark(point, rise, width, height, taken) {
  if (!point || point.z > 1 || point.x < 0 || point.x > width || point.y < 0 || point.y > height) return null;
  for (const { dx, dy } of PIN_OFFSETS) {
    const down = rise + 21 - dy, length = Math.hypot(dx, down);
    if (length < 32 || length > 124) continue;
    const box = footed(point.x + dx, point.y - rise + dy, 42, 42);
    // Leave room for the gilt rim and rounding to screen pixels.
    const safe = [box[0] - 3, box[1] - 3, box[2] + 3, box[3] + 3];
    if (!within(safe, width, height) || taken.some(q => overlaps(safe, q))) continue;
    return { box, dx, dy, angle: Math.atan2(dx, down), stem: length - 21 };
  }
  return null;
}

/** The earlier list where the new one says the same, so that whoever holds it need only compare the two. */
export const unchanged = (was, now) => was.length === now.length && was.every((box, i) => box.every((v, k) => Math.abs(v - now[i][k]) < .5)) ? was : now;

/** Everything of the page that keeps still over a map; the layers of names, faces and marks move with it. */
const BARS = '[data-ui]:not(#town-signals, #land-names, #matter-marks), .chart-tools, .zoom, #lens-list, [data-mobile-tray]';
/** Where the rail of buttons at the left of a map ends, however long its words are; on a phone it lies at the foot. */
export function railEnd() { const r = globalThis.document?.querySelector?.('.rail')?.getBoundingClientRect?.(); return r && r.height > r.width ? r.right : 74; }
/** The boxes of the controls now to be seen, with `edge` pixels round each. */
export function controlBoxes(edge = 3) {
  const boxes = [];
  for (const el of globalThis.document?.querySelectorAll?.(BARS) ?? []) { const r = el.getBoundingClientRect(); if (r.width && r.height && el.checkVisibility?.({ visibilityProperty: true }) !== false) boxes.push([r.left - edge, r.top - edge, r.right + edge, r.bottom + edge]); }
  return boxes;
}
