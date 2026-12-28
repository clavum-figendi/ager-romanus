import { tally } from './number-words.js';
import { lower, upper } from './kernel.js';
import {validateCommand} from './sim.js';
import {route} from './logistics.js';
import {provincialAccounts} from './civic-costs.js';
import {ico} from './icons.js';
import {SICILY_ID,provincialDuty} from './provincial-scenario.js';
import {escapeHTML as e,sourceLinks} from './view.js';
import {scenarioCoverage} from './scenario-contracts.js';
import {HISTORY} from './history.js';
function coverageHistory(w,id){
 const h=w.content.history[id]??HISTORY.find(h=>h.id===id);if(!h)return '';
 const source=h.source;
 return `<details><summary>${e(id)} · ${e(h.title)}</summary><p>${e(h.text)}</p>${h.mechanic?`<p>${e(h.mechanic)}</p>`:''}${source?`<p><a href="${e(source.url)}" target="_blank" rel="noopener noreferrer">${e(source.label)}</a></p><p>${e(source.bias)}</p><p>Inherited comparative context from outside Sicily: ${e(h.chronology)}; ${e(h.geography)}.</p>`:`<p>${sourceLinks(h.sources??[])}</p>`}</details>`;
}
function provincialCoveragePanel(w){
 const audit=scenarioCoverage(w);
 return `<details class="scenario-coverage"><summary>What these rules rest on</summary><p>${e(audit.chronology.absence)}</p><p>${e(audit.geography)}</p>${audit.coverage.map(r=>`<h4>${e(upper(r.id.replaceAll('-',' ')))} · ${e(r.classification)}</h4><p>Covers ${r.targets.map(t=>e(lower(w.content?.[t.table]?.[t.id]?.name??t.id))).join(', ')}.</p>${r.history.map(id=>coverageHistory(w,id)).join('')}<p>Bias: ${e(r.bias)}</p><p>Abstraction: ${e(r.abstraction)}</p>${r.gap?`<p>Missing evidence: ${e(r.gap)}</p>`:''}`).join('')}${!audit.coverage.length?'<p>This campaign has no register of what each rule rests on. Its source notes follow.</p>':''}</details>`;
}
export function provincialBriefing(w){
 if(w.options.scenario!==SICILY_ID)return '';
 const duty=provincialDuty(w),notes=w.content.scenarios[SICILY_ID].history.map(id=>w.content.history[id]);
 const order={type:'logistics.remit',quantity:duty.remaining};
 const dispatch=duty.remaining?validateCommand(w,order):null;
 const freight=dispatch?.ok?route(w,'city','n3',duty.remaining).cost:0;
 const status=dispatch?.ok?`Freight costs ${tally(freight, 'coins')}. You will have ${w.grain-duty.remaining} public grain left.`
   : dispatch?dispatch.message:duty.delivered>=duty.required?'This year’s delivery is complete.':'This year’s grain has left town. Await delivery in Syracuse.';
 const rite=w.society.religion.networks.find(n=>n.id==='civic');
 const ritual=validateCommand(w,{type:'society.ritual',network:'civic',source:'public'});
 const pct=v=>Math.round(Math.min(100,v*100/Math.max(1,duty.required)));
 return `<section class="petition province-card" id="provincial-mandate"><div class="province-head">${ico('grain',56)}<div><h3>Grain for Syracuse</h3><small>Year ${duty.year+1} · ${duty.required} grain owed</small></div></div>
 <div class="province-meters"><div title="Dispatched">${ico('road',28)}<span><i style="--p:${pct(duty.dispatched)}%"></i></span><b>${duty.dispatched}</b></div><div title="Delivered">${ico('granary',28)}<span><i style="--p:${pct(duty.delivered)}%"></i></span><b>${duty.delivered}</b></div></div>
 <p class="small" id="remit-status">${e(status)}</p>
 <div class="province-acts"><button class="vact" data-action="province-remit" aria-describedby="remit-status" ${dispatch?.ok?'':'disabled'}>${ico('landing',30)}<span>${duty.remaining?'Send '+duty.remaining:'Dispatched'}</span></button><button class="vact" data-action="province-ritual" aria-describedby="ritual-status" ${ritual.ok?'':'disabled'}>${ico('festival',30)}<span>Demeter & Kore</span></button></div>
 <p class="small" id="ritual-status">${ritual.ok?`The rite costs ${tally(rite.money, 'coins')} and ${rite.food} grain and takes ${tally(rite.days, 'days')}.`:e(ritual.message)}</p>
 ${provincialAccounts(w)?'<p class="small">Half the cash assessment stays in town. <button class="secondary" data-panel="economy">Public accounts</button></p>':''}
 <div class="province-rules">${ico('coin',22)}<span>10% harvest share</span>${ico('cross',22)}<span>No new taxes or levies</span>${ico('people',22)}<span>Farmers keep their land</span></div>
 ${provincialCoveragePanel(w)}<details><summary>Evidence, bias & limitations</summary>${notes.map(n=>`<h4>${e(n.title)} · ${e(n.classification)}</h4><p>${e(n.text)}</p><p class="fine-print">${sourceLinks(n.sources)}</p>`).join('')}</details></section>`;
}
