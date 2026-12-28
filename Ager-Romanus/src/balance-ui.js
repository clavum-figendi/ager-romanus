// A hanging balance. Only the two tray loads affect the beam. The pans
// counter-rotate around the pins so that the cords always hang vertically.
// Intermediate arrangements never reach the journal.
import { ico } from './icons.js';
import { escapeHTML as e } from './view.js';

const brass = 'url(#balance-brass)', copper = 'url(#balance-copper)';
const stops = colors => colors.map((c,i) => `<stop offset="${i/(colors.length-1)}" stop-color="#${c}"/>`).join('');
const metal = (name, colors) => `<linearGradient id="${name}">${stops(colors.split(' '))}</linearGradient>`;
function pan(x, side) {
  return `<g class="pan" style="transform-origin:${x}px 76px">
    <g transform="translate(${x} 76)">
      <g fill="none" stroke="#d3ad69" stroke-width="2">
        <circle r="6"/><path d="M0 5V110 M0 5L-81 120 M0 5L81 120"/>
      </g>
      <ellipse cy="118" rx="83" ry="12" fill="#60422c" stroke="#fdd899" stroke-width="2"/>
      <g data-tray="${side}"></g>
      <path d="M-83 118Q0 139 83 118Q67 144 0 146Q-67 144 -83 118" fill="${brass}" stroke="#81552b"/>
      <path d="M-83 118Q0 139 83 118" fill="none" stroke="#ffe0a2" stroke-width="3"/>
      <path d="M-6 146h12l-6 7Z" fill="#e1ae65"/>
    </g></g>`;
}
const beam = `<svg viewBox="0 0 540 290" aria-hidden="true" focusable="false">
  <defs>
    ${metal('balance-brass','77491e d8a84f f5d593 986334 c18b3b ffdf99 955c23')}
    ${metal('balance-copper','7a3d26 b66943 e39965 8e4a2d 72391f')}
    ${metal('balance-stone','2a443e 9cad98 d0debf 839e92 384c47')}
  </defs>
  <ellipse cx="270" cy="266" rx="220" ry="14" fill="#120c0888"/>
  <path d="M215 260h110l-15-9h-18l-9-28V78h-26v145l-9 28h-18Z" fill="${brass}" stroke="#422712" stroke-width="2"/>
  <rect x="208" y="260" width="124" height="9" rx="4" fill="${copper}"/>
  <rect x="245" y="219" width="50" height="9" rx="3" fill="${brass}"/>
  <rect x="250" y="211" width="40" height="7" rx="3" fill="${copper}"/>
  <path d="M216 39Q270 4 324 39" stroke="#bd915c" fill="none"/>
  ${Array.from({ length: 11 }, (_, i) => `<path transform="rotate(${(i-5)*8} 270 106)" d="M270 25v${i===5?13:6}" stroke="#ffdc99" stroke-width="${i===5?3:1}"/>`).join('')}
  <g class="beam">
    <path d="M270 27l-6 46h12Z" fill="#ffdd80"/>
    <path d="M109 73L270 65L431 73V79L270 87L109 79Z" fill="${brass}" stroke="#7f512c"/>
    <path d="M113 74L270 66L427 74" stroke="#ffe2a0" fill="none"/>
    <circle cx="270" cy="76" r="16" fill="${copper}" stroke="#eec17b" stroke-width="2"/>
    <circle cx="270" cy="76" r="8" fill="${brass}" stroke="#613821" stroke-width="2"/>
    ${pan(109,'L')}${pan(431,'R')}
  </g>
</svg>`;

function load(weights, reference) {
  const count = weights.length + Number(!!reference);
  if (!count) return '';
  const row = reference ? [reference, ...weights] : weights;
  return row.map((value,i) => {
    const sample = reference && i === 0;
    const h = 16 + Math.sqrt(value)*5;
    const x = (i - (count-1)/2) * Math.min(37,130/count);
    const y = 121 - h, r = Math.min(17, 61/count);
    return `<g transform="translate(${x} ${y})">
      <path d="M${-r} 0v${h}q${r} 7 ${r*2} 0V0Z" fill="${sample ? copper : 'url(#balance-stone)'}" stroke="#2b2319"/>
      <ellipse rx="${r}" ry="4" fill="${sample ? '#efb277' : '#c3cab0'}" stroke="#372c1e"/>
      <text y="${h*.62+5}" font-size="${count>4?12:15}" font-weight="bold" text-anchor="middle" fill="#180f0b">${value}</text>
    </g>`;
  }).join('');
}

export function weigh(dialog, { scale, id, name }, { certify, back, sound }) {
  const { weights, target, bonus } = scale;
  const positions = weights.map(() => '-');
  const controls = weights.map((v,i) => `<div>
    <button data-side="L" data-weight="${i}" aria-label="Left pan, weight ${v}">←</button>
    <strong>${v}</strong>
    <button data-side="R" data-weight="${i}" aria-label="Right pan, weight ${v}">→</button>
  </div>`).join('');
  dialog.innerHTML = `<section class="weighing">
    <div class="seal-tools"><span>Under your seal · ${e(name)}</span><button aria-label="Back to bargain" data-return>${ico('close',24)}</button></div>
    <div class="scale-work"><div class="scales-art">
      <h2 tabindex="-1" id="seal-title">At the balance</h2>
      ${beam}
      <output aria-live="polite"></output>
    </div><div class="scale-orders">
      <h3>Match the bronze</h3>
      <p>The piece on the left weighs <b>${target}</b> local units. Balance the pans to earn <b>${bonus} extra coins</b> if the sale makes a profit.</p>
      <p>Put each weight on either pan. Press the same arrow again to take it off.</p>
      <div class="weight-rack" aria-label="Weights">${controls}</div>
      <button class="witness" disabled>Confirm the weight</button>
      <button data-return>Back to the bargain</button>
    </div></div></section>`;
  const root = dialog.querySelector('.weighing');
  const confirm = root.querySelector('.witness');
  function paint() {
    const tray = side => weights.filter((v,i) => positions[i] === side);
    const left = tray('L'), right = tray('R');
    const a = left.reduce((n,v) => n + v, target), b = right.reduce((n,v) => n + v, 0);
    // Positive rotation lowers the right pan. The stirrup limits the tilt.
    const angle = Math.atan((b-a)/13)*180/Math.PI;
    root.style.setProperty('--tilt', Math.max(-15,Math.min(15,angle)) + 'deg');
    root.querySelector('[data-tray=L]').innerHTML = load(left, target);
    root.querySelector('[data-tray=R]').innerHTML = load(right, 0);
    root.querySelector('output').textContent = `Left ${a}   ·   ${a===b ? 'Balanced' : (a>b?'Left':'Right') + ' heavier by ' + Math.abs(a-b)}   ·   Right ${b}`;
    for (const b of root.querySelectorAll('[data-side]')) b.setAttribute('aria-pressed', positions[b.dataset.weight] === b.dataset.side);
    confirm.disabled = a !== b;
  }
  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-return')) back();
    if (button === confirm && !confirm.disabled) certify({type:'polity.seal', id, act:'weigh', pans:positions.join('')});
    if (button.dataset.side) {
      const {weight, side} = button.dataset;
      positions[weight] = positions[weight] === side ? '-' : side;
      sound.select('forge');
      paint();
    }
  });
  paint();
  dialog.scrollTop = 0;
  root.querySelector('h2').focus({preventScroll:true});
}
