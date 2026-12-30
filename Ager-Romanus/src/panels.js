import {renderPrices} from './panel-engine.js';
import { tally } from './number-words.js';
import {why} from './polity-ui-kit.js';

import {districtNote, districtSize} from './district.js';
import {provincialAccounts,provincialShare,targetedRelief,budgetLine,fiscalOutlook,residentUpkeep} from './civic-costs.js';
import { priority, priorityLabels, roomAdvice } from './town-feedback.js';
import { headline } from './street-news.js';
import { courseHTML, settlersHTML } from './hints-ui.js';
import { signsKey } from './signs-ui.js';
import { link } from './about.js';
import { entry, index } from './polity/entries.js';
import {escapeHTML as e,number as n,dateLabel as calendarDate,dayLabel,CATEGORY_LABELS,prose,whereabouts} from './view.js';
import {regionPanel,resourcePanel} from './logistics-ui.js';
import {getContent} from './content.js';
import {shut} from './ask-instead.js';
import {petitionChoices} from './petition-ui.js';
import {ico,ALIAS} from './icons.js';
const PETITION_ICONS={threat:'shield',pestilence:'health',prodigy:'prodigy',omen:'prodigy','spear-169':'prodigy',murrain:'cattle',wolves:'cattle',contingent:'military',levy:'military',veterans:'people',captives:'people',colonists:'people',debt:'debt',festival:'festival',players:'festival',benefaction:'coin',tributum:'coin',requisition:'grain','grain-dealers':'grain','neighbour-famine':'grain','neighbour-festival':'festival','games-abroad':'laurel',marriage:'laurel','boundary-stones':'land','neighbour-help':'shield','people-envoys':'shield','foreign-ship':'ship','grain-fleet':'ship',wreck:'ship','caravan-arrives':'caravan',washout:'road',collegium:'tools',schoolmaster:'chronicle',censors:'rome','rival-feast':'festival','rival-suit':'debt',bacchanalia:'temple','lex-fannia':'festival','citizenship-90':'laurel','army-winter':'military','army-march':'military','placentia-218':'military','tarraco-218':'military','brundisium-200':'military','aquileia-178':'military','magistrate-lodging':'rome','sullan-veterans':'military','triumviral-land':'land'};
const CATEGORY_ICONS={agriculture:'grain',economy:'coin',politics:'council',religion:'temple',region:'region',external:'rome',construction:'tools',population:'people',environment:'clouds',transport:'road',administration:'laurel'};
import {publicStock} from './logistics.js';
import {cityDiagnostics} from './city-ui.js';
import {harvestDayOf} from './living.js';
import {chronicleDisclosure} from './evidence-ui.js';
import {creditsHTML} from './credits.js';
export const PANEL_TITLES={provisions:'The town’s farm, kitchen and boats',advisors:'The city at a glance',region:'Beyond the settlement',people:'Households & livelihoods',council:'At the council table',chronicle:'The town remembers',history:'Compendium',economy:'The public accounts',resources:'Land, labour & materials',settings:'Your game',credits:'Who made what, and on which terms',howto:'What to do, and where',land:'Choose a parcel to see it on the map',menu:'Ager Romanus'};
const meter=(value,label)=>`<div class="row small"><span>${e(label)}</span><strong>${n(value)}%</strong></div><div class="meter ${value<50?'low':''}"><span style="width:${Math.max(0,Math.min(100,value))}%"></span></div>`;
const metric=(value,label,icon='treasury')=>`<div>${ico(icon,44)}<strong>${e(value)}</strong><small>${e(label)}</small></div>`;
function resourceOverview(w){
 const db=getContent(w);
 return `<div class="reserves">${[['timber','forester'],['stone','quarry'],['ore','mine']].map(([id,icon])=>{
  const deposits=w.logistics.deposits.filter(d=>d.commodity===id),remaining=deposits.reduce((sum,d)=>sum+d.remaining,0),capacity=deposits.reduce((sum,d)=>sum+d.capacity,0),name=db.commodities[id].name;
  return `<section class="resource-card" data-resource="${id}">${ico(icon,22)}<strong data-public-stock="${publicStock(w,id)}">${e(name)}</strong><div class="meter" role="meter" aria-label="${e(name)} remaining in the landscape" aria-valuemin="0" aria-valuenow="${remaining}" aria-valuemax="${capacity}"><span style="width:${capacity?Math.max(0,Math.min(100,remaining/capacity*100)):0}%"></span></div><small>${n(remaining)} of ${n(capacity)} left in the landscape</small></section>`;
 }).join('')}</div>`;
}
const historyButton=key=>`<button class="text-button" data-history="${e(key)}">Open Compendium ↗</button>`;
function foodPolicies(w){
 const spend=w.authority.spend;
 const release=spend&&w.grain>0;
 const ration=targetedRelief(w)
   ? `After each market, share grain in proportion to unmet needs. The town can give up to ${tally(n(2*w.population), 'units')} a month. If everyone has enough, the reserve stays closed.`
   : 'Feed households from the reserve each month. Watch the store as this is a recurring commitment.';
 const tax=w.authority.tax
   ? 'Higher taxes leave less cash for food. The same rate sets the public share of grain harvests.'
   : provincialAccounts(w)?'The delegate cannot change the tithe. The split of cash receipts is a game rule. Grain owed to Syracuse is counted separately.'
   : 'Your current office cannot change this rate.';
 return `<div class="policy"><div><strong>Public grain distribution</strong>
   <p>${!w.grain?'The public granary is empty. Arrange a grain import below.':!spend?'Your current office cannot release public grain.':'Send grain to household stores now, even before a shortage.'}</p></div>
   ${release?`<div><input id="release-quantity" required type="number" min="1" max="${w.grain}" value="${Math.min(200,w.grain)}" aria-label="Grain quantity to distribute"><button class="primary" data-action="release">Distribute</button></div>`:''}</div>
   <div class="policy"><div><strong>Standing public ration</strong><p>${districtSize(w)&&w.options.difficulty!=='easy'?'Early in the farming year, casual work and credit are scarce. Labourers may go hungry even when the farms have grain. ':''}${ration}${spend?'':' Your current office cannot change this policy.'}</p></div>
   <label>${spend?`<input type="checkbox" aria-label="Standing public ration" data-policy="ration" ${shut(w,{type:'ration',enabled:!w.ration})} ${w.ration?'checked':''}>`:''} ${w.ration?'Active':'Off'}</label></div>
   <div class="policy"><div><strong>Tax rate</strong><p>${tax}</p></div>
   ${w.authority.tax?`<label><input id="tax-rate" required type="number" min="0" max="20" value="${w.taxRate}" aria-label="Assessment percentage"> % <button class="secondary" data-action="tax">Set</button></label>`:`<strong>${w.taxRate}%</strong>`}</div>`;
}

