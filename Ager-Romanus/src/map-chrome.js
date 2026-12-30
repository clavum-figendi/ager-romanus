// What lies over a map: the bars and buttons of the page, and whatever is pinned to a place on it. Boxes are
// [left, top, right, bottom] in pixels of the window; a name, a face or a mark keeps clear of those that were there before.
export const overlaps = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
/** The box of something `wide` and `tall` that stands with the middle of its foot at a point. */
export const footed = (x, y, wide, tall) => [x - wide / 2, y - tall, x + wide / 2, y];
/** The same box to the right of all that it would lie on. It begins at the very number at which its neighbour ends: worked out from the middle, rounding could leave the two a hair one over the other for ever. */
export function beside(box, taken) { for (let before; before = taken.find(b => overlaps(b, box));) box = [before[2], box[1], before[2] + box[2] - box[0], box[3]]; return box; }
export const within = (box, width, height) => box[0] >= 0 && box[1] >= 0 && box[2] <= width && box[3] <= height;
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
