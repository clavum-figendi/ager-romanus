import {gateDays} from './travellers.js';
// Client-only observations. The native and JS kernels share the same queue and report log.
export function newsSince(events, last) {
  const fresh = [];
  for (const ev of events) {
    if (ev.id <= last) break;
    fresh.push(ev);
  }
  return fresh;
}

export function headline(batch, illustrated) {
  const rank = ev => ev.severity === 'urgent' ? 3 : ev.severity === 'significant' ? 2 : illustrated(ev) ? 1 : 0;
  let best, score = -1;
  for (const ev of batch) {
    const value = rank(ev);
    if (value > score) { best = ev; score = value; }
    if (score === 3) break;
  }
  return best;
}

export function forecast(base, w, key) {
  if (!base || w.options.information === 'strict') return null;
  const span = w.day - base.day;
  if (span < 7) return null;
  const delta = w[key] - base[key];
  return { span, monthly: Math.round(delta * 30 / span),
    days: delta < 0 ? Math.ceil(w[key] * span / -delta) : null };
}

export function activeSites(w) {
  const sites = new Map();
  for (const job of w.queue) if (job.type === 'construction') {
    const id = job.data.tile, b = w.map.tiles[id]?.building;
    if (b && b.progress < 100) sites.set(id, b.type);
  }
  return sites;
}

// Track each parcel independently. Roads turn into bare road tiles on completion.
export function siteChanges(before, after, w, defs) {
  const changes = [];
  for (const [id, type] of before) {
    if (after.get(id) === type) continue;
    const tile = w.map.tiles[id], def = defs[type];
    if (!tile || !def) continue;
    const complete = ['road', 'bridge'].includes(def.role) ? tile.road :
      tile.building?.type === type && tile.building.progress === 100;
    if (complete) changes.push({ id, type, title: def.name + ' completed' });
  }
  return changes;
}

// A civic marker is the relevant institution, never a guessed disaster location.
export function civicAnchor(ev) {
  if (/gives a grain dole|harvest gathered|grain reaches households|grain distribution|convoy safely arrived/i.test(ev.title)) return 'granary';
  if (/pays for a sacrifice|festival|feast|auspices|vow/i.test(ev.title)) return 'temple';
  if (/public promise|brings a charge|buys out a smallholder|council answers|office transferred|magistrates|petition|delegation|envoys|legate leaves/i.test(ev.title)) return 'forum';
  if (/market day|border fair/i.test(ev.title)) return 'market';
  return null;
}

export function roadFraction(trip, fraction = 0) {
  // Only the first and last two days of long journeys are visible on the town map.
  const visible = trip.to?.local ? trip.span : gateDays(trip);
  return Math.min(1, Math.max(0, (trip.k * trip.span + (trip.out ? fraction : -fraction)) / visible));
}
