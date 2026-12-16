import { escapeHTML as e } from './view.js';
import { ico } from './icons.js';
import { mandates, pledgeStatus, promiseReward, promisePenalty } from './public-promise.js';
export { mandates, pledgeStatus };

export function pledgePanel(w, deadline) {
  const mandate = mandates[w.options.scenario];
  if (!mandate || !w.settlement || w.options.information === 'strict') return '';
  const ended = w.day >= deadline, chosen = w.promise?.pledge;
  if (!chosen && ended) return '';
  const paths = (chosen ? [chosen] : [1,2]).map(choice => {
    const status = pledgeStatus(w, choice);
    if (!status) return '';
    const targets = status.targets.map(t => `<li>${ico(t.value >= t.target ? 'check' : 'target',18)} ${t.value.toLocaleString('en')} of ${t.target.toLocaleString('en')} ${e(t.label)}</li>`).join('');
    return `<article><strong>${e(status.name)}</strong><ul>${targets}</ul>${chosen ? '<b>' + (ended ? status.kept ? 'Promise kept' : 'Promise broken' : status.kept ? 'On course' : 'Still to do') + '</b>' : '<button class="secondary" data-pledge="' + choice + '">Make this promise</button>'}</article>`;
  });
  return `<h3>${e(mandate[0])}</h3><p>${chosen ? 'Both targets are judged on day ' + deadline + '.' : 'Choose one additional objective for this campaign. Both targets must hold at the end. The choice is final.'} Each constituency gains up to ${promiseReward} support for success or loses up to ${promisePenalty} for failure.</p><div class="pledges">${paths.join('')}</div>`;
}
