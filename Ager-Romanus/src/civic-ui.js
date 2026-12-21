import {appraisal,hearing,epilogue,objection,effectText} from './civic-year.js';
import {formations,watchIssue} from './encounter.js';
import {ico} from './icons.js';
import {escapeHTML as e} from './view.js';

export function commissionPanel(w){
 const {rows,average}=appraisal(w),o=w.society.offices[0],last=w.civic.review;
 const name=w.society.actors.find(a=>a.id===o.holder).name;
 return `<section class="petition command-review"><h3>${ico('laurel',24)} Command review · ${o.nextElection-w.day} days</h3>
 <div class="row"><strong>${e(name)} · ${o.holder===w.society.player?'In command':'Replacement'}</strong><b>Term ${average}/100</b></div>
 <p>The commander reviews the daily average. At 60 or above your house keeps or regains the prefecture. Below 60 another household takes charge.</p>
 ${last?`<p>Last review · day ${last.day} · ${last.score}/100</p>`:''}
 <h4>Today’s account</h4>${rows.map(([label,score,max,explain])=>`<div class="row"><span>${label} <small>· ${explain}</small></span><b>${score}/${max}</b></div>`).join('')}
 <p class="fine-print">The Roman base is historical. The annual review, single commission, replacement and points are game rules.</p></section>`;
}
export function hearingPanel(w){
 const h=hearing(w),end=epilogue(w);
 if(end)return `<div class="verdict-card">${ico('laurel',32)}<div><strong>${e(end)}</strong><p>Day ${w.civic.legacy.day.toLocaleString('en')} · ${w.civic.legacy.population.toLocaleString('en')} residents · ${w.civic.legacy.fed}% fed · ${w.civic.legacy.coins.toLocaleString('en')} coins</p></div></div>`;
 if(!h)return w.civic?.answers[0]!==null&&w.civic?.answers[1]===null?'<p class="small">The council will return to this case on day 80.</p>':'';
 return `<section class="petition civic-case"><h3>${ico('council',22)} ${e(h.title)}</h3><p>Hearing ${h.stage}/2 · ${h.due-w.day} days left · Silence costs 3 goodwill with both groups.</p>
 <div class="pledges">${h.choices.map((k,i)=>{
  const reason=objection(w,{stage:h.stage,choice:i+1});
  return `<article><button class="secondary" data-hearing="${h.stage}" data-choice="${i+1}" ${reason?'disabled':''}>${e(k.name)}</button><p>${effectText(k)}</p>${reason?`<small>${reason}</small>`:''}</article>`;
 }).join('')}</div><small>Reconstructed local dispute · not a recorded event.</small></section>`;
}
export function watchPanel(w){
 const g=w.civic?.watch;if(!g)return '';
 const locked=w.settlement.world.threats.some(t=>t.arrives-w.day<=4);
 const notes={line:'Normal strength and risk.',reserve:'10 percentage points less strength; roughly half the losses among men sent out.',withdraw:'Cede the encounter. Men sent out return safely; the target remains exposed.'};
 return `<section class="petition watch-orders"><h4>${ico('shield',22)} Town watch · ${formations[g.formation]} · Morale ${g.morale}/100</h4>
 ${g.last?`<p>Day ${g.day} · ${{held:'Held',retreat:'Driven back',withdraw:'Withdrew'}[g.last]}</p>`:''}
 <div class="button-row">${Object.entries(formations).map(([k,name])=>`<button class="secondary" aria-pressed="${k===g.formation}" data-formation="${k}" ${watchIssue(w,k)?'disabled':''}>${name}</button>`).join('')}</div>
 <p class="small">${notes[g.formation]} ${locked?'Orders locked during contact.':'Standing orders last until changed.'} Morale shifts strength by one point per two above or below 60 and tends back to 60 in quiet months.</p>
 <details><summary>Compare orders</summary>${Object.keys(notes).map(k=>`<p><b>${formations[k]}</b> · ${notes[k]}</p>`).join('')}</details></section>`;
}
