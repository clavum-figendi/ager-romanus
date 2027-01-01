// The same openings reached by town, by year or by the life a player wants.
// The catalogue reads the active scenario list. It never has to build a town.
import { CHARTERS, yearsOf } from './founding.js';
import { TOWNS } from './towns.js';
import { PITCH, placeOf } from './title-map.js';
import { recordFor } from './polity/state.js';
import { campaignPainting } from './campaign-art.js';
import { sceneArtURL } from './city-sprites.js';
import { ico } from './icons.js';
import { escapeHTML as e } from './view.js';
import { upper } from './kernel.js';
import { translate } from './localization.js';

export function openings(db, scenarios, { later = true, governed = true } = {}) {
  const rows = [];
  for (const scenario of scenarios) {
    const s = db.scenarios[scenario], place = placeOf(scenario);
    const add = (year, era, charter = null) => {
      const founding = charter && { charter, year };
      const record = governed && recordFor({ scenario, founding }, year, db);
      const kind = CHARTERS[charter], alt = TOWNS[scenario]?.eras?.[era - 1];
      const town = kind ? upper(kind.name) : place?.name ?? s.name.split(' · ')[0];
      const region = kind ? 'Imagined town' : place?.region ?? s.geography;
      const title = alt?.name ?? (kind ? upper(kind.years[year]) : s.name.split(' · ')[1]);
      const role = record?.player?.role || (kind ? 'An imagined town' : db.offices[s.office]?.name);
      const text = record?.summary || alt?.blurb || PITCH[scenario] || s.geography;
      rows.push({ id: record?.id, scenario, era, founding, place: place?.id, town, region, year, title, role, text });
    };
    if (scenario === 'generated-colony') {
      for (const id of Object.keys(CHARTERS)) for (const year of yearsOf(id)) add(year, 0, id);
    } else if (s) {
      add(s.startYearBCE, 0);
      if (later) TOWNS[scenario]?.eras?.forEach((a, i) => add(a.start, i + 1));
    }
  }
  return rows.sort((a, b) => b.year - a.year || a.town.localeCompare(b.town));
}

// Ask for the picture of the visible opening only. The other plates can remain packed.
export function openingPicture({ scenario, era, year, founding }) {
  const key = CHARTERS[founding?.charter]?.picture;
  return (key && sceneArtURL(key)) || campaignPainting(scenario, placeOf(scenario)?.id, era ? year : null);
}
const years = y => y > 0 ? y + ' BCE' : (1 - y) + ' CE';
const bands = [
  ['All years', () => true],
  ['Before Hannibal', y => y > 218],
  ['War with Hannibal', y => y <= 218 && y >= 201],
  ['Expansion overseas', y => y < 201 && y > 133],
  ['The late Republic', y => y <= 133]
];

