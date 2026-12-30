import {renderTrade} from './panel-engine.js';
import {escapeHTML as e,number as n,dayLabel,whereabouts} from './view.js';
import {getBuildings,getContent} from './content.js';
import {readSociety} from './society.js';
import {regionalGraph,publicStock,commodityBalance} from './logistics.js';
import {edgeAvailable} from './transport-graph.js';
import {harvestDayOf} from './living.js';
import {cropName} from './crop-calendars.js';
import {ico} from './icons.js';
import {OWNERS,parcelIcon,parcelName,workName} from './parcel-name.js';
import {tally} from './number-words.js';
import {shut} from './ask-instead.js';
const fields={extract:{tile:'n',workers:'n'},haul:{tile:'n',commodity:'s',quantity:'n'},crop:{estate:'n',crop:'s'},trade:{commodity:'s',quantity:'n',direction:'s'},purchaseProduct:{estate:'n',commodity:'s',quantity:'n'}};
export function logisticsCommandFromFields(type,data){if(!Object.hasOwn(fields,type))throw new Error('Unknown logistics action');const c={type:'logistics.'+type};for(const[k,kind]of Object.entries(fields[type])){if(typeof data[k]!=='string'||!data[k])throw new Error('Missing '+k);c[k]=kind==='n'?Number(data[k]):data[k];if(kind==='n'&&!Number.isSafeInteger(c[k]))throw new Error('Enter a whole number for '+k);}return c;}
const select=(name,label,rows,value)=>`<label>${e(label)}<select name="${name}">${rows.map(([id,text])=>`<option value="${e(id)}" ${String(id)===String(value)?'selected':''}>${e(text)}</option>`).join('')}</select></label>`;
const quantity=(name,label,value,max=1000000)=>`<label>${label}<input name="${name}" type="number" min="1" max="${max}" value="${value}" required></label>`;
const form=(type,body,label)=>`<form class="governance-form" data-logistics-command="${type}">${body}<button class="secondary" type="submit">${e(label)}</button></form>`;
const hidden=(name,value)=>`<input type="hidden" name="${name}" value="${e(value)}">`;
function cargo(w,values){
 let done=0,moving=0;
 const start=values.length;
 values.push(0,0);
 function add(s,legacy){
  const p=legacy?w.logistics.legacy[s.id]:s,status=p?.status||s.status;
  if(status==='arrived'){done++;return;}
  const from=legacy?(w.neighbors.find(a=>a.id===s.from)?.name||s.from):'';
  values.push(n(s.quantity),legacy?'grain':e(s.commodity),from?e(from):'',e(s.to),
    e(status==='transit'&&p?.due?dayLabel(w,p.due):status),legacy?0:s.reroutes||0);
  moving++;
 }
 for(const s of w.logistics.shipments)add(s,false);
 for(const s of w.shipments)add(s,true);
 values[start]=done;values[start+1]=moving;
}
/** The ways between the town and its neighbours, and the cargoes on them. */
export function regionPanel(w){
 const g=regionalGraph(w),values=[e(getContent(w).scenarios[w.options.scenario||'colony'].name),w.neighbors.length];
 for(const a of w.neighbors)values.push(e(a.id),e(a.name));
 const options={day:w.day,quantity:1,waterLevel:w.weather==='dry'?45:w.weather==='storm'?140:100};
 values.push(g.edges.length);
 for(const x of g.edges)values.push(x.id,x.from,x.to,e(x.type),x.days,x.cost,x.capacity,edgeAvailable(x,options));
 cargo(w,values);
 return renderTrade(values);
}
/** The next day a crop is cut: its harvest day in this solar year, or the next. */
const nextHarvest=(w,crop)=>{const d=Math.floor((w.day-1)/360)*360+harvestDayOf(w,crop);return d>w.day?d:d+360;};
/** Whether the books of every good agree with what lies in the stores; for Settings, Diagnostics. */
export function stockAudit(w){
 const off=Object.entries(commodityBalance(w)).filter(([,v])=>v.error);
 return off.length?`<div class="table-scroll"><table><thead><tr><th>Commodity</th><th class="num">Actual</th><th class="num">Expected</th></tr></thead><tbody>${off.map(([k,v])=>`<tr><td>${e(k)}</td><td class="num">${n(v.actual)}</td><td class="num">${n(v.expected)}</td></tr>`).join('')}</tbody></table></div>`:'<p>All stocks reconcile.</p>';
}
const goodName=(w,k)=>getContent(w).commodities[k].name;
const inHand=goods=>Object.entries(goods).filter(([,q])=>q>0);
/** What lies in a store, in a line: “125 wool · 4 meat”. */
const contents=(w,goods)=>inHand(goods).map(([k,q])=>`${n(q)} ${e(goodName(w,k).toLowerCase())}`).join(' · ');
const choice=(w,goods)=>select('commodity','What',inHand(goods).map(([k])=>[k,goodName(w,k)]));
const howMany=(value,max)=>quantity('quantity','How much',value,max);
/** A button that takes a work in hand: the next click on the map says where. */
const work=(w,k)=>`<button class="secondary with-ico" data-tool="${k}">${ico(k,20)}${e(workName(w,k))}</button>`;
/** A parcel by its name and place, and a way to it. */
const place=(w,tile)=>{const t=w.map.tiles[tile];return `${ico(parcelIcon(w,t),22)}<span>${e(parcelName(w,t))} · ${whereabouts(w.map,t)}</span>`;};
const show=tile=>`<button data-tile="${tile}" class="text-button">Show on the map</button>`;
export function resourcePanel(w){
 const l=w.logistics,db=getContent(w),b=getBuildings(w),s=readSociety(w),family=s.actors.find(a=>a.id===s.player).group,nameOf=id=>s.groups.find(g=>g.id===id)?.name??id,ownerOf=estate=>nameOf(s.tenures.find(t=>t.estate===estate)?.owner);
 const goods=Object.keys(db.commodities).filter(k=>k!=='grain'),{held=[],rest=[]}=Object.groupBy(goods,k=>publicStock(w,k)>0?'held':'rest');
 const table=(rows,ours)=>`<div class="table-scroll"><table><thead><tr><th>Goods</th>${ours?'<th class="num">In store</th>':''}<th class="num">At market</th><th class="num">Price</th></tr></thead><tbody>${rows.map(k=>`<tr><td>${ico(k,18)} ${e(goodName(w,k))}</td>${ours?`<td class="num">${n(publicStock(w,k))}</td>`:''}<td class="num">${n(l.market.goods[k])}</td><td class="num">${tally(l.market.prices[k],'coins')}</td></tr>`).join('')}</tbody></table></div>`;
 const sites=w.map.tiles.filter(t=>t.owner==='public'&&['quarry','mine','forester'].includes(b[t.building?.type]?.role)),ground=t=>l.deposits.filter(d=>d.tile===t.id).map(d=>`${n(d.remaining)} ${e(goodName(w,d.commodity).toLowerCase())}`).join(', ')||'the woods beside it';
 const crews=sites.map(t=>`<section class="petition"><h4 class="with-ico">${place(w,t.id)}</h4><p class="small">${t.building.progress<100?`${t.building.progress}% complete. `:''}There is still: ${ground(t)}.</p>${form('extract',hidden('tile',t.id)+quantity('workers','Men a month',l.workers[t.id]??8,24),'Send the crew')}${show(t.id)}</section>`).join('');
 const waiting=l.stores.filter(x=>inHand(x.goods).length).map(x=>{const {owner}=w.map.tiles[x.tile];return `<section class="petition"><h4 class="with-ico">${place(w,x.tile)}</h4><p>${contents(w,x.goods)}${owner==='public'?'':` · ${OWNERS[owner]}`}</p>${owner==='public'?form('haul',hidden('tile',x.tile)+choice(w,x.goods)+howMany(Math.min(20,...inHand(x.goods).map(([,q])=>q))),'Haul it to town'):''}</section>`;}).join('');
 const cropOf=estate=>l.crops.find(c=>c.estate===estate).crop,fields=s.tenures.filter(t=>t.owner===family),other=fields.length&&Object.keys(db.crops).find(k=>k!==cropOf(fields[0].estate));
 const sown=Object.entries(l.crops.reduce((m,c)=>{const r=m[s.tenures.find(t=>t.estate===c.estate)?.owner]??={};r[c.crop]=(r[c.crop]??0)+1;return m;},{})).map(([o,r])=>`<tr><td>${e(nameOf(o))}</td><td class="num">${n(Object.values(r).reduce((x,y)=>x+y,0))}</td><td class="num">${Object.entries(r).map(([k,q])=>`${e(cropName(db.crops[k]))} ${q}`).join(' · ')}</td></tr>`).join('');
 const herds=l.grazing.map(g=>{const h=w.herds[g.herd];return `<p class="with-ico">${ico(h.species,26)}<span><strong>${e(h.species[0].toUpperCase()+h.species.slice(1))} · ${n(h.count)}</strong><br><small>${e(ownerOf(g.estate)??h.owner)} · ${whereabouts(w.map,w.map.tiles[g.tile])} · grass ${g.grass}% · sick ${g.disease}%</small></span></p>`;}).join('');
 return `<h4>In the public stores</h4>${held.length?table(held,true):'<p class="empty">The public stores hold no goods.</p>'}<details><summary>${n(rest.length)} other goods at market</summary>${table(rest)}</details>
 <h4>Buy or sell by sea</h4><p class="small">It needs a landing that works and an open way to the sea. ${w.constitution?'Ships sail from 10 March to 10 November; in winter the sea is shut.':'Ships sail from April to the end of January.'} Coins and goods leave at once, and freight comes on top.</p>${form('trade',select('commodity','What',goods.map(k=>[k,goodName(w,k)]))+select('direction','Buy or sell',[['buy','Buy for the public store'],['sell','Sell public stock']])+howMany(20),'Send the order')}
 <h4>Quarries, woods and mines</h4><p class="small">A crew needs land of the town’s, hands, tools and fuel. What it digs or cuts lies there until carts bring it in. Choose a work, then a place on the map.</p><div class="button-row">${['quarry','forester','mine','smithy'].map(k=>work(w,k)).join('')}<button class="secondary with-ico" data-overlay="resources">${ico('resources',20)}Map: resources</button></div>${crews||'<p class="empty">The town has no quarry, mine or woodcutters yet.</p>'}
 <h4>Outlying stores</h4><p class="small">A store on a road sends what it holds at the end of the month, if there are coins and carts for it. You can have it hauled sooner.</p>${waiting||'<p class="empty">Nothing waits outside the town.</p>'}
 <h4>Your family’s crops</h4>${fields.length?`<p class="small">Another crop takes 20 grain of that farm as seed and 5 coins of the family. The harvest is the family’s, not the town’s.</p>${form('crop',select('estate','Your farm',fields.map(t=>[t.estate,`${w.estates[t.estate].name} · ${cropName(db.crops[cropOf(t.estate)]).toLowerCase()}`]))+select('crop','Crop',Object.entries(db.crops).map(([id,c])=>[id,`${cropName(c)} · next harvest ${dayLabel(w,nextHarvest(w,c))}`]),other),'Plant it')}`:'<p>Your family has no farm.</p>'}<details><summary>What each household sows</summary><div class="table-scroll"><table><thead><tr><th>Household</th><th class="num">Farms</th><th class="num">Crops</th></tr></thead><tbody>${sown}</tbody></table></div></details>
 ${animalPanel(w,ownerOf)}<h4>Herds & pasture</h4>${herds}<p class="small">Healthy cattle pull the ploughs and carts. Too many animals leave a pasture bare.</p><div class="button-row">${work(w,'pasture')}</div>
 <div class="policy"><div><strong>Rest the commons</strong><p>No public hunting, so that the woods recover. Each animal hunted costs 1 timber and gives 6 meat.</p></div><label><input type="checkbox" data-policy="conserve" ${shut(w,{type:'conserve',enabled:!w.conserve})} ${w.conserve?'checked':''}> ${w.conserve?'Active':'Off'}</label></div><p><button class="text-button" data-panel="region">Neighbours & supply</button></p>`;
}
function animalPanel(w,ownerOf){
 const l=w.logistics,sum=k=>l.wildlife.reduce((a,z)=>a+z[k],0),busy=l.wildlife.filter(z=>z.cropLoss||z.herdLoss);
 const offers=l.productStores.filter(x=>inHand(x.goods).length).map(x=>`<section class="petition"><h4>${e(w.estates[x.estate].name)} · held by ${e(ownerOf(x.estate))}</h4><p>${contents(w,x.goods)}</p>${form('purchaseProduct',hidden('estate',x.estate)+select('commodity','What',inHand(x.goods).map(([k])=>[k,`${goodName(w,k)} · ${tally(l.market.prices[k],'coins')}`]))+howMany(1,150),'Buy it')}</section>`).join('');
 return `<h4>Wool and meat from private herds</h4><p class="small">It belongs to whoever owns the farm. He is paid at once, and the goods come by cart.</p>${offers||'<p class="empty">Nobody offers wool or meat yet.</p>'}<details><summary>Wildlife & habitat</summary><p class="small">Where woods are felled, game loses its cover and comes down on crops and herds. A public hunt needs the leave of an office, hands and tools.</p><p class="small">${n(l.wildlife.length)} woods hold ${n(sum('population'))} animals and have room for ${n(sum('capacity'))}; ${n(sum('hunted'))} were hunted and ${n(sum('displaced'))} driven out. They cost ${n(sum('cropLoss'))} grain and ${n(sum('herdLoss'))} head of stock.</p>${busy.length?`<div class="table-scroll"><table><thead><tr><th>Wood</th><th class="num">Animals</th><th class="num">Hunted / driven out</th><th class="num">Grain / stock lost</th></tr></thead><tbody>${busy.map(z=>`<tr><td><button data-tile="${z.tile}" class="text-button">${whereabouts(w.map,w.map.tiles[z.tile])}</button></td><td class="num">${z.population} / ${z.capacity}</td><td class="num">${n(z.hunted)} / ${n(z.displaced)}</td><td class="num">${n(z.cropLoss)} / ${n(z.herdLoss)}</td></tr>`).join('')}</tbody></table></div>`:''}</details>`;
}
export function bindLogisticsForms(issue,notify){document.addEventListener('submit',event=>{const form=event.target.closest('form[data-logistics-command]');if(!form)return;event.preventDefault();try{if(!form.reportValidity())return;Promise.resolve(issue(logisticsCommandFromFields(form.dataset.logisticsCommand,Object.fromEntries(new FormData(form))))).catch(error=>notify(error.message,true));}catch(error){notify(error.message,true);}});}
