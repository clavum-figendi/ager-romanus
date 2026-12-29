import { tally } from './number-words.js';
import {askInstead,beside,othersToGive,paidFrom,refusal,shut} from './ask-instead.js';
import {testimony} from './residents.js';
import {appraisal,hearing,epilogue,objection,effectText} from './civic-year.js';
import {formations} from './encounter.js';
import {brokerQuote,contractQuote} from './sim.js';
import {graphPass} from './logistics.js';
import {ico} from './icons.js';
import {escapeHTML as e,dayLabel,dateLabel,whereabouts} from './view.js';

export function commissionPanel(w){
 const {rows,average}=appraisal(w),o=w.society.offices[0],last=w.civic.review;
 const name=w.society.actors.find(a=>a.id===o.holder).name;
 return `<section class="petition command-review"><h3>${ico('laurel',24)} Command review · ${tally(o.nextElection-w.day, 'days')}</h3>
 <div class="row"><strong>${e(name)} · ${o.holder===w.society.player?'In command':'Replacement'}</strong><b>Term ${average}/100</b></div>
 <p>The commander reviews the daily average. At 60 or above your house keeps or regains the prefecture. Below 60 another household takes charge.</p>
 ${last?`<p>Last review · ${dateLabel(last.day,w.startYearBCE)} · ${last.score}/100</p>`:''}
 <h4>Today’s account</h4>${rows.map(([label,score,max,explain])=>`<div class="row"><span>${label} <small>· ${explain}</small></span><b>${score}/${max}</b></div>`).join('')}
 <p class="fine-print">The Roman base is historical. The annual review, single commission, replacement and points are game rules.</p></section>`;
}
export function hearingPanel(w){
 const h=hearing(w),end=epilogue(w);
 if(end)return `<div class="verdict-card">${ico('laurel',32)}<div><strong>${e(end)}</strong><p>${dateLabel(w.civic.legacy.day,w.startYearBCE)} · ${tally(w.civic.legacy.population.toLocaleString('en'), 'residents')} · ${w.civic.legacy.fed}% fed · ${tally(w.civic.legacy.coins.toLocaleString('en'), 'coins')}</p></div></div>`;
 if(!h)return w.civic?.answers[0]!==null&&w.civic?.answers[1]===null?`<p class="small">The council returns to this case on ${dayLabel(w,80)}.</p>`:'';
 return `<section class="petition civic-case"><h3>${ico('council',22)} ${e(h.title)}</h3><p>${e(testimony(w,{kind:'local-hearing'}))}</p><p>Hearing ${h.stage}/2 · ${tally(h.due-w.day, 'days')} left · Silence costs 3 goodwill with both groups.</p>
 <div class="pledges">${h.choices.map((k,i)=>{
  const reason=objection(w,{stage:h.stage,choice:i+1});
  return `<article><button class="secondary" data-hearing="${h.stage}" data-choice="${i+1}" ${reason?`disabled title="${e(reason)}"`:''}>${e(k.name)}</button><p>${effectText(k)}</p>${reason?`<small>${reason}</small>`:''}</article>`;
 }).join('')}</div><small>Reconstructed local dispute · not a recorded event.</small></section>`;
}
export function watchPanel(w){
 const g=w.civic?.watch;if(!g)return '';
 const locked=w.settlement.world.threats.some(t=>t.arrives-w.day<=4),issues=Object.fromEntries(Object.keys(formations).map(k=>[k,k===g.formation?'Standing order already in effect.':refusal(w,{type:'civic.watch',formation:k})])),shut=[...new Set(Object.entries(issues).filter(([k,x])=>x&&k!==g.formation).map(([,x])=>x))],way=askInstead(w,{type:'civic.watch',formation:g.formation==='line'?'reserve':'line'});
 const notes={line:'Normal strength and risk.',reserve:'10 percentage points less strength; roughly half the losses among men sent out.',withdraw:'Cede the encounter. Men sent out return safely; the target remains exposed.'};
 return `<section class="petition watch-orders"><h4>${ico('shield',22)} Town watch · ${formations[g.formation]} · Morale ${g.morale}/100</h4>
 ${g.last?`<p>Last raid · ${dateLabel(g.day,w.startYearBCE)} · ${{held:'The men held',retreat:'The men were driven back',withdraw:'The men withdrew'}[g.last]}</p>`:''}
 <div class="button-row">${Object.entries(formations).map(([k,name])=>`<button class="secondary" aria-pressed="${k===g.formation}" data-formation="${k}" ${issues[k]?`disabled title="${e(issues[k])}"`:''}>${name}</button>`).join('')}</div>
 ${shut.map(x=>`<p class="small pl-why">${e(beside(way,x))}</p>`).join('')}${way}
 <p class="small">${notes[g.formation]} ${locked?'Orders locked during contact.':'Standing orders last until changed.'} Morale shifts strength by one point per two above or below 60 and tends back to 60 in quiet months.</p>
 ${gatePanel(w)}<details><summary>Compare orders</summary>${Object.keys(notes).map(k=>`<p><b>${formations[k]}</b> · ${notes[k]}</p>`).join('')}</details></section>`;
}

