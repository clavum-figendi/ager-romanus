import { nameOf } from './settlement-story.js';
import { caseOfDecision, orders, firstFree } from './polity/desk.js';
import { you } from './polity/state.js';
import {testimony} from './residents.js';
import {expiryTerms,targetedRelief} from './civic-costs.js';
// Run only the immediate answer on a disposable town. No future turns,
// random events or changes to the player's journal enter this comparison.
import {command,validateCommand} from './sim.js';
import {trialWorld} from './trial-world.js';
import {escapeHTML as e} from './view.js';
import {SIGNS} from './signs.js';

const signed = n => n > 0 ? '+' + n : '−' + Math.abs(n);
export function answerEffects(w,cmd) {
  const after = trialWorld(w);
  if (!command(after,cmd).ok) return [];
  const changes = [];
  const show = (name,a,b) => {
    if (Number.isFinite(a) && Number.isFinite(b) && a !== b) changes.push(name+' '+signed(b-a));
  };
  for (const [field,label] of Object.entries({
    treasury:SIGNS.chest.name,grain:SIGNS.store.name,timber:SIGNS.timber.name,stone:SIGNS.stone.name,population:SIGNS.people.name,
    activeLevy:'On levy',labor:'Free workers',housing:'Housing'
  })) show(label,w[field],after[field]);
  for (const [i,f] of w.factions.entries()) show(f.name,f.support,after.factions[i].support);
  for (const [i,c] of w.cohorts.entries()) show(c.name+' debt',c.debt,after.cohorts[i].debt);
  const old = w.settlement, next = after.settlement;
  show('Unpaid contingents',old?.world?.arrears,next?.world?.arrears);
  show('Career points',old?.story?.career?.points,next?.story?.career?.points);
  for (const [i,p] of (old?.story?.people ?? []).entries()) {
    show(nameOf(w,p.role)+' favour',p.favour,next.story.people[i]?.favour);
  }
  if (w.options.information !== 'strict') {
    const trust = w.neighbors.map((n,i) => after.neighbors[i].trust - n.trust);
    if (trust.length && trust.every(v => v === trust[0])) {
      show('Trust per neighbour',0,trust[0]);
    } else {
      trust.forEach((v,i) => show(w.neighbors[i].name+' trust',0,v));
    }
  }
  for (const [i,r] of w.routes.entries()) {
    const until = after.routes[i].closedUntil;
    if (until > Math.max(w.day,r.closedUntil)) changes.push('Route '+(i+1)+' closed for '+(until-w.day)+' days');
  }
  if (w.ration !== after.ration) changes.push(after.ration ? 'Rations open' : 'Rations stop');
  if (w.conserve !== after.conserve) changes.push(after.conserve ? 'Conservation begins' : 'Conservation ends');
  return changes;
}

// Petitions in the atrium and the street are the very same matters as
// those filed at the desk. In particular a paid visit includes the reply.
export function petitionOrder(w, id, choice) {
  const c = w.constitution && caseOfDecision(w, id);
  return c ? {type:'polity.case', case:c.id, way:'decide', option:choice, person:''} : {type:'decide', id, choice};
}

/** Where a petition is answered, as the data of a button: at its card on the desk, whoever decides it, or on the council's page in a town without desks. */
export function petitionData(w, id) {
  const c = w.constitution && caseOfDecision(w, id);
  return c ? {panel:'desk', openCase:c.id} : {panel:'council'};
}
export function petitionWay(w, id) {
  const {panel, openCase} = petitionData(w, id);
  return `data-panel="${panel}"${openCase ? ` data-open-case="${e(openCase)}"` : ''}`;
}

export function petitionChoices(w,d) {
  const buttons = d.choices.map(c => {
    const cmd = petitionOrder(w, d.id, c.id);
    const check = validateCommand(w,cmd);
    const parts = cmd.type === 'polity.case' ? orders[cmd.type].parts(w, cmd) : 2;
    const day = w.constitution && parts ? firstFree(w, you(w), parts) : w.day;
    const effects = check.ok && day === w.day ? answerEffects(w,cmd) : [];
    if (check.ok && w.constitution) effects.unshift(day > w.day ? 'Appointment in ' + (day-w.day) + ' d' : parts ? parts + (parts === 1 ? ' part' : ' parts') : 'Time already paid');
    const description = targetedRelief(w) && d.kind==='harvest' && c.id==='ration'
      ? 'After each market, use public grain only for meals that households still lack.' : c.description;
    const detail = effects.length ? `<small class="answer-effects">${e(effects.join(' · '))}</small>` : '';
    return `<button class="choice" data-decision="${e(d.id)}" data-choice="${e(c.id)}" ${check.ok?'':'disabled'}><strong>${e(c.label)}</strong><small>${e(description)}${check.ok?'':` <em class="choice-why">${e(check.message)}</em>`}</small>${detail}</button>`;
  }).join('');
  let silence;
  if (d.kind === 'levy' && w.levyDue > 0) {
    silence = 'Exemption costs up to 200 coins, 12 council support and 120 days of restricted road access.';
  } else {
    const [index,loss,cost,reason] = w.options.fiscalRevision ? expiryTerms(d.kind) : [0,2,0];
    silence = w.factions[index].name + ' lose up to ' + loss + ' support.';
    if (cost) silence += ' Up to ' + cost + ' coins for ' + reason + '.';
    if (d.kind === 'contingent') silence += ' Rome also counts the contingent as deferred.';
  }
  const history=testimony(w,d);
  return (history?`<p>${e(history)} The first option wins backing (+1 each year), another costs 1 each year. Silence costs 2 then 1.</p>`:'')+buttons + `<small class="petition-expiry">If unanswered · ${e(silence)}</small>`;
}
