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

// Presentation only. Keep the original event log, including its severity and order, intact.
export const priorityLabels = { critical: 'Critical', decision: 'Decision required', opportunity: 'Opportunity', routine: 'Routine' };
const rank = { critical: 3, decision: 2, opportunity: 1, routine: 0 };

export function priority(w, ev) {
  if (ev.severity === 'urgent') return 'critical';
  if (w?.decisions.some(d => d.title === ev.title && d.text === ev.text &&
      (w.petitionHistory?.[d.kind] ?? ev.day) === ev.day)) return 'decision';
  // Only positive, actionable changes. A poor harvest is itself significant.
  if ((ev.category === 'construction' && ev.title === 'Marsh drained') ||
      (ev.category === 'agriculture' && ev.title === 'Harvest gathered' && ev.severity === 'info') ||
      (ev.category === 'region' && ev.title === 'Material delivered')) return 'opportunity';
  return 'routine';
}

export function feedReports(w) {
  return w.events.filter(ev => {
    const kind = priority(w, ev);
    return kind === 'decision' || (w.day - ev.day <= 45 && (ev.severity !== 'info' || kind === 'opportunity'));
  }).sort((a, b) => rank[priority(w, b)] - rank[priority(w, a)]).slice(0, 4);
}

export function headline(batch, illustrated, w) {
  let best, score = -1;
  for (const ev of batch) {
    const kind = priority(w, ev);
    if (kind === 'critical') return ev;
    // Unillustrated info is a fallback, not a reason to suppress an announcement.
    const weight = ev.severity === 'significant' ? 2 : illustrated(ev) ? 1 : 0;
    const value = weight ? rank[kind] * 3 + weight : 0;
    if (value > score) { best = ev; score = value; }
  }
  return best;
}

export function seasonalOutlook(w) {
  if (w.options.information === 'strict') return {};
  const next = w.queue.find(item => item.type === 'harvest');
  const outlook = {};
  if (next) outlook.grain = `Harvest ${next.day - w.day}d`;
  // Mirror living.migration before the random party size. These are conditions now,
  // not a forecast of population change or a promise that the gates stay open.
  if (w.living) {
    const stored = w.estates.reduce((n, e) => n + e.grain, w.grain);
    const days = 90 - w.day % 90;
    const [label, reason] = w.housing - w.population <= 4 ? ['Need homes', 'Fewer than five places free']
      : w.cohorts.some(c => c.food < 80) ? ['Need food', 'At least one group has food access below 80%']
      : w.health < 60 ? ['Poor health', 'Health below 60']
      : stored < w.population * 18 ? ['Need stores', 'Town and farms hold less than half a year of grain']
      : (w.stats.lastHarvest ?? 0) < w.population * 40 ? ['Settlers wait', w.stats.lastHarvest ? 'Last harvest below 40 grain per resident' : 'Awaiting the first harvest']
      : [`Settlers in ${days}d`, 'Conditions favour new settlers at the next quarter day'];
    outlook.population = label;
    outlook.migration = `Migration in ${days} days if conditions allow · ${reason}`;
  }
  return outlook;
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
