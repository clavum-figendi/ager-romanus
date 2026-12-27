// Where the bars and buttons lie over a map, so that no name is written under them.
const BARS = '.hud, .rail, .scales, .atlas-finder, .rural-finder, .chart-room, .chart-tools, .clock, .overlay-legend, #guide, .zoom, [data-mobile-tray]';
/** The boxes [left, top, right, bottom] of the controls now to be seen, in the pixels of the window, with `edge` pixels round each. */
export function controlBoxes(edge = 3) {
  const boxes = [];
  for (const el of globalThis.document?.querySelectorAll?.(BARS) ?? []) { const r = el.getBoundingClientRect(); if (r.width && r.height && el.checkVisibility?.({ visibilityProperty: true }) !== false) boxes.push([r.left - edge, r.top - edge, r.right + edge, r.bottom + edge]); }
  return boxes;
}
