import {settingPicture} from './campaign-art.js';
import {quotesFor} from './ancient-excerpts.js';
import {escapeHTML as e} from './view.js';
import {illustration} from './illustrations.js';
import {OSTIA_CITY_MAP} from './atlas-data.js';
import {creditsHTML} from './credits.js';
import {historicalClaimRegister} from './panels.js';
import {townOf} from './towns.js';
import {PLATES} from './plates.js';
import {sceneArtURL} from './city-sprites.js';
// The painting for each topic: a wide scene where one exists, otherwise a plate. The place entry takes its town's plate.
const TOPIC_ART=Object.freeze({agriculture:'tenant-harvest',road:'bridge',well:'fountain',granary:'granary',market:'market-day',property:'rent-tablet',people:'households',temple:'festival-procession',levy:'levy',landing:'landing',resources:'foundry',pasture:'pasture',health:'clinic',neighbors:'border-fair',art:'atlas'});
const topicArt=(id,town,wide=false)=>{const key=id==='scenario'?town?.place??'ostia':TOPIC_ART[id];return (wide&&sceneArtURL(key))||PLATES[key]||sceneArtURL(key)||null;};
const TOPICS={scenario:['Ostia','At the mouth of the Tiber, sea routes meet the road to Roma. Explore the fortified town, its surrounding countryside and the Mediterranean.'],agriculture:['Fields & harvests','Follow the seasons. Seed, labour, rainfall and healthy soil sustain the town’s grain supply.'],road:['Roads & journeys','Connect farms, workshops and public buildings. Reliable approaches bring goods, customers and opportunities.'],well:['Water','Place water close to homes and working places. Follow the river out into the surrounding landscape.'],granary:['Grain stores','Keep a reserve for lean months. Ships and carts must arrive before their cargo can feed the town.'],market:['Markets','Trade links producers to households. Watch both available food and the ability to pay for it.'],property:['Land & ownership','Public works need public land. Negotiate for private plots, manage leases and respect sacred ground.'],people:['Households','Meet the people whose work supports the town. Wealth, food access and debt shape their choices.'],temple:['Rites & festivals','Gatherings bring neighbours together. Set the calendar, support a sanctuary and prepare grain for shared meals.'],levy:['Service to Rome','Military obligations compete with harvest and construction for workers and supplies.'],landing:['River & sea','Landings connect your warehouses to passing boats. Routes, seasons and capacity determine each journey.'],resources:['Stone, wood & iron','Work the landscape with care. Materials need labour, tools, processing and transport.'],pasture:['Herds & grazing','Cattle provide traction; sheep provide wool. Feed and healthy pasture support the herds and their products.'],health:['Health & care','Food, water and the crowded life of the town affect household health.'],neighbors:['Neighbors','Offer help, trade, exchange news and maintain relationships beyond your walls.'],art:['Atlas & credits','Explore the sources behind the map, buildings, music and words.']};
const aliases={farm:'agriculture',housing:'people',quarry:'resources',mine:'resources',smithy:'resources',forester:'resources',clinic:'health',firewatch:'health',forum:'property',workshop:'market'};
function topic(key){return Object.hasOwn(TOPICS,key)?key:aliases[key]||'scenario';}
export function quoteTooltip(key){const q=quotesFor(topic(key))[0];return q?`<blockquote>“${e(q.quote)}”</blockquote><cite>${e(q.author)} · ${e(q.work)} ${e(q.passage)}</cite>`:'';}
// All source text is escaped before insertion; only project-authored markup is rendered.
/** The place entry belongs to the town being played; Ostia is the default for the first campaigns. */
const placeOf=w=>{const t=townOf(w?.options?.scenario);return t?[t.town,[t.title?.blurb,t.interpretation].filter(Boolean).join(' '),t]:[...TOPICS.scenario,null];};
export function civilopediaPanel(key=null,w=null){
 const [place,placeText,town]=placeOf(w);
 const picture=(id,wide)=>{const src=id==='scenario'&&w?.options?settingPicture(w):topicArt(id,town,wide);return src?`<img class="${wide?'codex-plate':'card-plate'}" src="${src}" alt="" loading="lazy">`:'';};
 if(!key)return `<p class="intro">Life around the Mediterranean, in the words of ancient writers.</p><div class="codex-index">${Object.entries(TOPICS).map(([id,[title]])=>`<button data-history="${id}" translate="no">${picture(id,false)||illustration(id,64)}<span>${e(id==='scenario'?place:title)}</span></button>`).join('')}</div>`;
 const id=topic(key),[title,text]=id==='scenario'?[place,placeText]:TOPICS[id],quotes=id==='scenario'&&town?[]:quotesFor(id);
 return `<button class="text-button" data-action="all-history">← Compendium</button><div class="codex-cover">${picture(id,true)||illustration(id,112)}<div><h3 translate="no">${e(title)}</h3><p>${e(text)}</p></div></div>${quotes.map(q=>`<article class="ancient-passage"><blockquote>“${e(q.quote)}”</blockquote><cite>${e(q.author)} · ${e(q.sourceInfo.composition.split(';')[0].replace(/\.$/, ''))} · <a href="${e(q.sourceUrl)}" target="_blank" rel="noopener noreferrer" title="${e(q.rights.credit)}">Source ↗</a><span class="cite-ref"><em>${e(q.work)}</em> ${e(q.passage)} · tr. ${e(q.translator)}</span></cite></article>`).join('')}${id==='scenario'&&town?`<p class="source">Founded ${town.founded} BCE · ${e(town.geography)} · <a href="${e(town.source)}" target="_blank" rel="noopener noreferrer">${e(town.authority)} ↗</a></p>`:id==='scenario'?`<details class="source-details"><summary>The site & ancient landscape</summary><p>${e(OSTIA_CITY_MAP.provenance.layout)}</p><p>${e(OSTIA_CITY_MAP.provenance.water)}</p><p>${e(OSTIA_CITY_MAP.provenance.office)}</p><a href="${e(OSTIA_CITY_MAP.sourceUrl)}" target="_blank" rel="noopener noreferrer">Archaeology of Ostia ↗</a></details>`:''}${id==='art'?creditsHTML():''}<details class="source-details"><summary>Sources & evidence register</summary>${historicalClaimRegister(id==='art'?{}:{historyKey:id})}</details>`;
}
export class CivilopediaHints{
 constructor(){
  this.element=document.createElement('aside');this.element.className='quote-tooltip';this.element.id='ancient-quote-tooltip';this.element.setAttribute('role','tooltip');this.element.hidden=true;document.body.append(this.element);this.listeners=[];
  const listen=(event,fn)=>{document.addEventListener(event,fn);this.listeners.push([event,fn]);};
  const show=event=>{const trigger=event.target.closest?.('[data-quote]');if(!trigger)return;const html=quoteTooltip(trigger.dataset.quote);if(!html)return;this.hide();this.trigger=trigger;this.previousDescription=trigger.getAttribute('aria-describedby');trigger.setAttribute('aria-describedby',this.element.id);this.element.innerHTML=html;this.element.hidden=false;const r=trigger.getBoundingClientRect(),box=this.element.getBoundingClientRect();this.element.style.left=Math.max(8,Math.min(innerWidth-box.width-8,r.left))+'px';this.element.style.top=Math.max(8,Math.min(innerHeight-box.height-8,r.bottom+8))+'px';};
  listen('pointerover',show);listen('focusin',show);
  listen('pointerout',event=>{if(this.trigger?.contains(event.target)&&!this.trigger.contains(event.relatedTarget))this.hide();});
  listen('focusout',event=>{if(this.trigger?.contains(event.target))this.hide();});
  listen('keydown',event=>{if(event.key==='Escape')this.hide();});listen('click',()=>this.hide());
 }
 hide(){if(this.trigger){if(this.previousDescription)this.trigger.setAttribute('aria-describedby',this.previousDescription);else this.trigger.removeAttribute('aria-describedby');}this.trigger=null;this.element.hidden=true;}
 destroy(){this.hide();for(const [name,fn]of this.listeners)document.removeEventListener(name,fn);this.element.remove();}
}