// A painting for each dispute, by its site.
const DISPUTE_ART={channel:'dyeworks',lane:'housing',scales:'market',herds:'pasture',debtor:'smithy',porters:'warehouse',freedman:'pottery',ruts:'road',pyre:'necropolis',gleaners:'tenant-harvest',granary:'granary',camp:'generated-colony',survey:'lesson-4'};
import {sceneArtURL} from './city-sprites.js';
import {streetCase,caseIssue,streetOrder,patrol,walkers} from './street-business.js';
import {watchAvailable} from './watch-ui.js';
export function docketPanel(w){
 const h=streetCase(w);
 if(!h)return '';
 return `<section class="petition civic-case dispute"><img src="${sceneArtURL(DISPUTE_ART[h.site])}" alt=""><h3>${e(h.title)} · ${h.stage}/2</h3>
 <small>Reconstructed local dispute · ${tally((h.wait?'Returns in '+h.wait:'Closes in '+(h.due-w.day)), 'days')}</small>
 ${h.wait?'':`<p>${e(testimony(w,{kind:h.kind??'street-'+h.site}))}</p><p>${e(h.text)}</p><div class="pledges">${h.options.map((option,i)=>{
  const reason=caseIssue(w,{site:h.site,stage:h.stage,choice:i+1});
  return `<article><button class="secondary" data-action="case-order" data-site="${h.site}" data-stage="${h.stage}" data-choice="${i+1}" ${reason?`disabled title="${e(reason)}"`:''}>${e(option.name)}</button><p>${effectText(option)}</p><small>${reason}</small></article>`;
 }).join('')}</div>`}</section>`;
}
function gatePanel(w){
 const barred=streetOrder(w,'civic.gates'),active=barred?.command.barred,route=patrol(w);
 const order={type:'civic.gates',barred:!active},why=refusal(w,order),paid=!why&&paidFrom(w,order);
 return `<p class="pl-row"><button class="secondary" data-action="gate-watch" data-watch="${!active}" ${shut(w,order,why)}>${active?'Stand down the extra watch':'Double the gate watch'}</button><small>${active?barred.day+60-w.day+' days left':'60 coins · 60 days'} · +10 defence</small></p>
 ${why?askInstead(w,order):''}<small>${[paid&&paid+'.',route.length&&'Patrol from the street '+whereabouts(w.map,w.map.tiles[route[0]])+' to the one '+whereabouts(w.map,w.map.tiles[route.at(-1)])+' · '+((walkers(w)?.day??streetOrder(w,'civic.patrol').day+60)-w.day)+' days left.',!watchAvailable(w)&&'Select two streets on the town map to post a fire patrol.'].filter(Boolean).join(' ')}</small>`;
}
/** Eight prices ask eight ways over the same roads: the roads are drawn up once for all of them. */
export const brokerPanel=w=>graphPass(w,()=>bargains(w));
const LOWER=Object.freeze({type:'civic.bid',neighbor:0,discount:5});
/** One table for each seller: a load for cash or on credit, and a lower bid. Why an offer is closed is said once, above, with the sellers it concerns. */
function bargains(w){
 if(!w.civic)return '';
 const reasons=new Map(),closed=(seller,why)=>{if(!why)return '';reasons.set(why,(reasons.get(why)??new Set()).add(seller));return `disabled title="${e(why)}"`;};
 if(othersToGive(w,LOWER)){const way=askInstead(w,LOWER);return `<details class="street-bid"><summary>${ico('grain', 20)}Bargain for grain</summary><p class="pl-why">${e(beside(way,refusal(w,LOWER)))}</p>${way}</details>`;}
 const sellers=w.neighbors.map((n,i)=>{
  const q=brokerQuote(w,i),load=(size,terms)=>{
   const {now,balance,reason}=contractQuote(w,i,size,terms);
   return `<td><button class="secondary" data-action="contract" data-size="${size}" data-term="${terms}" data-seller="${i}" ${closed(n.name,reason||refusal(w,{type:'civic.contract',neighbor:i,quantity:size,terms}))}>${now?balance?`${now} + ${balance}`:now:'–'}</button></td>`;
  },lower=off=>`<td><button class="secondary" data-action="bid" data-seller="${i}" data-off="${off}" ${closed(n.name,refusal(w,{type:'civic.bid',neighbor:i,discount:off}))}>−${off}% · ${Math.ceil(q.cost*(100-off)/100)}</button></td>`;
  return `<tbody><tr><th colspan="3">${e(n.name)} <small>${w.options.information==='strict'?'':`${n.trust} trust · `}${q?`${q.days} days`:'No route available'}</small></th></tr>
  ${q?`${w.civic.roll?[200,400].map(size=>`<tr><th>${size} grain</th>${load(size,'cash')}${load(size,'credit')}</tr>`).join(''):''}<tr><th>Lower bid for 200</th>${lower(5)}${lower(10)}</tr>`:''}</tbody>`;
 }).join('');
 return `<details class="street-bid"><summary>${ico('grain', 20)}Bargain for grain</summary>${[...reasons].map(([why,names])=>`<p class="pl-why">${names.size<w.neighbors.length?`${e([...names].join(', '))}: `:''}${e(why)}</p>`).join('')}
 <table class="bids"><thead><tr><th></th><th>Cash</th><th>Now + in 60 days</th></tr></thead>${sellers}</table>
 <details><summary>How sellers bargain</summary>${w.civic.roll?'<p>Firm offers reflect trust, surplus and load size. Credit adds 8% to the goods. Freight and a third are paid now. Even lost loads fall due. Prompt payment earns 4 trust. Arrears cost 15 trust and take future receipts.</p>':''}
 <p>One offer a day. A seller needs 40 trust to grant 5% off, 60 for 10%. A refusal costs you the day. Keep the full price in reserve.</p></details></details>`;
}
