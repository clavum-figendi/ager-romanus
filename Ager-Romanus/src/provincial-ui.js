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
 return `<details class="scenario-coverage"><summary>What these rules rest on</summary><p>${e(audit.chronology.absence)}</p><p>${e(audit.geography)}</p>${audit.coverage.map(r=>`<h4>${e(r.id)} · ${e(r.classification)}</h4><p>Covers ${r.targets.map(t=>e(t.id)).join(', ')}.</p>${r.history.map(id=>coverageHistory(w,id)).join('')}<p>Bias: ${e(r.bias)}</p><p>Abstraction: ${e(r.abstraction)}</p>${r.gap?`<p>Missing evidence: ${e(r.gap)}</p>`:''}`).join('')}${!audit.coverage.length?'<p>This campaign has no register of what each rule rests on. Its source notes follow.</p>':''}</details>`;
}
export function provincialBriefing(w){
 if(w.options.scenario!==SICILY_ID)return '';
 const duty=provincialDuty(w),notes=w.content.scenarios[SICILY_ID].history.map(id=>w.content.history[id]);
 const pct=v=>Math.round(Math.min(100,v*100/Math.max(1,duty.required)));
 return `<section class="petition province-card" id="provincial-mandate"><div class="province-head">${ico('grain',56)}<div><h3>Grain for Syracuse</h3><small>Year ${duty.year+1} · ${duty.required} grain owed</small></div></div>
 <div class="province-meters"><div title="Dispatched">${ico('road',28)}<span><i style="--p:${pct(duty.dispatched)}%"></i></span><b>${duty.dispatched}</b></div><div title="Delivered">${ico('granary',28)}<span><i style="--p:${pct(duty.delivered)}%"></i></span><b>${duty.delivered}</b></div></div>
 <div class="province-acts"><button class="vact" data-action="province-remit" ${duty.remaining?'':'disabled'}>${ico('landing',30)}<span>Send ${duty.remaining}</span></button><button class="vact" data-action="province-ritual">${ico('festival',30)}<span>Demeter & Kore</span></button></div>
 <div class="province-rules">${ico('coin',22)}<span>10% harvest share</span>${ico('cross',22)}<span>No new taxes or levies</span>${ico('people',22)}<span>Farmers keep their land</span></div>
 ${provincialCoveragePanel(w)}<details><summary>Evidence, bias & limitations</summary>${notes.map(n=>`<h4>${e(n.title)} · ${e(n.classification)}</h4><p>${e(n.text)}</p><p class="fine-print">${sourceLinks(n.sources)}</p>`).join('')}</details></section>`;
}