/** Choosing a year sets the title page, including the founding ceremony. Begin still starts the game. */
export function browseYears(rows, start, choose) {
  if (!rows.length) return;
  const fold = text => text.toLowerCase().normalize('NFD').replace(/\p{Mark}/gu, '');
  const forms = text => [...new Set([fold(text), fold(translate(text))])];
  const index = rows.map(r => {
    const names = forms(r.town);
    const detail = [years(r.year), r.role, r.title, r.region, r.text].filter(Boolean).flatMap(forms);
    return { names, words: [...names, ...detail].join(' ') };
  });
  const dialog = document.createElement('dialog');
  dialog.className = 'openings';
  dialog.setAttribute('aria-labelledby', 'years-name');
  dialog.innerHTML = `<header><span class="emblem">${ico('fasti', 34)}</span><h2 id="years-name">Lives of the Republic</h2>
    <button class="lot" type="button" data-lot>${ico('dice',24)}Draw lots</button>
    <button type="button" data-leave aria-label="Close years">${ico('close',24)}</button></header>
    <div class="opening-filters">
      <input type="search" aria-label="Find a town, role or year" placeholder="Town, role or year…" autocomplete="off">
      <select aria-label="Period">${bands.map(([name], i) => `<option value="${i}">${name}</option>`).join('')}</select>
      <select aria-label="Kind of town"><option value="">All towns</option><option value="named">Historical towns</option><option value="imagined">Imagined towns</option></select>
    </div>
    <div class="life-list" aria-label="Starting years"></div>
    <div class="life-view" aria-live="polite"></div>`;
  const $ = sel => dialog.querySelector(sel);
  const list = $('.life-list'), detail = $('.life-view'), search = $('input');
  const [period, kind] = dialog.querySelectorAll('select');
  let picked = start, shown = [];
  function see(i, scroll) {
    list.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed', 'false');
    picked = i;
    const row = rows[i], b = list.querySelector(`[data-life="${i}"]`);
    detail.scrollTop = 0;
    $('[data-lot]').disabled = shown.length < 2;
    if (!row) {
      detail.innerHTML = '<p>No opening matches. Try another year or role.</p><button class="cta" data-clear>Clear filters</button>';
      return;
    }
    b.setAttribute('aria-pressed', 'true');
    if (scroll) list.scrollTop = b.offsetTop - (list.clientHeight - b.offsetHeight) / 2;
    const art = openingPicture(row);
    detail.innerHTML = `<div class="life-scroll"><div class="life-land">${art ? `<img alt="" src="${art}">` : ''}
      <div><small>${e(row.region)} · ${years(row.year)}</small><h3>${e(row.town)}</h3></div></div>
      <div class="life-words"><b>${e(row.role)}</b><p>${e(row.text)}</p>
      ${row.title ? `<i>${e(row.title)}</i>` : ''}</div></div>
      <button class="cta" data-choose>Choose this life →</button>`;
  }
  function filter() {
    const terms = fold(search.value).trim().split(/\s+/), test = bands[+period.value][1];
    shown = [];
    list.innerHTML = rows.map((r, i) => {
      if (!test(r.year) || kind.value && (kind.value === 'imagined') !== !!r.founding ||
          !terms.every(term => /^\d+$/.test(term) ? String(r.year) === term : index[i].words.includes(term))) return '';
      shown.push(i);
      return `<button data-life="${i}" aria-pressed="false"><time>${years(r.year)}</time><span>${e(r.town)}<small>${e(r.role)}</small></span></button>`;
    }).join('');
    // Prefer the name of a town to a passing mention of it in another town's story.
    const startsHere = i => index[i].names.some(name => name.startsWith(terms[0]));
    const keep = shown.includes(picked) ? picked : shown[0];
    see(keep === undefined || startsHere(keep) ? keep : shown.find(startsHere) ?? keep, true);
  }
  dialog.oninput = filter;
  dialog.onclick = event => {
    const b = event.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-leave')) dialog.close();
    if (b.hasAttribute('data-choose')) { dialog.close(); choose(rows[picked]); }
    if (b.hasAttribute('data-life')) see(+b.dataset.life, false);
    if (b.hasAttribute('data-clear')) { search.value = kind.value = ''; period.selectedIndex = 0; filter(); }
    if (b.hasAttribute('data-lot')) {
      const rest = shown.filter(i => i !== picked);
      if (rest.length) see(rest[Math.floor(Math.random() * rest.length)], true);
    }
  };
  dialog.addEventListener('keydown', ev => {
    if (ev.isComposing) return;
    if (ev.target === search) {
      if (ev.key === 'Escape') { ev.preventDefault(); dialog.close(); }
      if (ev.key === 'ArrowDown' && shown.length) {
        ev.preventDefault();
        list.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
      }
      return;
    }
    if (!['ArrowDown', 'ArrowUp'].includes(ev.key) || !ev.target.closest('.life-list')) return;
    ev.preventDefault();
    const i = shown[shown.indexOf(picked) + (ev.key === 'ArrowDown' ? 1 : -1)];
    if (i !== undefined) { see(i, true); list.querySelector('[aria-pressed=true]').focus({ preventScroll: true }); }
  });
  document.body.append(dialog);
  dialog.onclose = () => dialog.remove();
  dialog.showModal();
  filter();
}
