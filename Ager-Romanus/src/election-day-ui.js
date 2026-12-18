// The election-day panel: the count of the last poll read out group by group. See election-day.js for what it rests on.
import {comitiaCount,standingLine,declaration} from './election-day.js';
const e = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COLOURS = { people: '#b9783f', landowners: '#7a8f4e', priests: '#8a6aa8', own: '#c9a545' };

/** How many steps the count has: one per group read, then the declaration. */
export const comitiaSteps = w => (comitiaCount(w)?.steps.length ?? 0) + 1;

/**
 * The panel at a step of the reading: step 0 is the assembly before any group is read, each further step
 * adds a group, and the last step is the declaration.
 */
export function comitiaPanel(w, step, { dateLabel = d => `day ${d}`, town = 'the town' } = {}) {
  const count = comitiaCount(w);
  if (!count) return '<p>No vote has been held yet. The town votes when the magistrates’ term ends.</p>';
  const read = Math.max(0, Math.min(step, count.steps.length)), done = step >= count.steps.length + 1 || (step >= count.steps.length && count.steps.length === 0);
  const declared = step > count.steps.length, shown = read ? count.steps[read - 1] : null;
  const top = Math.max(1, ...count.candidates.map(c => c.total));
  const order = declared ? count.final : shown ? shown.ranking : count.candidates.map(c => c.actor);
  const rows = order.map((id, place) => {
    const c = count.candidates.find(x => x.actor === id), total = shown ? shown.totals[id] : 0;
    const segments = count.steps.slice(0, read).map((s, i) => `<i class="${i === read - 1 && !declared ? 'new' : ''}" style="width:${(c.parts[s.id] * 100 / top).toFixed(2)}%;background:${COLOURS[s.id]}" title="${e(s.label)}: ${c.parts[s.id]}"></i>`).join('');
    const seat = declared && place < count.seats;
    return `<div class="comitia-row ${c.you ? 'you' : ''} ${seat ? 'elected' : ''} ${declared && !seat ? 'out' : ''}">
     <span class="comitia-name">${seat ? '<b class="comitia-laurel" aria-hidden="true">❦</b>' : ''}${e(c.name)}${c.you ? ' <em>your house</em>' : ''}</span>
     <span class="comitia-bar" role="img" aria-label="${e(c.name)}: ${total} points">${segments}</span>
     <strong class="comitia-total">${declared ? c.total : total}</strong>
     ${shown && !declared ? `<small class="comitia-gain">+${shown.gained[id]}</small>` : '<small class="comitia-gain"></small>'}
    </div>`;
  }).join('');
  const legend = count.steps.map((s, i) => `<li class="${i < read ? 'read' : i === read && !declared ? 'next' : ''}"><i style="background:${COLOURS[s.id]}"></i><span><b>${e(s.label)}</b><small>${e(s.blurb)}</small></span></li>`).join('');
  const d = declaration(count);
  const manner = count.manner === 'voice'
    ? 'Each citizen names his men aloud to a teller, who pricks a point against the name on his tablet.'
    : 'Each citizen marks a small waxed tablet and drops it in the basket; the keepers sort and count them.';
  const narration = declared
    ? `<p class="comitia-herald">${e(d.text)}</p><p class="comitia-verdict ${count.standing}">${e(d.verdict)}</p>`
    : shown ? `<p class="comitia-herald"><b>${e(shown.label)}</b> are read. ${e(standingLine(count, read - 1))}</p>`
      : `<p class="comitia-herald">The citizens of ${e(town)} are called to the voting ground to choose ${count.seats === 2 ? 'the two magistrates of the year' : 'the magistrate of the year'}. ${manner} The herald reads the groups in turn.</p>`;
  const controls = declared
    ? `<button class="primary" data-action="close">Leave the voting ground</button>`
    : `<button class="primary" data-action="comitia-next" autofocus>${read === count.steps.length ? 'Hear the declaration' : read ? 'Read the next group' : 'Begin the reading'}</button><button data-action="comitia-all">Skip to the declaration</button>`;
  const note = `<details class="comitia-note"><summary>How Romans voted</summary><p>At Rome a citizen gave his vote aloud to a teller, who pricked a point (<i>punctum</i>) against the name, until the lex Gabinia of 139 BCE brought in the written ballot (Cicero, <i>On the Laws</i> 3.33–39; <i>For Plancius</i> 53). Citizens voted in groups and the results were read out group by group until the places were filled. The charter of the Flavian town of Malaca (chapters 55–57) shows a town doing this by its <i>curiae</i>, in an order drawn by lot. How a colony of the Republic voted is not recorded: the groups here are this town’s constituencies in the game, and the order of reading is chosen to keep the count open.</p></details>`;
  return `<div class="comitia" data-step="${step}" data-standing="${declared ? count.standing : ''}">
   <p class="comitia-date">${e(dateLabel(count.day))} · ${e(count.office)}</p>
   ${narration}
   <div class="comitia-table">${rows}</div>
   <ol class="comitia-legend">${legend}</ol>
   <div class="comitia-actions">${controls}</div>
   ${note}
  </div>`;
}
