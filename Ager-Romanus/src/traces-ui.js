// What you have left behind, shown where it is: a sign over each place in the town while its lens is on, and a list with the
// way to each. Every sign opens the card that tells what you did there and who has not forgotten it (about.js).
import { escapeHTML as e } from './view.js';
import { ico } from './icons.js';
import { faceHTML } from './face-picture.js';
import { date } from './polity-ui-kit.js';
import { nameOf } from './polity/state.js';
import { traceIcon } from './about.js';
import { spotOf } from './visit-ui.js';
import { footed, overlaps, within } from './map-chrome.js';
import { traces } from './traces.js';
import { hamletSpot, hinterlandModel } from './hinterland-model.js';

const WIDE = 46, TALL = 50, MOST = 24, LISTED = 10, STEPS = 2.6;
/** Where a trace lies in the town and the land round it as they are drawn, or null when it lies beyond. */
export function traceSpot(w, definitions, t) {
  if (t.at.district !== undefined) { const model = hinterlandModel(w), hamlet = model.hamlets.find(h => h.district === t.at.district); return hamlet ? hamletSpot(w, model, hamlet) : null; }
  if (t.at.tile !== undefined) { const { width } = w.map; return { x: t.at.tile % width + .5, z: Math.floor(t.at.tile / width) + .5 }; }
  return t.at.case ? spotOf(w, definitions, w.desk.cases.find(c => c.id === t.at.case)) : t.at.where ? spotOf(w, definitions, { id: `trace-${t.id}`, where: t.at.where }) : null;
}
/** The list on a page: what, when, who, and the way there. */
export function tracesHTML(w, most = LISTED) {
  const list = traces(w).slice(0, most); if (!list.length) return '<p class="pl-none">Nothing yet. What you decide will be found here, and on the map.</p>';
  return `<ol class="traces">${list.map(t => `<li><button type="button" class="trace-row" data-about="trace:${e(t.id)}">${ico(traceIcon(t), 30)}<span><b>${e(t.title)}</b><small>${e(t.text)} · ${date(w, t.day)}</small></span>${t.people.slice(0, 2).map(id => faceHTML(id, nameOf(w, id), 'tiny')).join('')}</button>${t.at.neighbor === undefined ? `<button type="button" class="trace-go" data-trace="${e(t.id)}" aria-label="Show it on the map">${ico('target', 22)}</button>` : ''}</li>`).join('')}</ol>`;
}
/** The signs over the town. */
export class TraceMarks {
  /** `tools`: `renderer`, `world()`, `definitions()`. */
  constructor(layer, tools) { this.layer = layer; this.tools = tools; this.marks = []; this.on = false; }
  show(on) { this.on = on; this.layer.hidden = !on; this.seen = ''; if (!on) this.drawn = null; }
  /** Everything you did that has a place in the town, read once for each state of the campaign. */
  spots(revision) {
    const w = this.tools.world(), key = `${w.day}/${revision}`;
    if (this.key !== key) { this.key = key; this.found = traces(w).slice(0, MOST).flatMap(t => { const at = traceSpot(w, this.tools.definitions(), t); return at ? [{ t, x: at.x, z: at.z }] : []; }); }
    return this.found;
  }
  /** What you did within a few steps of somebody in the street, or null. */
  near(x, z, revision) { let best = null, least = STEPS; for (const s of this.spots(revision)) { const far = Math.hypot(s.x - x, s.z - z); if (far < least) { least = far; best = s.t; } } return best; }
  refresh(revision) {
    if (!this.on) return; const spots = this.spots(revision); if (spots === this.drawn) return; this.drawn = spots; this.seen = '';
    this.marks = spots.map(({ t, x, z }) => { const el = document.createElement('button'); el.type = 'button'; el.className = `trace-mark ${t.kind}`; el.dataset.about = `trace:${t.id}`; el.setAttribute('aria-label', t.title); el.innerHTML = ico(traceIcon(t), 24); return { el, x, z }; });
    this.layer.replaceChildren(...this.marks.map(m => m.el));
  }
  /** Keeps the signs over their places as the view moves; those that would lie over one another stand side by side. */
  place(show, view, bars = []) {
    const on = this.on && show; if (this.layer.hidden === on) this.layer.hidden = !on; if (!on || view === this.seen) return; this.seen = view; const r = this.tools.renderer, lift = Math.min(60, 220 / r.span), boxes = [];
    for (const m of this.marks) { const p = r.screenForPoint(m.x, m.z); let box = p && footed(p.x, p.y - lift, WIDE, TALL), before; if (box) while (before = boxes.find(b => overlaps(b, box))) box = footed(before[2] + WIDE / 2, box[3], WIDE, TALL); const hide = !box || !within(box, r.width, r.height) || bars.some(b => overlaps(b, box)); m.el.hidden = hide; if (hide) continue; boxes.push(box); m.el.style.transform = `translate(${(box[0] + WIDE / 2).toFixed(1)}px,${box[3].toFixed(1)}px) translate(-50%,-100%)`; }
  }
}
