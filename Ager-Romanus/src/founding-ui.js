import { surveyEconomy } from './survey-economy.js';
// An imagined town, before it is entered: what kind of town, and when. A colony is then founded: the orientation of the
// survey, the auspices, the lots of the allotments. An older town is entered as it stands. Resolves with the founding
// option, or null when the player withdraws.
import {landscapes,suggestedLandscape} from './survey.js';
import { ico } from './icons.js';
import { upper } from './kernel.js';
import { CHARTERS, RITES, auspicesFavourable, yearsOf } from './founding.js';
import { disc } from './surety.js';

/** What each kind of town is, what that means for you, and the town whose rules it follows. */
const KINDS = {
  citizen: ['About 300 Roman families on small lots of 5 to 7 iugera.', 'Colonists stay Roman citizens. Commissioners from Rome govern at first. Magistrates of your own come later.', 'the citizen colonies of 194, with Puteoli and Urso'],
  latin: ['Fewer, larger lots of 12 to 14 iugera, and 20 for richer colonists.', 'Colonists give up Roman citizenship for Latin rights. The town has its own magistrates and council, and raises its own soldiers for Rome.', 'Cosa'],
  guard: ['Three hundred families on a beach, with lots of 3 to 5 iugera.', 'They watch the coast and in return claim freedom from the legions. The town is small, and Rome is close.', 'Antium'],
  mature: ['Grandchildren of the first settlers, with a council house and a market hall.', 'You are a junior magistrate. Public works go out by contract, under sureties.', 'Puteoli in 105'],
  caesarian: ['Veterans on 10 to 12 iugera each, among people who were there before them.', 'You are an aedile. A charter in bronze says what every magistrate may do.', 'Urso'],
  post: ['A garrison beside an Iberian town that has its own elders.', 'You hold the post for a praetor, by his leave. Nobody votes here, and the money is the army’s.', 'Tarraco'],
  greek: ['A Greek city on a hill, older than Rome’s rule over it.', 'You are a leading citizen without office. A tenth of the grain goes to Rome through men who buy the right to collect it.', 'Agyrium in Cicero’s speeches'],
};
const TEXT = {
  terrain: ['The surveyors lay the grid along the slope and the drainage of the land.', 'Fields drain better: every allotment has better soil.'],
  cardinal: ['The augur orients the grid to the quarters of the sky.', 'The priests approve.'],
};
const option = (name, id, title, [lead, effect], checked, extra = '') => `<label class="found-option"><input type="radio" name="${name}" value="${id}" ${checked ? 'checked' : ''}><span><strong>${title}</strong>${lead ? `<small>${lead}</small>` : ''}${effect ? `<em>${effect}</em>` : ''}${extra}</span></label>`;
const kind = (id, i) => option('charter', id, upper(CHARTERS[id].name), KINDS[id], !i, `<small class="found-model">Rules after ${KINDS[id][2]}</small>`);
const years = id => yearsOf(id).map((y, i) => option('year', y, `${y} BCE`, [upper(CHARTERS[id].years[y]), ''], !i)).join('');

