import { tally } from './number-words.js';
import {ico} from './icons.js';
import {ruralAsset} from './hinterland-art.js';
import {frontierPanorama} from './frontier-art.js';
import './hinterland-styles.js';
import {newContracts} from './contracts.js';
import {validateCommand,command as apply} from './sim.js';
import {trialWorld} from './trial-world.js';
import {hinterlandModel,farmTrack} from './hinterland-model.js';
import {canonicalHash} from './kernel.js';
import {escapeHTML as esc,dayLabel} from './view.js';
import {settingPicture} from './campaign-art.js';
import {estateScene,hamletSummary} from './hinterland-detail.js';

// A farm track is a batch of public road works, checked in order on a copy so
// later parcels see the stocks the earlier ones spend.
function trackAction(w,e){
 const path=farmTrack(w,e.id);if(!path)return null;
 const commands=path.map(tile=>({type:'build',building:'road',tile})),candidate=trialWorld(w);
 let reason='';for(const c of commands){const r=validateCommand(candidate,c);if(!r.ok){reason=r.message;break;}apply(candidate,c);}
 const d=w.content.buildings.road;
 return {id:`rural-track-${e.id}-${path.join('.')}`,estate:e.id,label:'Lay a farm track',picture:'road',command:commands[0],commands,enabled:!reason,reason,cost:`${tally(path.length, 'parcels')} · ${tally(path.length*d.cost, 'coins')} · ${path.length*d.stone} stone`};
}
export function hinterlandActions(w,selection){
 if(!w.map)return [];
 const m=hinterlandModel(w),h=m.hamlets.find(h=>selection?.kind==='hamlet'&&h.id===selection.id),estates=m.estates.filter(e=>h?h.members.includes(e.id):selection?.kind==='estate'&&e.id===selection.id),out=[];
 for(const e of estates){const a=trackAction(w,e);if(a)out.push(a);}
 if(!w.society||!w.logistics)return out;
 const actor=w.society.actors.find(a=>a.id===w.society.player),family=w.society.groups.find(g=>g.id===actor?.group);
 if(!family)return out;
 const add=(e,label,picture,command,cost)=>{const result=validateCommand(w,command);out.push({id:`rural-${canonicalHash(command)}`,estate:e.id,label,picture,command,enabled:result.ok,reason:result.ok?'':result.message,cost});};
 for(const e of estates){
  if(e.owner===family.id){
   for(const [crop,d] of Object.entries(w.content.crops))if(crop!==e.crop)add(e,`Plant ${d.name??crop}`,'crop',{type:'logistics.crop',estate:e.id,crop},`${newContracts(w)&&crop==='grain'?'Seed committed during field work':'20 estate grain'} + 5 family coins`);
   if(!e.tenure.tenant){const tenant=w.society.groups.find(g=>g.id!==e.owner&&g.tenure==='tenant');if(tenant)add(e,`Lease · ${tenant.name}`,'lease',{type:'society.lease',estate:e.id,tenant:tenant.id,rent:e.area,days:360},`${tally(e.area, 'coins')} / 30 days · 360 days`);}
  }else{
   // Offer only acquisition by the player's family; never a forced third-party sale.
   const owner=w.society.groups.find(g=>g.id===e.owner),offer=Math.max(20,e.area*12+Math.floor(e.grain/20)-Math.min(e.area*6,Math.floor((owner?.debt??0)/10)));
   add(e,'Negotiate family title','title',{type:'society.landSale',estate:e.id,buyer:family.id,offer},`${offer} family coins`);
  }
  for(const [commodity,q] of Object.entries(e.products))if(q>0)add(e,`Buy & haul ${commodity}`,'haul',{type:'logistics.purchaseProduct',estate:e.id,commodity,quantity:Math.min(q,50)},`${Math.min(q,50)*w.logistics.market.prices[commodity]} public coins + ${Math.ceil(Math.min(q,50)*e.haul.cost/100)} freight`);
  for(const site of e.sites){
   if(site.owner!=='public')continue;
   for(const workers of [4,8,12])if(workers!==site.workers)add(e,`${site.name} · ${workers} crew`,'crew',{type:'logistics.extract',tile:site.tile,workers},'Assigned available labour; extraction consumes tools / fuel');
   for(const buffer of site.buffers)for(const [commodity,q] of Object.entries(buffer.goods))if(q>0)add(e,`Haul ${Math.min(q,50)} ${commodity}`,'haul',{type:'logistics.haul',tile:buffer.tile,commodity,quantity:Math.min(q,50)},`${Math.ceil(Math.min(q,50)*buffer.haul.cost/100)} public coins freight`);
  }
 }
 return [...new Map(out.map(a=>[a.id,a])).values()];
}
/** What is shown of a farm or a hamlet. `district`: the account of the district that a hamlet is in the town’s books, by its number. */
export function inspectorHTML(w,selection,district){
 const m=hinterlandModel(w),entity=(selection?.kind==='hamlet'?m.hamlets:m.estates).find(e=>e.id===selection?.id);if(!entity)return '';
 const hamlet=selection.kind==='hamlet',actions=hinterlandActions(w,selection),members=hamlet?m.estates.filter(e=>entity.members.includes(e.id)):[entity];
 const short=id=>esc(m.estates.find(e=>e.id===id)?.name.replace(/^Fundus /,'')??`Estate ${id+1}`);
 const picture=(kind,cls='')=>`<img class="${cls}" src="${ruralAsset(kind,m.region.id)}" alt="${kind==='hamlet'?'Farm cluster':kind==='sanctuary'?esc(m.region.sanctuary):'Courtyard estate'}" width="310" height="230">`;
 const button=a=>`<button class="rural-action" data-rural-action="${a.id}" ${a.enabled?'':'disabled'} title="${esc(a.reason||a.cost)}">${ico(a.picture==='crop'?'grain':a.picture==='haul'?'landing':a.picture==='crew'?'people':a.picture==='road'?'road':'property',44)}<span>${esc(a.label)}<small>${hamlet?`${short(a.estate)} · `:''}${esc(a.cost)}</small>${a.reason?`<small>${esc(a.reason)}</small>`:''}</span></button>`;
 const urgency=a=>a.picture==='road'?-1:a.picture==='haul'?0:a.picture==='lease'?1:a.picture==='crop'?2:3;
 const priority=actions.filter(a=>a.enabled).sort((a,b)=>urgency(a)-urgency(b)||a.estate-b.estate).slice(0,3),secondary=actions.filter(a=>!priority.includes(a));
 const facts=e=>`<dl class="rural-facts"><div><dt>Planting: ${esc(e.crop)}${e.grove?esc(e.grove==='grapes'?' with vines among it':' with olive trees among it'):''}</dt><dd>${esc(e.production.stage)} · ${esc(e.production.commodity)}</dd></div><div><dt>Next harvest</dt><dd>${esc(dayLabel(w,e.production.harvestDay))} · ${tally(e.production.daysUntil, 'days')}</dd></div><div><dt>Soil / area</dt><dd>${e.soil} / 100 · ${tally(e.area, 'units')}</dd></div><div><dt>Labour / access</dt><dd>${e.labor} · ${e.connected?'farm track':'no track'}${e.haul?` · ${tally(e.haul.days, 'days')}’ haul`:''}</dd></div></dl><p class="rural-subtitle">${esc(e.ownerName)}</p>`;
 const summary=hamlet?hamletSummary(m,entity):null;
 const overview=hamlet?`<dl class="rural-facts"><div><dt>Grain held</dt><dd>${Number(summary.grain).toLocaleString('en')} · private</dd></div><div><dt>Roads to town</dt><dd>${summary.connected} of ${summary.holdings} holdings</dd></div><div><dt>Workers</dt><dd>${summary.labor}</dd></div><div><dt>On the road</dt><dd>${summary.shipments} ${summary.shipments===1?'shipment':'shipments'}</dd></div></dl><p class="rural-provenance">A hamlet is a group of holdings. Choose one below to manage its title, planting or road.</p>`:`<p class="rural-subtitle">${esc(estateScene(entity,w.day).activity)} · illustrative seasonal work</p>`;
 const comparison=hamlet?`${overview}<h4>Estate comparison</h4><div class="rural-comparison"><table><thead><tr><th>Estate</th><th>Grain</th><th>Soil</th><th>Hands</th><th>Next harvest</th><th>Track</th></tr></thead><tbody>${members.map(e=>`<tr><td><button data-rural-estate="${e.id}" aria-label="Inspect ${esc(e.name)}">${short(e.id)}</button></td><td>${Number(e.grain).toLocaleString('en')}</td><td>${e.soil}</td><td>${e.labor}</td><td>${e.production.daysUntil}d</td><td>${e.connected?'Yes':'No'}</td></tr>`).join('')}</tbody></table></div><div class="rural-members">${members.map(e=>`<button data-rural-estate="${e.id}">${picture('estate')}<span>${esc(e.name)}<small>${esc(e.crop)} · ${e.area} area · ${esc(e.ownerName)}</small></span></button>`).join('')}</div>`:overview+facts(entity);
 const plate=settingPicture(w);
 const landscape=m.region.source?`<figure class="rural-landscape">${plate?`<img src="${plate}" alt="">`:frontierPanorama(w.options.scenario,'inspector')}<figcaption>${esc(m.region.caption)} <a href="${esc(m.region.source.url)}" target="_blank" rel="noopener noreferrer">${esc(m.region.source.title)}</a></figcaption></figure>`:'';
 const freight=members.flatMap(e=>e.shipments.filter(s=>s.status!=='arrived').map(s=>({estate:e.id,...s})));
 return `<section class="rural-inspector" aria-label="Rural inspector"><button class="x" data-action="close-rural" aria-label="Close rural inspector" data-ico-btn="close"></button>${landscape}${picture(hamlet?'hamlet':'estate','rural-portrait')}<h3>${esc(entity.name)}</h3>${hamlet&&district&&entity.district!==null?`<div class="rural-district">${district(entity.district)}</div>`:''}${!hamlet&&Number.isInteger(entity.tile)?`<button class="secondary" data-tile="${entity.tile}">Show farm on the town map</button>`:''}${hamlet?'':'<button class="secondary" data-action="survey-fields">Survey &amp; field work</button>'}<p class="rural-subtitle">${hamlet?'Farm cluster':'Private holding'}</p>${hamlet?'':`<div class="rural-stocks" aria-label="Private estate stocks" title="Planting: ${esc(entity.crop)}">${ico('grain',38)}<strong>${Number(entity.grain).toLocaleString('en')}</strong><span>grain reserve<br>${Object.entries(entity.products).map(([k,q])=>`${q} ${esc(k)}`).join(' · ')}</span></div>`}${comparison}${!hamlet&&!entity.connected?'<p class="rural-warning">No farm track to the town: only mules carry its harvest, a little each month. Build it a track below.</p>':''}<h4>Priority actions</h4><p class="rural-subtitle">${priority.length?'':'No lawful action available now. Open management for exact authority, stock or seasonal restrictions.'}</p><div class="rural-actions">${priority.map(button).join('')}</div>${freight.length?`<h4>Freight in progress</h4>${freight.map(s=>`<p class="rural-freight">${short(s.estate)} · ${s.quantity} ${esc(s.commodity)} · ${esc(s.status)} · due ${esc(dayLabel(w,s.due))}</p>`).join('')}`:''}<details><summary>Details & management (${secondary.length})</summary><div class="rural-actions">${secondary.map(button).join('')}</div>${members.map(e=>`<p>${esc(e.name)} · ${esc(e.ownerName)}. ${e.tenure?.tenant?`Tenant ${esc(w.society.groups.find(g=>g.id===e.tenure.tenant).name)}, rent ${e.tenure.rent} / 30 days, arrears ${e.tenure.arrears}.`:''}</p>`).join('')}${picture('sanctuary','rural-portrait')}<p class="rural-provenance">${esc(m.region.sanctuary)}</p></details></section>`;
}
// Recompute against current world at click time; no stale enabled-state privilege.
export function bindHinterlandInspector(root,{getWorld,getSelection,onCommand,onSelect}){
 const click=event=>{const target=event.target.closest('[data-rural-action],[data-rural-estate]');if(!target||!root.contains(target))return;
 if(target.dataset.ruralEstate!==undefined){onSelect?.({kind:'estate',id:Number(target.dataset.ruralEstate)});return;}
 const a=hinterlandActions(getWorld(),getSelection()).find(a=>a.id===target.dataset.ruralAction);if(a?.enabled)for(const c of a.commands??[a.command])onCommand?.({...c});
 };root.addEventListener('click',click);return ()=>root.removeEventListener('click',click);
}
