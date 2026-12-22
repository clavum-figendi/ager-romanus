// The founding ceremony: choose the charter, the orientation of the survey and whether to wait for
// the auspices, then draw the lots for the allotments. Resolves with the founding option, or null
// if the commissioners withdraw.
import {landscapes,suggestedLandscape} from './survey.js';
import { ico } from './icons.js';
import { CHARTERS, RITES, auspicesFavourable } from './founding.js';

const TEXT = {
  citizen: ['About 300 Roman families on small lots of 5 to 7 iugera, as at the maritime colonies of 194 BCE.', 'Colonists keep full citizenship; common households trust the council. Small plots feed fewer people from the land.'],
  latin: ['Fewer, larger lots of 12 to 14 iugera, and 20 for richer colonists, as at Copia and Vibo.', 'The estates feed the town better; landed families gain weight in the council. Colonists give up Roman citizenship for Latin rights.'],
  terrain: ['The surveyors lay the grid along the slope and the drainage of the land.', 'Fields drain better: soil quality +4 on every allotment.'],
  cardinal: ['The augur orients the grid to the quarters of the sky.', 'The priesthood approves: +8 support.'],
};

const option = (name, id, title, [lead, effect], checked) => `<label class="found-option"><input type="radio" name="${name}" value="${id}" ${checked ? 'checked' : ''}><span><strong>${title}</strong><small>${lead}</small><em>${effect}</em></span></label>`;

/** Opens the ceremony for a world seed and resolves with `{charter, rite, auspices, landscape}` or null. */
export function foundingCeremony(seed) {
  const favourable = auspicesFavourable({ seed }), dialog = document.createElement('dialog');
  dialog.className = 'campaign-briefing founding'; dialog.setAttribute('aria-labelledby', 'founding-title');
  dialog.innerHTML = `<p class="briefing-office">Tresviri coloniae deducendae · 194 BCE</p><h1 id="founding-title">Found the colony</h1>
   <p class="found-lead">The Senate has voted a colony and named you among the three commissioners who lead it out. Before the colonists are enrolled, settle how the town will be founded.</p>
   <fieldset><legend>${ico('landscape', 22)}The site</legend><select id="survey-site" aria-label="Site of the colony">${Object.entries(landscapes).map(([id,label])=>`<option value="${id}" ${suggestedLandscape(seed)===id?'selected':''}>${label}</option>`).join('')}<option value="classic">Older survey</option></select><p class="found-augur">An invented landscape, drawn for this colony.</p></fieldset>
   <fieldset><legend>${ico('council', 22)}Charter</legend>${option('charter', 'citizen', CHARTERS.citizen.name, TEXT.citizen, true)}${option('charter', 'latin', CHARTERS.latin.name, TEXT.latin)}</fieldset>
   <fieldset><legend>${ico('road', 22)}The survey</legend>${option('rite', 'terrain', RITES.terrain.name, TEXT.terrain, true)}${option('rite', 'cardinal', RITES.cardinal.name, TEXT.cardinal)}</fieldset>
   <fieldset><legend>${ico('temple', 22)}Auspices</legend><p class="found-augur">At dawn the augur watches the sky from the templum. <b>${favourable ? 'The birds fly from the favourable side.' : 'The signs are unfavourable today.'}</b></p>
    ${option('auspices', 'proceed', 'Found today', favourable ? ['Plough the furrow at once.', 'The priesthood is satisfied: +2 support.'] : ['Ignore the signs and plough the furrow at once.', 'The priesthood is offended: −8 support.'], true)}
    ${option('auspices', 'wait', 'Wait for clear signs', ['Keep the colonists in camp until the birds are favourable.', 'They eat 300 grain from the stores; priesthood +6, common households −4.'])}</fieldset>
   <div class="found-lots" hidden></div>
   <div class="found-actions"><button type="button" class="cta-quiet" data-found="cancel">Withdraw</button><button type="button" class="cta" data-found="lots">${ico('chronicle', 22)}Draw the lots</button></div>`;
  document.body.append(dialog);
  return new Promise(resolve => {
    const choice = () => Object.fromEntries(['charter', 'rite', 'auspices'].map(k => [k, dialog.querySelector(`input[name="${k}"]:checked`).value]));
    const finish = value => { dialog.close(); dialog.remove(); resolve(value); };
    dialog.addEventListener('cancel', event => { event.preventDefault(); finish(null); });
    dialog.addEventListener('change', () => { dialog.querySelector('.found-lots').hidden = true; dialog.querySelector('.found-actions .cta').dataset.found = 'lots'; dialog.querySelector('.found-actions .cta').innerHTML = `${ico('chronicle', 22)}Draw the lots`; });
    dialog.addEventListener('click', event => {
      const action = event.target.closest('[data-found]')?.dataset.found;
      if (action === 'cancel') finish(null);
      else if (action === 'found') finish({...choice(),landscape:dialog.querySelector('#survey-site').value});
      else if (action === 'lots') {
        const charter = CHARTERS[choice().charter], lots = dialog.querySelector('.found-lots');
        const rows = Array.from({ length: 20 }, (_, id) => { const landed = id % charter.landedEvery === charter.landedEvery - 1; return [id + 1, landed ? charter.largeLot : charter.smallLot + id % 3, landed]; });
        lots.innerHTML = `<p>Each colonist draws a lot from the urn; the surveyors mark the allotments on the bronze map of the territory.</p><ol>${rows.map(([n, area, landed]) => `<li class="${landed ? 'landed' : ''}"><b>${n}</b>${area} iugera${landed ? ' · richer colonists' : ''}</li>`).join('')}</ol>`;
        lots.hidden = false;
        const go = event.target.closest('[data-found]'); go.dataset.found = 'found'; go.innerHTML = `${ico('farm', 22)}Plough the furrow`;
        lots.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    });
    dialog.showModal();
  });
}