/** Opens the page for a world seed and resolves with `{charter, year, rite, auspices, landscape}` or null. */
export function foundingCeremony(seed, preset = null, regional = false) {
  const favourable = auspicesFavourable({ seed }), dialog = document.createElement('dialog'), ids = Object.keys(CHARTERS);
  dialog.className = 'campaign-briefing founding'; dialog.setAttribute('aria-labelledby', 'founding-title');
  dialog.innerHTML = `<p class="briefing-office">An imagined town</p><h1 id="founding-title">Which town, and when?</h1>
   <p class="found-lead">Its government follows the best known town of its kind. ${disc('invented', '<p>The town, its land and its people are invented.</p>')}</p>
   <fieldset><legend>${ico('farm', 22)}To be founded</legend>${ids.filter(id => CHARTERS[id].founds).map(kind).join('')}</fieldset>
   <fieldset><legend>${ico('forum', 22)}Already standing</legend>${ids.filter(id => !CHARTERS[id].founds).map(id => kind(id, 1)).join('')}</fieldset>
   <fieldset class="found-years"><legend>${ico('clepsydra', 22)}The year</legend><div>${years(ids[0])}</div></fieldset>
   <fieldset><legend>${ico('landscape', 22)}The land</legend><select id="survey-site" aria-label="Land of the town">${Object.entries(landscapes).map(([id,label])=>`<option value="${id}" ${suggestedLandscape(seed)===id?'selected':''}>${label}</option>`).join('')}<option value="classic">Older survey</option></select>
    <div class="survey-climate" aria-live="polite" hidden></div></fieldset>
   <fieldset class="found-only"><legend>${ico('road', 22)}The survey</legend>${option('rite', 'terrain', RITES.terrain.name, TEXT.terrain, true)}${option('rite', 'cardinal', RITES.cardinal.name, TEXT.cardinal)}</fieldset>
   <fieldset class="found-only"><legend>${ico('temple', 22)}Auspices</legend><p class="found-augur">At dawn the augur watches the sky from the templum. <b>${favourable ? 'The birds fly from the favourable side.' : 'The signs are unfavourable today.'}</b></p>
    ${option('auspices', 'proceed', 'Found today', favourable ? ['Plough the furrow at once.', 'The priests are satisfied.'] : ['Ignore the signs and plough the furrow at once.', 'The priests are offended.'], true)}
    ${option('auspices', 'wait', 'Wait for clear signs', ['Keep the colonists in camp until the birds are favourable.', 'They eat 300 measures of grain. The priests are content, and the poorer families grumble.'])}</fieldset>
   <div class="found-lots" hidden></div>
   <div class="found-actions"><button type="button" class="cta-quiet" data-found="cancel">Withdraw</button><button type="button" class="cta" data-found="lots"></button></div>`;
  document.body.append(dialog);
  const $ = selector => dialog.querySelector(selector), value = name => $(`input[name="${name}"]:checked`).value, go = $('.found-actions .cta'), lots = $('.found-lots');
  const step = (act, icon, label) => { go.dataset.found = act; go.innerHTML = `${ico(icon, 22)}${label}`; };
  /** The page as the chosen kind needs it: only a colony has a furrow to plough. */
  const settle = () => {
    const { founds } = CHARTERS[value('charter')]; lots.hidden = true;
    if (regional) {
      const {climate, district} = surveyEconomy(value('charter'), $('#survey-site').value);
      const note = $('.survey-climate');
      note.hidden = false;
      note.innerHTML = `<b>${ico(district[0],26)}${climate.region}</b><p>${climate.land} ${district[2]}</p>`;
    }
    for (const part of dialog.querySelectorAll('.found-only')) part.hidden = !founds;
    if (founds) step('lots', 'chronicle', 'Draw the lots'); else step('found', 'gate', 'Enter the town');
  };
  if (preset && ids.includes(preset.charter)) {
    $(`input[name="charter"][value="${preset.charter}"]`).checked = true;
    $('.found-years div').innerHTML = years(preset.charter);
    if (yearsOf(preset.charter).includes(preset.year)) $(`input[name="year"][value="${preset.year}"]`).checked = true;
  }
  settle();
  return new Promise(resolve => {
    const finish = result => { dialog.close(); dialog.remove(); resolve(result); };
    dialog.addEventListener('cancel', event => { event.preventDefault(); finish(null); });
    dialog.addEventListener('change', event => { if (event.target.name === 'charter') $('.found-years div').innerHTML = years(event.target.value); settle(); });
    dialog.addEventListener('click', event => {
      const action = event.target.closest('[data-found]')?.dataset.found;
      if (action === 'cancel') finish(null);
      else if (action === 'found') { const charter = value('charter'), { founds } = CHARTERS[charter]; finish({ charter, year: Number(value('year')), rite: founds ? value('rite') : 'terrain', auspices: founds ? value('auspices') : 'proceed', landscape: $('#survey-site').value }); }
      else if (action === 'lots') {
        const charter = CHARTERS[value('charter')], rows = Array.from({ length: 20 }, (_, id) => { const landed = id % charter.landedEvery === charter.landedEvery - 1; return [id + 1, landed ? charter.largeLot : charter.smallLot + id % 3, landed]; });
        lots.innerHTML = `<p>Each colonist draws a lot from the urn; the surveyors mark the allotments on the bronze map of the territory.</p><ol>${rows.map(([n, area, landed]) => `<li class="${landed ? 'landed' : ''}"><b>${n}</b>${area} iugera${landed ? ' · richer colonists' : ''}</li>`).join('')}</ol>`;
        lots.hidden = false; step('found', 'farm', 'Plough the furrow');
        lots.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    });
    dialog.showModal();
  });
}
