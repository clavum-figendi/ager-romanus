import {ico} from './icons.js';
import {campaignPainting,settingPicture} from './campaign-art.js';
import {quotesFor} from './ancient-excerpts.js';
import {escapeHTML as e} from './view.js';
import {OSTIA_CITY_MAP} from './atlas-data.js';
import {creditsHTML} from './credits.js';
import {HISTORY,PARTS,hasHistory,historyFor} from './history.js';
import {HISTORICAL_CLAIMS,SOURCE_RECORDS,claimsFor} from './knowledge.js';
import {townOf} from './towns.js';
import {PLATES} from './plates.js';
import {POSTERS} from './stage-plates.js';
import {sceneArtURL} from './city-sprites.js';
import {disc} from './surety.js';
// The painting for each entry: a wide scene where one exists, otherwise a plate. The place entry takes its town's plate.
const ENTRY_ART=Object.freeze({day:'office',office:'curia',decree:'senate-answer',contracts:'quarry',votes:'comitium',courts:'basilica',speech:'forum',people:'households',ties:'border-fair',house:'patron-heir',slavery:'weaver',health:'fever',agriculture:'tenant-harvest',estate:'vineyard',country:'farm',granary:'granary',pasture:'pasture',property:'rent-tablet',road:'road',well:'fountain',market:'market-day',temple:'temple',games:'festival-procession',resources:'foundry',landing:'landing',neighbors:'caravan',trade:'warehouse',levy:'levy',defence:'raid',rome:'census',models:'office',verres:'threshingfloor',art:'generated-colony',boards:'scripta'});
const entryArt=(id,town,wide=false)=>{const key=id==='scenario'?town?.place??'ostia':ENTRY_ART[id];return (wide&&sceneArtURL(key))||PLATES[key]||sceneArtURL(key)||POSTERS[key]||(id==='scenario'?campaignPainting(null,key):null);};
// Entries whose passages stand under an older subject.
const QUOTED=Object.freeze({estate:'farm',country:'farm',votes:'office',contracts:'property',ties:'neighbors',defence:'levy'});
const passagesFor=id=>quotesFor(QUOTED[id]??id);
export function quoteTooltip(key){const q=hasHistory(key)&&passagesFor(historyFor(key).id)[0];return q?`<blockquote>“${e(q.quote)}”</blockquote><cite>${e(q.author)} · ${e(q.work)} ${e(q.passage)}</cite>`:'';}
/** A class of evidence with its disc. */
const classed=label=>`${disc(/^(?:directly )?attested/i.test(label)?/invented|reconstructed/i.test(label)?'partly':'attested':/^strong/i.test(label)?/invented/i.test(label)?'partly':'inferred':/^(?:tentative|disputed)/i.test(label)?'inferred':'invented','',/^disputed/i.test(label))} <span>${e(label)}</span>`;
/** The statements a side of the game rests on, each with its class of evidence, its passages and what the game does with it. */
const claimRegister=claims=>claims.length?`<h3>Claim register</h3><p class="fine-print">Sources, dates, places, and what the game makes of them.</p>${claims.map(c=>`<details class="history-item" data-claim-id="${e(c.id)}"><summary>${e(c.statement)}</summary><p class="sure-line">${classed(c.classification)}</p><p>${e(c.chronology)}<br>${e(c.geography)}</p><p><strong>In the game.</strong> ${e(c.abstraction)}</p>${c.sources.map(ref=>{const s=SOURCE_RECORDS[ref.id];return `<p class="source">[${s.ledger}] ${e(s.author)}, ${e(s.work)} · ${e(ref.passage)}<br>${e(s.kind)} · ${e(s.language)} · ${e(s.date)}<a href="${e(s.url)}" target="_blank" rel="noopener noreferrer">${e(s.url)}</a></p><p>${e(s.bias)}</p>`;}).join('')}</details>`).join('')}`:'';
const passage=q=>`<article class="ancient-passage"><blockquote>“${e(q.quote)}”</blockquote><cite>${e(q.author)} · ${e(q.sourceInfo.composition.split(';')[0].replace(/\.$/, ''))} · <a href="${e(q.sourceUrl)}" target="_blank" rel="noopener noreferrer" title="${e(q.rights.credit)}">Source ↗</a><span class="cite-ref"><em>${e(q.work)}</em> ${e(q.passage)} · tr. ${e(q.translator)}</span></cite></article>`;
/** Where the town being played stands in the record; Ostia's survey for the oldest campaigns. */
const placeNote=town=>town?`<p>${e([town.title?.blurb,town.interpretation].filter(Boolean).join(' '))}</p><p class="source">${town.founded?`Founded ${town.founded}`:`First named ${town.named}`} BCE · ${e(town.geography)} · <a href="${e(town.source)}" target="_blank" rel="noopener noreferrer">${e(town.authority)} ↗</a></p>`:`<details class="source-details"><summary>The site & ancient landscape of Ostia</summary><p>${e(OSTIA_CITY_MAP.provenance.layout)}</p><p>${e(OSTIA_CITY_MAP.provenance.water)}</p><p>${e(OSTIA_CITY_MAP.provenance.office)}</p><a href="${e(OSTIA_CITY_MAP.sourceUrl)}" target="_blank" rel="noopener noreferrer">Archaeology of Ostia ↗</a></details>`;
// All source text is escaped before insertion; only project-authored markup is rendered.
export function civilopediaPanel(key=null,w=null){
 const town=townOf(w?.options?.scenario),titleOf=h=>h.id==='scenario'?town?.town??'Your town':h.title;
 const picture=(id,wide)=>{const src=id==='scenario'&&w?.options?settingPicture(w):entryArt(id,town,wide);return src?`<img class="${wide?'codex-plate':'card-plate'}" src="${src}" alt="" loading="lazy">`:'';};
 if(!key)return `<p class="intro">What is known, what is guessed and what is made up, side by side with the words of ancient writers.</p>${PARTS.map(([part,name])=>`<h3 class="codex-part">${name}</h3><div class="codex-index">${HISTORY.filter(h=>h.part===part).map(h=>`<button data-history="${h.id}">${picture(h.id,false)||ico(h.id,64)}<span>${e(titleOf(h))}</span></button>`).join('')}</div>`).join('')}<details class="source-details"><summary>Sources & evidence register</summary>${claimRegister(HISTORICAL_CLAIMS)}</details>`;
 const h=historyFor(key),id=h.id,claims=claimsFor(id);
 return `<button class="text-button" data-action="all-history">← Compendium</button><div class="codex-cover">${picture(id,true)||ico(id,112)}<div><h3>${e(titleOf(h))} ${h.evidence?classed(h.evidence).split(' <span>')[0]:''}</h3><p>${e(h.text)}</p></div></div>
 ${id==='scenario'?placeNote(town):''}<p class="codex-rule"><strong>In the game.</strong> ${e(h.mechanic)}</p>
 ${h.panel&&w?.constitution?`<button class="secondary" data-panel="${h.panel}">Open the page</button>`:''}
 ${id==='scenario'&&town?'':passagesFor(id).map(passage).join('')}${id==='art'?creditsHTML():''}
 <details class="source-details"><summary>How sure is this?</summary><p class="sure-line">${classed(h.evidence)}</p>${h.source?`<p class="source">${e(h.source.label)}<a href="${e(h.source.url)}" target="_blank" rel="noopener noreferrer">${e(h.source.url)}</a></p><p>${e(h.source.bias)}</p>`:''}${claimRegister(claims)}</details>`;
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