function monthlyAccounts(w){
 if(!w.options.fiscalRevision)return '';
 const {upkeep,emergency}=fiscalOutlook(w);
 return `<h3>Next month’s public works</h3><p>Upkeep costs <strong>${tally(n(upkeep), 'coins')}</strong> at today’s size, including ${n(residentUpkeep(w))} for wear from daily use. <span id="tax-forecast" aria-live="polite">${budgetLine(w)}</span></p>
 ${provincialAccounts(w)?'<button class="secondary" data-panel="society">Grain owed to Syracuse</button>':''}
 ${w.treasury<upkeep?'<p class="warning">If the treasury cannot pay, roads and public buildings deteriorate.</p>':''}
 ${emergency?`<p>Letting the current petitions lapse could cost up to <strong>${tally(n(emergency), 'coins')}</strong>. <button class="secondary" data-panel="council">Review petitions</button></p>`:''}`;
}
function economy(w){
 const dates=w.logistics?w.logistics.crops.map(c=>harvestDayOf(w,getContent(w).crops[c.crop])):[240],until=Math.min(...dates.map(day=>(day-w.day%360+360)%360||360));
 return `<p class="intro">Keep the public stores ready for lean months. Private estates and families manage their own grain and money.</p><div class="metric-strip">${metric(n(w.treasury),'Public coins')}${metric(n(w.grain),'Reserve grain','grain')}${metric((w.price/100).toFixed(2),'Grain price / unit','market')}</div><h3>The coming harvest</h3><p>In ${tally(until, 'days')}, at about ${Math.round(w.harvestForecast)}% of an ordinary year. Building, service and bad weather take hands from the reapers.</p>${chart(w.stats.priceHistory||[])}<h3>Keep food within reach</h3>${foodPolicies(w)}${monthlyAccounts(w)}<h3>Accounts to date</h3><div class="table-wrap"><table><tbody>${accountsToDate(w).map(([k,v])=>`<tr><td>${k}</td><td>${n(v)}</td></tr>`).join('')}</tbody></table></div><button class="secondary" data-panel="region">Arrange a grain import →</button> ${historyButton('market')}`;
}
/** The public accounts since the campaign began: [label, sum]. */
export const accountsToDate=w=>[...(provincialAccounts(w)?[['Gross tax receipts',w.stats.taxCollected],['Provincial administration',provincialShare(w)],['Taxes kept by the town',w.stats.taxCollected-provincialShare(w)]]:[[w.constitution?'Special levies received':'Taxes received',w.stats.taxCollected]]),[w.constitution?'Grain handed out under decrees':'Grain given as rations',w.constitution?w.stats.grainLedger.releases:w.stats.grainLedger.rations],['Trade purchases',w.stats.tradePaid],['Maintenance paid',w.stats.maintenancePaid],...(w.options.fiscalRevision?[['Emergency spending',w.stats.emergencyPaid]]:[]),['Last harvest',w.stats.lastHarvest],['Total household consumption',w.stats.consumed],['Private buildings completed',w.stats.privateBuildings]];
export function chart(history){
 const data=history.slice(-36).map(x=>typeof x==='number'?x:Number(x.price??x.value??0));
 if(data.length<2)return '';
 return renderPrices(data);
}
function people(w){
 return `${districtNote(w)?`<p class="intro">${e(districtNote(w))}</p>`:''}${w.living?settlersHTML(w):`<h3>How the town grows</h3><p>Private owners decide where to build. ${roomAdvice(w)} You cannot place houses as public works.</p>`}<div class="button-row">${w.constitution?`<button data-panel="books">${ico('bread',18)} Who eats</button><button data-panel="government">${ico('council',18)} What is said of the town</button>`:`<button data-panel="economy">${ico('economy',18)} Distributions & taxes</button>`}<button data-overlay="ownership">${ico('ownership',18)} Map: ownership</button><button data-panel="land">${ico('land',18)} Land register</button></div>${historyButton('people')}`;
}
function region(w){
 if(w.logistics)return regionPanel(w);
 return `<p class="intro">Grain leaves a neighbour’s store by road or water, and arrives days later.</p><svg class="region-map" viewBox="0 0 680 200" role="img" aria-label="Regional trade routes"><path class="river" d="M540 -20 Q410 40 470 90 T380 220"/><path class="route" d="M310 105 L130 45 M310 105 L530 45 M310 105 L140 165 M310 105 L530 165"/><circle cx="310" cy="105" r="11" fill="#9a593d"/><text x="310" y="132" text-anchor="middle" font-size="15">Valle del Sole</text>${w.neighbors.map((a,i)=>{const p=[[130,45],[530,45],[140,165],[530,165]][i];return `<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="#66764e"/><text x="${p[0]}" y="${p[1]-14}" text-anchor="middle" font-size="13">${e(a.name)}</text>`}).join('')}</svg><p class="fine-print">Roads and river routes connect your town with its neighbours.</p>${w.neighbors.map(a=>`<section class="neighbor"><div><h3>${e(a.name)}</h3><p class="small">${tally(n(a.population), 'residents')} · ${n(a.grain)} grain available · ${n(a.trust)} relationship</p><div class="route-line">${w.routes.filter(r=>r.from===a.id).map(r=>`${e(r.type)} ${r.open?'open':'closed'} · ${tally(r.travelDays, 'days')} · ${r.capacity} base capacity`).join('<br>')}</div><div class="buy-line"><input id="buy-${a.id}" type="number" min="1" max="10000" value="200" aria-label="Grain quantity from ${e(a.name)}"><button class="primary" data-import="${a.id}">Purchase grain</button><button class="secondary" data-diplomacy="gift" data-neighbor="${a.id}" title="Send a gift to build goodwill">Gift</button><button class="secondary" data-diplomacy="road" data-neighbor="${a.id}">Joint road</button><button class="secondary" data-diplomacy="aid" data-neighbor="${a.id}">Grain aid</button></div></div><span class="tag">${tally((a.price/100).toFixed(2), 'coins')} / grain + freight</span></section>`).join('')}<h3>Cargoes on the road and river</h3>${w.shipments.length?`<div class="table-scroll"><table><thead><tr><th>Cargo</th><th>Origin</th><th>Status</th><th>Due</th></tr></thead><tbody>${w.shipments.slice(-12).reverse().map(s=>`<tr><td>${n(s.quantity)} ${e(s.commodity||'grain')}</td><td>${e(w.neighbors.find(a=>a.id===s.from)?.name||s.from)}</td><td>${e(s.status)}</td><td>${s.status==='transit'?Math.max(0,s.arrival-w.day)+' days':'—'}</td></tr>`).join('')}</tbody></table></div>`:'<p class="empty">No cargoes yet. Start with a modest purchase while the roads are open.</p>'}<button class="secondary" data-tool="landing">Commission a river landing</button> ${historyButton('landing')}`;
}
function council(w){
 return `<p class="intro">Hear petitions, gather support and meet the town’s obligations.</p>${w.decisions.length&&w.settlement?.realm?.house?`<p class="audience-call"><button class="secondary" data-action="audience">Receive them in your atrium</button> <small>Those with petitions wait at your house by day. Hear them there, face to face, or answer here.</small></p>`:''}${w.decisions.length?w.decisions.map(d=>`<article class="petition"><div class="row"><h3 class="with-ico">${ico(PETITION_ICONS[d.kind]??(d.kind.startsWith('open-')?'forum':'council'),26)}${e(d.title)}</h3><span class="tag">${Math.max(0,d.expires-w.day)} day${d.expires-w.day===1?'':'s'} to reply</span></div><p>${e(d.text)}</p>${petitionChoices(w,d)}</article>`).join(''):'<p class="empty">No petitions await your seal. New circumstances will bring new demands.</p>'}${w.decisions.some(d=>d.kind==='festival')?'':`<h3>A shared civic feast</h3><p>A feast costs <strong>100 coins and 120 grain</strong> and three days of work. At least 90 days must pass between feasts.</p><button class="primary" data-action="festival">Commission the feast</button> ${historyButton('temple')}`}${w.activeLevy?`<h3>Obligations to Rome</h3><p>${n(w.activeLevy)} workers are away on service.</p>${historyButton('levy')}`:''}`;
}
function resources(w){
 if(w.logistics)return `<p class="intro">Woodland, quarries and iron workings supply the town.</p>${resourceOverview(w)}<p>Assign crews at your worksites, then haul their materials to the public store.</p><details><summary>Worksites, stores, crops & trade</summary>${resourcePanel(w)}</details>`;
 return `<p class="intro">Stone, timber and ore come from the land around the town. What is taken there is gone, and wood is slow to grow again.</p><div class="metric-strip">${metric(n(w.timber),'Timber in store','forester')}${metric(n(w.stone),'Stone in store','quarry')}${metric(n(w.iron),'Iron in store','mine')}</div><div class="table-scroll"><table><thead><tr><th>Resource</th><th>Remaining landscape stock</th><th>Public facility</th></tr></thead><tbody>${[['timber','Woodland','forester'],['stone','Stone deposits','quarry'],['iron','Iron deposits','mine']].map(([key,label,tool])=>`<tr><td>${label}</td><td>${n(w.deposits[key])}</td><td><button data-tool="${tool}">Commission ${tool}</button></td></tr>`).join('')}</tbody></table></div><p class="small">Ore ${n(w.ore||0)} · tools ${n(w.tools||0)}. Extraction requires appropriate terrain. Select Resources in the map view to locate it.</p><button class="secondary" data-tool="smithy">Commission a smithy</button><div class="policy"><div><strong>Conservative land use</strong><p>Trade some current output for regeneration and reduced grazing pressure.</p></div><label><input type="checkbox" data-policy="conserve" ${shut(w,{type:'conserve',enabled:!w.conserve})} ${w.conserve?'checked':''}> ${w.conserve?'Active':'Off'}</label></div><h3>Herds & pasture</h3>${w.herds.map(h=>`<section class="petition"><div class="row"><strong>${e(h.species)}</strong><span>${n(h.count)} animals · ${e(h.owner)}</span></div>${meter(h.pasture,'Grazing condition')}</section>`).join('')}<div class="button-row"><button data-tool="pasture">Improve pasture</button><button data-overlay="resources">Locate resources</button></div>${historyButton('resources')} ${historyButton('pasture')}`;
}
// The page opens on the latest reports; the rest of the year's stay folded under them.
const CHRONICLE_FIRST=20;
function chronicle(w,context){
 const dateLabel=day=>calendarDate(day,w.startYearBCE??240);
 const categories=[...new Set(w.events.map(x=>x.category))].sort();
 const filter=context.logFilter||'all',shown=w.events.filter(x=>filter==='all'||x.category===filter),seen=new Map(),events=[];
 // Each painting illustrates the latest report it belongs to, and is not repeated further down.
 const hung=new Set(),painting=x=>{const url=context.pictureOf?.(x);return url&&!hung.has(url)&&hung.add(url)?`<img src="${url}" alt="" loading="lazy" decoding="async">`:'';};
 for(const x of shown.map(headline)){const k=x.provenance?null:x.title+'\n'+x.text,prior=k&&seen.get(k);if(prior){prior.ids.push(x.id);prior.repeats++;prior.first=x.day;}else{const y={...x,ids:[x.id],repeats:1,first:x.day};events.push(y);if(k)seen.set(k,y);}}
 return `<p class="intro">Harvests, petitions and turning points in the life of your town.</p><label class="small">Show <select id="log-filter"><option value="all">All reports</option>${categories.map(k=>`<option value="${e(k)}" ${filter===k?'selected':''}>${e(CATEGORY_LABELS[k]||k)}</option>`).join('')}</select></label>${events.map((x,i)=>`${i===CHRONICLE_FIRST?`<details class="log-older"><summary>Older reports · ${events.length-CHRONICLE_FIRST}</summary>`:''}<article data-reports="${e(x.ids.join(' '))}" class="log-entry ${e(x.severity)}"><time>${ico(CATEGORY_ICONS[x.category]??'chronicle',26)}<span>${e(dateLabel(x.day))}<br>${e(CATEGORY_LABELS[x.category]||x.category)}</span></time><div>${painting(x)}${priority(w,x)==='routine'?'':`<span class="notice-label" data-priority="${priority(w,x)}">${priorityLabels[priority(w,x)]}</span>`}<h4>${e(x.title)}${x.repeats>1?` <span class="tag">${x.repeats}× since ${e(dateLabel(x.first))}</span>`:''} ${chronicleDisclosure(x)}</h4><p>${e(prose(x.text))}</p></div></article>`).join('')||'<p class="empty">No reports in this category yet.</p>'}${events.length>CHRONICLE_FIRST?'</details>':''}<p class="fine-print">The 150 most recent reports.</p>`;
}
function diagnostics(w,c){
 return `<p class="fine-print">Version ${e(w.version)} · seed ${w.seed} · day ${w.day}<br>State hash ${e(c.hash||'')} · pending events ${w.queue.length}<br>Accepted commands ${w.journal.length}. Simulation stays independent of rendering speed.</p><button class="secondary" data-action="step">Advance one day</button>`;
}
function advisorOverview(w){
 const diagnostics=cityDiagnostics(w);
 return `<h3>Needs attention</h3><div class="diagnostic-list">${diagnostics.map(d=>`<section><div class="row"><strong>${e(d.label)}</strong><span class="tag">${d.tiles.length} parcel${d.tiles.length===1?'':'s'}</span></div><button class="secondary" data-diagnostic="${e(d.key)}">Show on the map →</button><details><summary>List them</summary><div class="land-grid">${d.tiles.map(id=>{const t=w.map.tiles[id],def=t.building&&getContent(w).buildings[t.building.type];return `<button data-tile="${id}">${def?`<strong>${e(def.name)}</strong>`:''}<small>${whereabouts(w.map,t)}</small></button>`;}).join('')}</div></details></section>`).join('')||`<p class="vcalm">${ico('laurel',40)}<span>All works running: no building, input or street-access trouble.</span></p>`}</div><div class="button-row"><button data-overlay="food">${ico('food',18)} Map: who can eat</button><button data-overlay="access">${ico('access',18)} Map: street access</button></div>`;
}
const LESSON=(started,w)=>([icon,title,text,panel,ref])=>`<article>${ico(icon,40)}<div><h3>${title}${started&&w?.constitution&&ref?` ${why(ref,title)}`:''}</h3><p>${text}</p>${started&&panel?`<button class="text-button" data-panel="${panel}">Open ↗</button>`:''}</div></article>`;
const WALK=['walk','See it from the street','<strong>Street</strong> on the map switch, or <kbd>F</kbd>, puts you on foot: <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> to walk, drag to look, select a door to go in. At night the sky is the real one of the year.'];
/** What a newcomer needs, part by part. A town with a constitution is run by offices and votes; only a campaign saved before there were constitutions is run by its magistrate alone. */
const HOWTO={
 civic:harvest=>[['The first months',[
  ['well','Begin with water and streets','Build a well near homes, extend a street, then buy 200 grain from a neighbour. Let time run on the slowest speed at first.'],
  ['tools','Commission a work','Select any parcel to learn whose it is. Pick a building in the tray below the map, then public ground. The price is paid at once; builders need days, so press <strong>▶</strong>. Owners build the houses themselves.'],
  ['grain','Prepare for the harvest',`Families buy their grain and can go hungry while the granary is full. Distribute grain or open a ration under <strong>Council, Accounts</strong>.${harvest}`,'economy'],
  ['petition','Answer petitions','The number on the top bar is what waits for you. Silence costs goodwill, and sometimes coin.','council'],
  ['laurel','Keep your office','The town votes every year. Bread, answered petitions and patronage win it. Out of office you keep your estates and can still build from the family purse.','society'],
  ['shield','Watch the horizon','War bands and pirates are seen before they strike. Raise a watch, pay them or shelter the country under <strong>Council, Defence</strong>. <kbd>X</kbd> takes you to the next alarm.','realm:arms'],
  WALK]]],
 ruled:harvest=>[
  ['How it works',[
   ['laurel','Where you stand','You are one person in a town, and most things are done by asking, going or waiting. <strong>Your position</strong> says what you may do, whom to ask for the rest, and the three things most worth doing next. Point at a name, a sign or an answer, and a card explains it; on a phone press the name, or the small <strong>i</strong> beside an answer. A grey button says why it is shut when you press it.','position','badge:office'],
   ['clepsydra','A day has four parts','Reading is free. A word, a proposal or a decision takes one part; going to look takes two; a lawsuit or a long ride takes all four; a harvest takes two whole days. <strong>Let the days pass</strong> runs on until somebody needs you. You are not meant to answer everything.','day','badge:parts'],
   ['petition','Matters come to the desk','Each says who began it, who must agree, who pays, who can stop it and who will answer for it, and what happens if you do nothing. Decide it, go and look, write, send somebody, or leave it. Beneath an answer stands what it costs and whom it pleases, and the rest of it on its card.','desk','order:polity.case'],
   ['eye','Going yourself','What you are told is somebody’s version. The page closes, and you stand there. You see one thing that nobody mentioned, and are sometimes given an answer that nobody else has. Where there is nothing new to see, nothing is charged.','desk','thing:visit'],
   ['people','Everybody answers','Whatever you decide, say, promise or give, somebody tells you what comes of it: who is glad, who is not, and what it did to your name.','desk','thing:answer'],
   ['milestone','Rules of your own','When you settle a matter, <strong>And always so</strong> makes it your rule: the next one like it is settled the same way without you, until you strike the rule out. People get used to rules, and adapt to them.','desk','order:polity.custom'],
   ['sella','People who act for you','Leave an affair to somebody in one plain sentence: what, how much, and when to ask you. Each can have one charge, and no time for anything else. Whom you choose shows in the work, and you can always see what he will do next.','charges','order:polity.mandate'],
  ]],
  ['Governing',[
   ['council','Money waits for a decree','Public coin and grain move only when they have been voted. Bring a proposal, see who could be moved, then let the council decide. What you brought stays yours to carry out.','government','refusal:NO_DECREE'],
   ['well','Ask for it on the map','If you do not build, the same trays let you ask. Choose a work and a place: the page then says who must bring it, who decides, and what it would cost if you paid for it yourself.','government','order:polity.propose'],
   ['petition','Where Rome decides','What the leading men agree goes to a Roman as a petition. He grants it, says nothing, or lets it be known what he would like. A friend at Rome can put in a word. What you pay for yourself needs nobody there.','government','thing:petition'],
   ['tools','Works are let by contract','The engineer names a site: whose ground it is, how many doors it serves, what it takes in coins and hands and who will thank you. Take his plan, mend what stands already, or choose the ground yourself on the map. Bids come in on the next market day; half is paid at once, half when you approve the work. Streets are laid by the town’s own people.','government','affair:works'],
   ['laurel','Office is a year, a name lasts','Names are given in forty days before the vote. The others go round for months, ask for words and speak against whoever is in front. Greet those who bring friends, promise only what you can keep, and find somebody to stand beside you. Losing leaves you your seat, your land and your friends.','government','thing:rivals'],
   ['shield','When they come','A raid stops the clock when it is seen, when it is there and when it is over. The chief magistrate arms the men, with the council’s yes, and leads them. A quaestor feeds them and looks after the chest, an aedile the gates and the water. Without an office you still have people, a purse, and a place in the line.','raid','thing:raid'],
   ['milestone','What is left lying','The town goes on without you, but not for nothing: whoever had relied on you pays for it, and whoever sees to it has the thanks. At the end of the year three things are named.','desk','thing:absence'],
   ['basilica','Judge, advocate, accused','You may be asked to judge, to speak for somebody, or to answer for what you did. Accusations point at something real. Proof, character and whoever sits on the bench decide.','desk','affair:justice'],
   ['rostra','Speeches','You speak in five parts, in one of three voices. The crowd knows how things stand, and so does your rival. Whatever you promise is given a date.','stage','order:civic.speech'],
  ]],
  ['Bread and land',[
   ['bread','Bread',`Farms sell what they can spare on market days, and dealers come when the price is worth the voyage. If somebody goes hungry, the books say who, whether money or supply is missing, and what could be proposed.${harvest}`,'books','bar:price'],
   ['estate','Your own land','You live from three fields, not from the town. Write to the steward before the sowing, decide what becomes of the crop, and look at the reasons when a field disappoints.','estate','order:polity.field'],
   ['hinterland','The country','Most people live outside the wall. What you hear from there is old and a little kinder than the truth. Ride out and see. In the week before the harvest you may stay for it: more comes in where you stand by.','country','bar:mood'],
   ['health','Sickness','People see where it is and guess why. Go and look before you spend money: low ground, a bad well and a lodged army are cured differently.','people','bar:health'],
  ]],
  ['People',[
   ['people','Faces','About sixty people are known by name: what they want, whom they owe, what they think of your house. A favour given can be called in once.','faces','bar:tie'],
   ['domus','Your house','Each of your kin is good at something. A son can stand for office or go to the army, a marriage joins two houses, and somebody has to be named in the will.','realm:house','path:family'],
   ['workshop','People you hold as slaves','How they live is your decision, and what they do is their answer to it. You may let them save, promise them freedom, and keep the promise.','familia','bar:resentment'],
   ['market','Shops of the townspeople','People open taverns, bakeries, kilns and presses with their own money, and houses near them grow. Leave empty plots along the streets. You can also set up one of your freed people, and a third of what the shop makes is yours.','resources','thing:shops'],
   ['forum','What is said of the town','Water, bread, justice, quiet and good streets give a town its name. Families come to a good one and leave a bad one. The worst is listed first, with the decree that would mend it.','government','bar:regard'],
  ]],
  ['The world outside',[
   ['region','Next door','Each neighbour has somebody who speaks for it, a rival, and a wish. Learn them, keep your word, and they will help you in a bad year.','region','order:polity.neighbour'],
   ['ship','Your own trade','Lend on somebody’s voyage, take up to a third of a cargo, or let one of your people run a small ship or a string of mules. A loan is lost with the ship, and a share is as good as the sale.','business','thing:trade'],
   ['amphora','Contracts for your house','Somebody lets a work, and you may bid for it: a price, a day, a surety. Then you find lime and hands, and somebody comes with a plumb line. Whoever lets a work, approves it or pays for it cannot bid.','business','thing:contract'],
   ['rome','Rome','Rome is as far away as it was. You need letters from the town, a man to bring you in, and time to wait.','realm:rome','bar:rome'],
   ['route','Leaving town','Before you go, read who acts for you and what falls due while you are away. Not every road is safe. An officer at a post needs orders before he goes far.','journeys','order:visit.go'],
   ['shield','Watch and wall','Bands and pirates are seen before they come. They like the hour before dawn, carry no ladders and make for a gate. Look at who would stand there, by day and by night. You may take command yourself. <kbd>X</kbd> takes you to the next alarm.','posts','affair:alarm'],
  ]],
  ['Reading the page',[
   ['search','Finding a page','Each button on the rail opens one register; its other pages are along the top, or in the list on a phone. <kbd>/</kbd> finds any page, building or person by name.'],
   ['eye','Maps','The eye, at the top right, opens the lenses: whose ground is whose, where water reaches, who eats, what could burn.'],
   ['save','Saving, and going back','The game saves by itself in this browser. <strong>Menu, Download</strong> keeps a copy as a file. If your house or your town falls, you may go on wherever somebody is left to go on.'],
   WALK]]]};
