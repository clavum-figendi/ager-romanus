import { PLACES } from './title-map.js';
import { campaignPainting } from './campaign-art.js';

// A card fetches its picture when it comes into the strip; the rest follow, at low priority, once the page stands.
const paint = image => { if (image.dataset.painting) { image.src = image.dataset.painting; delete image.dataset.painting; } };
let watcher = null;
function pictures(strip) {
  watcher?.disconnect(); const images = [...strip.querySelectorAll('img')];
  if (typeof IntersectionObserver === 'undefined') { images.forEach(paint); return; }
  watcher = new IntersectionObserver(entries => { for (const x of entries) if (x.isIntersecting) { watcher.unobserve(x.target); paint(x.target.querySelector('img')); } }, { root: strip });
  for (const card of strip.children) watcher.observe(card);
  const rest = () => setTimeout(() => { for (const image of images) if (image.dataset.painting) { image.fetchPriority = 'low'; paint(image); } }, 1500);
  if (document.readyState === 'complete') rest(); else addEventListener('load', rest, { once: true });
}
// Keep the strip and its scroll position when changing office or campaign rules.
const ordered = [...PLACES].sort((a, b) => Number(b.id === 'ostia') - Number(a.id === 'ostia'));
export function showTowns(options, place) {
  const strip = document.querySelector('#towns');
  const towns = ordered.filter(p => p.scenarios.some(id => options.some(o => o.value === id)));
  const key = towns.map(t => t.id).join(' ');
  if (strip.dataset.towns !== key) {
    strip.dataset.towns = key;
    strip.replaceChildren(...towns.map(p => {
      const button = document.createElement('button');
      button.dataset.town = p.id;
      const image = document.createElement('img');
      image.alt = '';
      image.dataset.painting = campaignPainting(p.scenarios[0], p.id);
      const name = document.createElement('span');
      name.textContent = p.name;
      button.append(image, name);
      return button;
    }));
    pictures(strip);
  }
  for (const b of strip.children) {
    const active = b.dataset.town === place?.id;
    b.setAttribute('aria-pressed', active);
    if (active && strip.clientWidth) {
      const x = b.offsetLeft - strip.scrollLeft;
      if (x < -1 || x + b.offsetWidth > strip.clientWidth + 1)
        strip.scrollLeft = b.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2;
    }
  }
}

export function bindGallery(choosePlace) {
  const welcome = document.querySelector('#welcome');
  const atlas = welcome.querySelector('#town-atlas');
  const strip = welcome.querySelector('#towns');
  welcome.querySelector('#show-map').onclick = () => atlas.showModal();
  function fold(except) {
    for (const d of welcome.querySelectorAll('details[open]:is(.lesson-ladder,.office-picker,.welcome-options)')) {
      if (d !== except) d.open = false;
    }
  }
  welcome.addEventListener('click', event => {
    const target = event.target;
    const town = target.closest('[data-town]');
    if (town) choosePlace(town.dataset.town);
    const turn = target.closest('[data-turn]');
    if (turn && strip.firstElementChild) {
      const stride = strip.firstElementChild.offsetWidth + parseFloat(getComputedStyle(strip).gap);
      const end = strip.scrollWidth - strip.clientWidth, dir = Number(turn.dataset.turn);
      const page = Math.max(1, Math.round(strip.clientWidth / stride)) * stride;
      strip.scrollTo({ left: dir > 0 && strip.scrollLeft >= end - 1 ? 0 :
        dir < 0 && strip.scrollLeft < 1 ? end : strip.scrollLeft + page * dir });
    }
    if (target.closest('[data-place],[data-scenario]')) atlas.close();
    fold(target.closest('.lesson-ladder,.office-picker,.welcome-options'));
    if (target.closest('[data-lesson]')) fold();
  });
  welcome.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && !atlas.open) fold();
    if (ev.target.closest('[data-place]') && ['Enter',' '].includes(ev.key)) atlas.close();
  });
  atlas.addEventListener('change', ev => { if (ev.target.id === 'place-select') atlas.close(); });
}
