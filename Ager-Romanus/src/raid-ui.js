// The page of a raid. It opens when the raid is seen, when it is there, and when it is over: who is coming, who decides,
// who would stand against them, what your part is; and afterwards who came, who fell, what was taken, and what is said.
import { tally } from './number-words.js';
import { upper } from './kernel.js';
import { escapeHTML as e, number as n } from './view.js';
import { faceHTML } from './face-picture.js';
import { atTheWall, byNight, fromTheLine, menAgainst } from './battle.js';
import { FROM } from './polity/registers.js';
import { PART, leaderOf, ordered } from './polity/raids.js';
import { date, inDays, person, section, why } from './polity-ui-kit.js';
import { nameOf, personOf, you } from './polity/state.js';
import { foeOf, mannerOf, targetOf } from './settlement-world.js';
import { openCases } from './polity/desk.js';
import { basis } from './surety.js';

const SEEN = Object.freeze({ pirates: 'sails', brigands: 'fires in the hills', foragers: 'horsemen', soldiers: 'armed men', raiders: 'hill men' }), RAID_CASES = ['raid', 'raid-gate'];
const lost = x => [x.chest && `${tally(n(x.chest), 'coins')} of the town’s own`, x.coins && `${tally(n(x.coins), 'coins')} from the stalls and houses`, x.grain && `${n(x.grain)} measures of grain`, x.cattle && `${n(x.cattle)} cattle`, x.captives && `${x.captives} ${x.captives === 1 ? 'person' : 'people'}, carried off alive`, x.burnt && `${x.burnt} ${x.burnt === 1 ? 'roof' : 'roofs'}, burnt`, x.gates && 'a gate, which lies on its face', x.farm && `${tally(n(x.farm), 'coins')}’ worth out of your own barn`].filter(Boolean);
/** What people say of somebody, with his face. */
const word = (w, s) => { const p = personOf(w, s.who), me = s.who === you(w); return `<li class="said ${s.good ? 'pro' : 'con'}">${faceHTML(p?.id ?? null, p?.name ?? 'The council', 'small')}<div><b>${me ? 'You' : p ? person(w, s.who) : e(upper(nameOf(w, s.who)))}</b> <small>${s.good ? 'praised' : 'blamed'}</small><p>${e(upper(me ? s.why.replace(/^was /, 'you were ').replace(/^(had|stood|gave|sent|saw|paid|shut|held|counted|answers) /, (_, v) => `you ${v === 'answers' ? 'answer' : v} `) : s.why))}</p></div></li>`; };
function afterwards(w, r) {
  const o = r.over, took = lost(o.lost), foe = foeOf(w, r);
  if (o.how === 'gone') return `<div class="pl"><p class="pl-lead"><strong>They have turned aside.</strong> The ${foe} have found somebody else, or something better to do.</p></div>`;
  return `<div class="pl raid"><p class="pl-lead"><strong>${o.how === 'paid' ? 'They were paid, and went by.' : o.won ? 'They are gone, and they took little with them.' : 'They are gone, with what they came for.'}</strong> ${n(r.strength)} ${foe}, on ${date(w, o.day)}.</p>
    ${o.how === 'paid' ? '' : section('Who fell', `<p>${o.town ? `${n(o.town)} of ours${o.fallen.length ? `: ${o.fallen.map(e).join(', ')}${o.town > o.fallen.length ? ` and ${o.town - o.fallen.length} more` : ''}` : ''}.` : 'Nobody of ours.'} ${o.foe ? `${n(o.foe)} of theirs were left lying.` : 'None of theirs was left behind.'}</p>`)}
    ${o.how === 'paid' ? '' : section('What they took', took.length ? `<ul class="pl-list">${took.map(x => `<li>${e(upper(x))}.</li>`).join('')}</ul>` : '<p>Nothing that anybody has missed.</p>')}
    ${o.said.length ? section('What is said', `<ul class="raid-said">${o.said.map(s => word(w, s)).join('')}</ul>`) : ''}
    <p class="pl-row"><button type="button" class="cta" data-action="close">Go on</button><button type="button" class="secondary" data-panel="annals">The annals</button></p></div>`;
}
/** `card` draws a matter as the desk does. */
export function raidPanel(w, card) {
  const r = w.constitution.raid; if (!r) return '<div class="pl"><p class="pl-none">Nobody has been seen on the road or on the sea.</p></div>';
  if (r.over) return afterwards(w, r);
  const t = w.settlement.world.threats[0], here = r.arrives - w.day <= 1, lead = leaderOf(w), against = menAgainst(w, t), part = PART[r.role], petition = openCases(w).find(c => c.data.kind === 'threat'), mine = openCases(w).filter(c => RAID_CASES.includes(c.kind) || c === petition && c.owner === you(w));
  return `<div class="pl raid"><p class="pl-lead"><strong>${here ? 'They are here.' : `${upper(SEEN[mannerOf(w, r)])} have been seen.`}</strong> About ${n(r.strength)} ${e(foeOf(w, r))}, making for ${e(targetOf(w, t))}, ${here ? byNight(w, t) ? 'tonight' : 'tomorrow morning' : inDays(w, r.arrives)}.</p>
    ${section('Who decides', `<p>${lead ? personOf(w, lead) ? lead === you(w) ? 'You do.' : `${person(w, lead)}.` : `${e(upper(nameOf(w, lead)))}.` : 'Nobody holds the office today.'} ${petition && petition.owner !== you(w) ? 'He has not yet said what is to be done.' : e(ordered(w))}</p><p>Against them today: ${against.map(([id, men]) => `${e((FROM[id] ?? id).toLowerCase())}, ${men}`).join('; ') || 'nobody'}.</p>`)}
    ${section(`Your part ${why('thing:raid', 'a raid')} ${basis(part.source, part.label)}`, `<p>${e(part.does)}</p>${mine.map(c => card(w, c)).join('') || `<p>${r.did.length ? 'You have done what there was for you to do.' : 'Nothing is asked of you today.'}</p>`}`)}
    <p class="pl-row">${atTheWall(w) ? '<button type="button" class="cta" data-action="battle">Go to the men</button>' : fromTheLine(w) ? '<button type="button" class="cta" data-action="stand-line">Take your place in the line</button>' : ''}<button type="button" class="secondary" data-action="close">${here ? 'Wait for the morning' : 'Go on'}</button></p></div>`;
}