function howto(w,{started,course}={}){
 const reaping=started?harvestDayOf(w,getContent(w).crops.grain,'grain'):-1,harvest=reaping>=w.day?` The first harvest comes in on ${e(dayLabel(w,reaping))}.`:'',row=LESSON(started,w),civic=started&&!w.constitution;
 return `${civic?'':`<h3>Learning the game</h3><p><button type="button" class="cta plain" data-action="first-days">${ico('laurel',22)}The first days: a short story at Cosa</button></p>${courseHTML(civic||!w?.constitution?null:w,course)}`}
 ${HOWTO[civic?'civic':'ruled'](harvest).map(([title,rows],i)=>`<details class="howto-part" ${i?'':'open'}><summary>${title}</summary><div class="howto-grid">${rows.map(row).join('')}</div></details>`).join('')}
 ${civic?'':`<h3>The signs</h3>${signsKey()}${started?`<h3>Everything explained</h3>${index(w).map(([title,refs])=>`<details class="howto-part"><summary>${title}</summary><div class="tags">${refs.map(ref=>link(ref,`<span>${e(entry(w,ref)?.title??ref)}</span>`)).join('')}</div></details>`).join('')}`:''}`}`;
}
// The register lists at most this many entries, nearest the forum first: the whole map is thousands of parcels.
const LAND_LIMIT=60;
function land(w,c){
 const filter=c.landFilter||'built',db=getContent(w),forum=w.map.tiles.find(t=>t.building?.type==='forum')??w.map.tiles[w.map.tiles.length>>1],far=t=>Math.max(Math.abs(t.x-forum.x),Math.abs(t.y-forum.y));
 const all=w.map.tiles.filter(t=>filter==='all'||(filter==='public'?t.owner==='public'&&t.terrain!=='water'&&!t.building&&!t.road:filter==='private'?t.owner==='private':!!t.building)),near=all.toSorted((a,b)=>far(a)-far(b)||a.id-b.id);
 const groups=new Map();
 for(const t of near){
  const name=t.building?db.buildings[t.building.type]?.name??t.building.type:t.road?'Street':GROUND[t.terrain]??t.terrain,at=whereabouts(w.map,t,forum),key=`${name}/${at}/${t.owner}`,g=groups.get(key);
  if(g)g.count++;else groups.set(key,{t,name,at,count:1});
 }
 const shown=[...groups.values()].slice(0,LAND_LIMIT);
 return `<div class="land-bar"><label>Show <select id="land-filter">${[['built','Buildings'],['public','Vacant public land'],['private','Private land'],['all','All parcels']].map(([k,v])=>`<option value="${k}" ${filter===k?'selected':''}>${v}</option>`).join('')}</select></label><span>${n(all.length)} parcel${all.length===1?'':'s'}${groups.size>shown.length?', nearest the forum first':''}</span></div><div class="land-grid">${shown.map(({t,name,at,count})=>`<button data-tile="${t.id}">${ico(t.building?ALIAS[db.buildings[t.building.type]?.role]??db.buildings[t.building.type]?.role??'forum':t.road?'road':GROUND_ICON[t.terrain]??'landscape',26)}<span><strong>${e(name)}${count>1?` ×${count}`:''}</strong><small>${at}${filter==='all'||filter==='built'?` · ${e(t.owner)}`:''}</small></span></button>`).join('')}</div>`;
}
const GROUND={grass:'Open ground',field:'Cultivated land',forest:'Woodland',hill:'Hillside',water:'Water'},GROUND_ICON={field:'farm',forest:'forester',hill:'quarry',water:'water'};
export function panelContent(w,name,context={}){
 switch(name){case'advisors':return advisorOverview(w);case'economy':return economy(w);case'people':return people(w);case'region':return region(w);case'council':return council(w);case'resources':return resources(w);case'chronicle':return chronicle(w,context);case'diagnostics':return diagnostics(w,context);case'credits':return creditsHTML();case'land':return land(w,context);case'howto':return howto(w,context);case'menu':return `<div class="button-row"><button data-action="close">Return to the settlement</button><button data-action="save">Save locally</button><button data-action="download-save">Download save</button><button data-panel="settings">Settings</button><button data-action="menu">Return to title</button></div>`;default:return '<p>Unknown panel.</p>';}
}
