// Browse the same openings as the map, ordered by historical date. In an
// imagined town the player can still change the charter and year at foundation.
import { RECORDS } from './polity/state.js';
import { CHARTERS, yearsOf } from './founding.js';
import { TOWNS } from './towns.js';
import { placeOf } from './title-map.js';
import { escapeHTML as e } from './view.js';
import { upper } from './kernel.js';
import { ico } from './icons.js';
import { campaignPainting } from './campaign-art.js';
import { sceneArtURL } from './city-sprites.js';

const periods = [
  ['All years', () => true],
  ['303–219 BCE', x => x.year >= 219],
  ['218–201 BCE', x => x.year <= 218 && x.year >= 201],
  ['200–101 BCE', x => x.year < 201 && x.year > 100],
  ['100–40 BCE', x => x.year <= 100],
  ['Imagined', x => x.charter],
];

export function openingsFor(scenarios, later = true) {
  const openings = [];
  for (const record of RECORDS) {
    const charter = record.id.startsWith('generated-') ? record.id.slice(10) : null;
    const scenario = charter ? 'generated-colony' : record.scenario;
    if (!scenarios.includes(scenario)) continue;
    const place = placeOf(scenario);
    const era = (TOWNS[scenario]?.eras ?? []).findIndex(x => x.start === record.startBCE) + 1;
    if (era && !later) continue;
    const name = charter ? upper(CHARTERS[charter].name) : place.name;
    const years = charter ? yearsOf(charter) : [record.startBCE];
    for (const year of years) {
      openings.push({ id:record.id, year, scenario, era, name, charter, place:place?.id, art:CHARTERS[charter]?.picture,
        role:record.player.role, summary:record.summary, region:place?.region ?? 'Imagined' });
    }
  }
  return openings.sort((a, b) => b.year - a.year || Number(!!a.charter) - Number(!!b.charter) || a.name.localeCompare(b.name));
}

export function showYears(openings, choose) {
  const dialog = document.createElement('dialog');
  dialog.id = 'campaign-years';
  dialog.setAttribute('aria-labelledby', 'years-title');
  dialog.innerHTML = `<header><div><small>The Roman Republic</small><h2 id="years-title">Choose a year</h2></div>
    <button aria-label="Close" data-back>${ico('close', 22)}</button></header>
    <div class="year-tools"><input type="search" aria-label="Find a town, role or year" placeholder="Town, role or year…">
    <select aria-label="Period">${periods.map(([s],i) => `<option value="${i}">${s}</option>`).join('')}</select>
    <button data-lots>${ico('dice',22)} Draw lots</button></div>
    <div class="year-results"></div>`;
  const input = dialog.querySelector('input'), select = dialog.querySelector('select');
  const results = dialog.querySelector('.year-results'), lots = dialog.querySelector('[data-lots]');
  let matches = [];
  const draw = () => {
    const terms = input.value.toLowerCase().trim().split(/\s+/);
    const period = periods[select.value][1];
    matches = openings.filter(x => {
      const description = [x.name, x.year, 'BCE', x.region, x.role, x.summary].join(' ').toLowerCase();
      return period(x) && terms.every(t => description.includes(t));
    });
    lots.disabled = !matches.length;
    results.innerHTML = matches.map((x, i) => {
      const illustration = x.art;
      const art = (illustration && sceneArtURL(illustration)) || campaignPainting(x.scenario,x.place,x.era ? x.year : null);
      return `<button data-index="${i}">${art ? `<img alt="" loading="lazy" src="${art}">` : ''}
        <span class="year-name"><small>${x.year} BCE${x.charter ? ' · Imagined' : ''}</small>
        <strong>${e(x.name)}</strong></span><span class="year-description"><b>${e(x.role)}</b>${e(x.summary)}</span>
        ${ico('forward',22)}</button>`;
    }).join('') || '<p role="status">No openings match. Try another date or a shorter name.</p>';
    results.scrollTop = 0;
  };
  input.oninput = select.onchange = draw;
  dialog.onclick = event => {
    const b = event.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-back')) { dialog.close(); return; }
    const selected = b === lots ? matches[Math.floor(Math.random() * matches.length)] : matches[b.dataset.index];
    if (selected) { dialog.close(); choose(selected); }
  };
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  draw();
  dialog.showModal();
}
