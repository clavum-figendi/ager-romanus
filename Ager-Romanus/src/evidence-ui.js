// Read-only evidence disclosures. No campaign mutation or executable claims.
// Every dynamic HTML value is escaped; link URLs come only from frozen registries.
import { tally } from './number-words.js';
import { escapeHTML as e } from './view.js';
import { almanacForWorld } from './almanac.js';
import { CHRONICLE, LOCAL_CHRONICLE } from './living.js';
import { chronicleClaim, CHRONICLE_SOURCES } from './chronicle-evidence.js';

const FACTIONS = ['common households', 'the landed council', 'the priesthood'];
/** An event's game consequences in words: faction support, route closures and petitions. */
function consequences({ effects = {}, petition, war }) {
  const out = [];
  for (const [i, d] of (effects.support ?? []).entries()) if (d) out.push(`${FACTIONS[i]} ${d > 0 ? '+' : '−'}${Math.abs(d)}`);
  if (effects.closeRoutes) out.push(`routes closed for ${tally(effects.closeRoutes, 'days')}`);
  if (effects.roads) out.push('roads carry more');
  if (effects.seas) out.push('sea and river routes carry more');
  if (effects.endTributum) out.push('the tributum ends');
  if (petition) out.push(`a ${petition} petition`);
  if (war) out.push(`war: ${war}`); else if (war === null) out.push('the war ends');
  return out.length ? `It changes: ${out.join(', ')}. The day within the year is invented.` : 'The day within the year is invented.';
}
const sourceLink = s => `<a href="${e(s.url)}" target="_blank" rel="noopener noreferrer">${e(s.title)}</a>`;
const windows = list => list.length ? list.map(([a, b]) => `${a}–${b}`).join(', ') : 'None registered';
export function calendarDisclosure(w) {
  const { calendar } = almanacForWorld(w);
  const known = calendar.crops.filter(c => c.evidence), bare = calendar.crops.filter(c => !c.evidence);
  return `<details class="history-item" id="calendar-evidence"><summary>Crop calendar: sources & model limits</summary><p>${e(calendar.caveat)}</p><p>Seasonal windows are advice: you may plant outside them. A crop must stand at least 30 days.</p>${known.map(c => `<section data-calendar-crop="${e(c.id)}"><h4>${e(c.label)}</h4><p>Sow: ${e(windows(c.sowing))} · Harvest window: ${e(windows([c.harvestWindow]))} · Harvested on day ${c.harvestDay}</p><p>${e(c.caveat)}</p>${c.sources.map(s => `<p>${sourceLink(s)} · ${e(s.passage)} · ${e(s.date)}<br>${e(s.paraphrase)}<br>${e(s.limitations)}</p>`).join('')}</section>`).join('')}${bare.length ? `<p class="small">No dated window is registered for ${e(bare.map(c => `${c.label} (day ${c.harvestDay})`).join(', '))}; each is harvested on its fixed day.</p>` : ''}</details>`;
}
/** How firmly an entry of the chronicle is known, in a reader’s words. */
const CLAIMS = Object.freeze({ 'attested-event-with-modelled-placement': 'The event is on record; its day in the game is worked out', 'scholarly-reconstruction': 'Worked out by scholars' });
export function chronicleDisclosure(event) {
  if (!event.provenance) return '';
  const entry = CHRONICLE.find(c => c.id === event.provenance.eventId) ?? LOCAL_CHRONICLE.find(c => c.id === event.provenance.eventId);
  if (!entry) return '';
  const claim = chronicleClaim(entry);
  return `<details class="history-item fn" data-chronicle-claim="${e(claim.id)}"><summary>Sources</summary><p>${e(claim.statement)}</p><p>${CLAIMS[claim.classification]} · ${claim.chronology.yearBCE} BCE · ${e(claim.geography)}</p><p>${e(claim.limitations)}</p>${claim.citations.map(c => { const s = CHRONICLE_SOURCES[c.source]; return `<p>${sourceLink(s)} · ${e(c.passage)} · ${e(s.date)}<br>${e(c.supports)}<br>${e(s.limitations)}</p>`; }).join('')}<p><strong>In the game.</strong> ${e(claim.abstraction.caveat)} ${e(consequences(claim.abstraction))}</p></details>`;
}
export function campaignEvidence(w) {
  return `<p class="fine-print">History mode: ${e(w.historyMode)}. Recorded events arrive near their dates in grounded play, on them in chronology, and not at all in counterfactual play. The farming calendar${w.options?.evidenceProfile === 'mediterranean-v1' ? ' (Mediterranean evidence)' : ''} is fixed at creation.</p>`;
}
