import {appointed} from './civic-year.js';
import { escapeHTML as e, fullDate } from './view.js';
import { ico } from './icons.js';
import { mandateOf, mandates, pledgeStatus, promiseReward, promisePenalty } from './public-promise.js';
export { mandates, pledgeStatus };
/** Whether a start has a year of magistrates, and with it the households and offices that a government stands on: every built-in town, an imagined colony, and a town of a content pack that brings its own constitution. */
export const magistrates = (scenario, content) => scenario === 'generated-colony' || Object.hasOwn(mandates, scenario) || !!content?.government?.constitutions.some(c => c.scenario === scenario);

// Campaign bargaining blocs, not claims about historical party membership.
const platforms = {
  colony:['owners','tenants'], harbor:['owners','tenants'], 'wartime-218':['civic','tenants'],
  'cosa-218':['civic','tenants'], 'fregellae-209':['owners','tenants'], 'sicily-agyrium':['owners','tenants'],
  'tarracina-329':['tenants','owners'], 'fregellae-328':['civic','owners'],
  'alba-fucens-303':['civic','tenants'], 'paestum-273':['civic','owners'], 'placentia-218':['civic','tenants'],
  'brundisium-244':['owners','civic'], 'aquileia-181':['tenants','owners'], 'tarraco-218':['civic','tenants'],
  'puteoli-194':['civic','owners'], 'carteia-171':['tenants','owners'], 'narbo-118':['civic','owners'],
  'corinth-44':['civic','owners'], 'carthage-122':['tenants','owners'], 'palma-123':['civic','owners'],
  'sinope-45':['owners','tenants'], 'lugdunum-43':['tenants','owners'],
  'luna-177':['owners','tenants'], 'copia-193':['owners','tenants'], 'turris-41':['civic','owners'], 'buthrotum-43':['civic','tenants'], 'aleria-81':['owners','tenants'], 'equestris-45':['owners','tenants'], 'muranum-132':['tenants','owners'],
};
const appeal = {
  owners:'Defend property · Council +12, households −10, priests −3',
  tenants:'Protect tenants · Households +15, council −15',
  civic:'Civic duties · Priests +10, households +2, council −3',
};
const incumbent = w => w.society.actors.find(a=>a.id===w.society.player);
export function pledgeOrder(w,choice) {
  if(appointed(w)||w.constitution)return null;
  const policy = platforms[w.options.scenario]?.[choice-1];
  if (!policy || incumbent(w).platform === policy) return null;
  return {type:'society.platform',candidate:w.society.player,policy};
}

export function pledgePanel(w, deadline) {
  const mandate = mandateOf(w), aims = !!w.constitution && !w.promise?.pledge;
  if (!mandate || !w.settlement || w.options.information === 'strict') return '';
  const ended = w.day >= deadline, chosen = w.promise?.pledge;
  if (!chosen && ended) return '';
  const paths = (chosen ? [chosen] : [1,2]).map(choice => {
    const status = pledgeStatus(w, choice);
    if (!status) return '';
    // "100 of 95 percent" reads as a sum gone wrong: a target already met is stated with what it needs.
    const targets = status.targets.map(t => {
      const share = t.label.startsWith('percent '), unit = share ? '%' : '', label = e(share ? t.label.slice(8) : t.label);
      const value = t.value.toLocaleString('en') + unit, target = t.target.toLocaleString('en') + unit, met = t.value >= t.target;
      return `<li>${ico(met ? 'check' : 'target',18)} ${met || share ? `${value} ${label} · needs ${target}` : `${value} of ${target} ${label}`}</li>`;
    }).join('');
    if (aims) return `<article><strong>${status.kept ? ico('check',18) + ' ' : ''}${e(status.name)}</strong><ul>${targets}</ul></article>`;
    const policy=platforms[w.options.scenario][choice-1];
    const backing=!chosen||ended||appointed(w)||w.constitution?'':`<p class="small">${appeal[policy]}<br>${incumbent(w).platform===policy?'Already adopted':`<button class="secondary" data-back-pledge>Adopt this platform${incumbent(w).platform?' · replaces current appeal, −2 legitimacy':''}</button>`}</p>`;
    return `<article><strong>${e(status.name)}</strong><ul>${targets}</ul>${chosen ? '<b>' + (ended ? status.kept ? 'Promise kept' : 'Promise broken' : status.kept ? 'On course' : 'Still to do') + '</b>' : '<button class="secondary" data-pledge="' + choice + '">Make this promise</button>'}${backing}</article>`;
  });
  if (aims) return `<h3>${ico('laurel', 22)}${e(mandate[0])}</h3><p>Two things that the town might set itself in these years. You need not choose: whoever works for the one does not give up the other.</p><div class="pledges">${paths.join('')}</div>`;
  return `<h3>${ico('laurel', 22)}${e(mandate[0])}</h3><p>${chosen ? 'Both targets are judged on ' + fullDate(w, deadline) + '.' : 'Choose one additional objective for this campaign. Both targets must hold at the end. The choice is final.'} ${w.constitution ? 'Keep it, and your name and the men who sway votes go with you; break it, and you lose more than you would have won.' : `Each constituency gains up to ${promiseReward} support for success or loses up to ${promisePenalty} for failure.`}</p><div class="pledges">${paths.join('')}</div>`;
}
