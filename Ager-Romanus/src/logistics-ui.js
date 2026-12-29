import {renderTrade} from './panel-engine.js';
import {escapeHTML as e,number as n,dayLabel,reportLine,whereabouts} from './view.js';
import {getBuildings,getContent} from './content.js';
import {readSociety} from './society.js';
import {regionalGraph,publicStock,commodityBalance} from './logistics.js';
import {edgeAvailable} from './transport-graph.js';
import {harvestDayOf} from './living.js';
import {askInstead,refusal,shut} from './ask-instead.js';
import {quickPurchase} from './dispatch.js';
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
/** Whose business an order is, and how he is asked; nothing where it is the player's own. */
const whose=(w,cmd)=>{const way=askInstead(w,cmd),why=way&&refusal(w,cmd);return why?`<p class="small refused">${e(why)}</p>${way}`:'';};
export function regionPanel(w){
 const s=readSociety(w,{strict:true}),db=getContent(w),g=regionalGraph(w);
 const values=[e(db.scenarios[w.options.scenario||'colony'].name),
  whose(w,{type:'diplomacy',neighbor:0,action:'gift'}),whose(w,quickPurchase(w,0,10)),w.neighbors.length];
 for(const a of w.neighbors){
  values.push(e(a.id),e(a.name));
  for(const key of ['grain','price']){
   const o=s.observations.findLast(o=>o.neighbor===a.id&&o.subject===key);
   values.push(!!o);
   if(o)values.push(e(reportLine(o)),e(o.source));
  }
  values.push(shut(w,quickPurchase(w,a.id,10)));
  for(const action of ['gift','road','aid'])values.push(shut(w,{type:'diplomacy',neighbor:a.id,action}));
 }
 const options={day:w.day,quantity:1,waterLevel:w.weather==='dry'?45:w.weather==='storm'?140:100};
 values.push(g.edges.length);
 for(const x of g.edges)values.push(x.id,x.from,x.to,e(x.type),x.days,x.cost,x.capacity,edgeAvailable(x,options));
 cargo(w,values);
 return renderTrade(values);
}
/** The next day a crop is cut: its harvest day in this solar year, or the next. */
const nextHarvest=(w,crop)=>{const d=Math.floor((w.day-1)/360)*360+harvestDayOf(w,crop);return d>w.day?d:d+360;};
function audit(w){
 const off=Object.entries(commodityBalance(w)).filter(([,v])=>v.error);
 return `<details><summary>The month’s account</summary><p>Every commodity is reconciled each month: opening stock + production + inflow − consumption − outflow = physical stock.</p>${off.length?`<div class="table-scroll"><table><thead><tr><th>Commodity</th><th class="num">Actual</th><th class="num">Expected</th></tr></thead><tbody>${off.map(([k,v])=>`<tr><td>${e(k)}</td><td class="num">${n(v.actual)}</td><td class="num">${n(v.expected)}</td></tr>`).join('')}</tbody></table></div>`:'<p>All stocks reconcile.</p>'}</details>`;
}
export function resourcePanel(w){
 const l=w.logistics,db=getContent(w),b=getBuildings(w),s=readSociety(w),player=s.actors.find(a=>a.id===s.player),owned=s.tenures.filter(t=>t.owner===player.group),sites=w.map.tiles.filter(t=>t.owner==='public'&&['quarry','mine','forester'].includes(b[t.building?.type]?.role)),buffers=l.stores.filter(s=>Object.values(s.goods).some(q=>q>0)),commodities=Object.entries(db.commodities).filter(([k])=>k!=='grain'),held=commodities.filter(([id])=>publicStock(w,id)>0),rest=commodities.filter(([id])=>publicStock(w,id)<=0),groupName=id=>s.groups.find(g=>g.id===id)?.name??id;
 const stockTable=(rows,town)=>rows.length?`<div class="table-scroll"><table><thead><tr><th>Commodity</th>${town?'<th class="num">In town</th>':''}<th class="num">Market stock</th><th class="num">Price</th></tr></thead><tbody>${rows.map(([id,c])=>`<tr><td>${e(c.name)}</td>${town?`<td class="num">${n(publicStock(w,id))}</td>`:''}<td class="num">${n(l.market.goods[id])}</td><td class="num">${l.market.prices[id]} coin${l.market.prices[id]===1?'':'s'}</td></tr>`).join('')}</tbody></table></div>`:'';
 return `<p>Extraction needs owned land, workers, tools and fuel. Materials first enter an outlying store; only a real haul brings them into town.</p><div class="button-row"><button data-tool="quarry">Commission quarry</button><button data-tool="forester">Commission woodcutters</button><button data-tool="mine">Commission mine</button><button data-tool="smithy">Commission smithy</button><button data-overlay="resources">Locate resources</button></div><h3>Public stores</h3>${stockTable(held,'In town')}${held.length?'':'<p class="empty">The public stores hold no goods.</p>'}<details><summary>Market offers for ${n(rest.length)} other goods</summary>${stockTable(rest)}</details><h3>External trade</h3><p class="small">Market offers are finite. The town needs a working landing and an open way to the sea. ${w.constitution?'Ships sail from 10 March to 10 November; in winter the sea is shut.':'Ships sail from April to the end of January.'} Stock and cash leave the seller and buyer at dispatch; freight is additional.</p>${form('trade',select('commodity','Commodity',commodities.map(([id,c])=>[id,c.name]))+select('direction','Direction',[['buy','Buy for the public store'],['sell','Sell public stock']])+quantity('quantity','Quantity',20),'Dispatch trade')}<h3>Extraction crews</h3>${sites.map(t=>`<section class="petition"><h4>${e(b[t.building.type].name)} · ${whereabouts(w.map,t)}</h4><p class="small">${t.building.progress}% complete. Local deposits: ${l.deposits.filter(d=>d.tile===t.id).map(d=>n(d.remaining)+' '+e(d.commodity)).join(', ')||'adjacent woodland, where available'}.</p>${form('extract',hidden('tile',t.id)+quantity('workers','Monthly crew',l.workers[t.id]??8,24),'Assign workers')}<button data-tile="${t.id}" class="text-button">Inspect parcel</button></section>`).join('')||'<p class="empty">No public extraction works yet. Commission a facility on a suitable public parcel.</p>'}<h3>Outlying stores</h3><p class="small">Connected stores dispatch automatically at the monthly review if treasury and capacity permit. Haul sooner after opening a road, or inspect an isolated buffer.</p>${buffers.map(s=>`<section class="petition"><h4>Parcel ${w.map.tiles[s.tile].x}, ${w.map.tiles[s.tile].y} · ${e(w.map.tiles[s.tile].owner)}</h4><p>${Object.entries(s.goods).filter(([,q])=>q>0).map(([k,q])=>n(q)+' '+e(k)).join(' · ')}</p>${w.map.tiles[s.tile].owner==='public'?form('haul',hidden('tile',s.tile)+select('commodity','Stored commodity',Object.entries(s.goods).filter(([,q])=>q>0).map(([k])=>[k,k]))+quantity('quantity','Quantity',Math.min(20,...Object.values(s.goods).filter(q=>q>0))),'Commission haul'):''}</section>`).join('')||'<p class="empty">No materials waiting at remote stores.</p>'}<h3>Family estates & crops</h3><p class="small">You may change crops only on land held by your own family. Each assignment consumes 20 of that estate’s grain as seed and transfers 5 family coins for planting services. Private harvests do not become public stock.</p>${owned.length?form('crop',select('estate','Owned estate',owned.map(t=>[t.estate,(w.estates[t.estate]?.name??'Estate '+t.estate)+' · '+db.crops[l.crops.find(c=>c.estate===t.estate).crop].name.toLowerCase()]))+select('crop','Crop',Object.entries(db.crops).map(([id,c])=>[id,c.name+' · next harvest '+dayLabel(w,nextHarvest(w,c)).split(' · ')[0]])),'Commission planting'):'<p>Your family owns no agricultural estates.</p>'}<details><summary>What each household sows</summary><div class="table-scroll"><table><thead><tr><th>Title holder</th><th class="num">Estates</th><th>Crops</th></tr></thead><tbody>${Object.entries(l.crops.reduce((m,c)=>{const o=s.tenures.find(t=>t.estate===c.estate)?.owner,r=m[o]??={};r[c.crop]=(r[c.crop]??0)+1;return m;},{})).map(([o,r])=>`<tr><td>${e(groupName(o))}</td><td class="num">${n(Object.values(r).reduce((a,b)=>a+b,0))}</td><td>${Object.entries(r).map(([k,q])=>`${e(db.crops[k].name)} ${q}`).join(' · ')}</td></tr>`).join('')}</tbody></table></div></details>${animalPanel(w,s)}<h3>Herds & grazing</h3>${l.grazing.map(g=>{const h=w.herds[g.herd];return `<p>${e(h.species[0].toUpperCase()+h.species.slice(1))} · ${n(h.count)} animals · owned by ${e(groupName(s.tenures.find(t=>t.estate===g.estate)?.owner)??h.owner)} · grazing ${g.grass}% · herd disease ${g.disease}%<br><span class="small">Pasture parcel ${w.map.tiles[g.tile].x}, ${w.map.tiles[g.tile].y}. ${h.species==='cattle'?'Healthy cattle contribute traction; overgrazing':'Overgrazing'} reduces recovery.</span></p>`;}).join('')}<div class="policy"><div><strong>Conservative land use</strong><p>Stop public hunting and allow the land to recover. Each animal hunted costs 1 timber and yields 6 meat.</p></div><label><input type="checkbox" data-policy="conserve" ${shut(w,{type:'conserve',enabled:!w.conserve})} ${w.conserve?'checked':''}> ${w.conserve?'Active':'Off'}</label></div><button data-tool="pasture" class="secondary">Improve pasture</button>${audit(w)}<button class="text-button" data-panel="region">Goods on the road and at sea ↗</button>`;
}
function animalPanel(w,s){
 const l=w.logistics,stores=l.productStores.filter(x=>x.goods.wool||x.goods.meat),sum=k=>l.wildlife.reduce((a,z)=>a+z[k],0),busy=l.wildlife.filter(z=>z.cropLoss||z.herdLoss);
 return `<h3>Private animal products</h3><p class="small">These stocks belong to each estate’s owner. Buying pays the owner and ships the goods; they reach your stores on arrival.</p>${stores.map(x=>{const owner=s.tenures.find(t=>t.estate===x.estate).owner;return `<section class="petition"><h4>${e(w.estates[x.estate]?.name??`Estate ${x.estate}`)} · held by ${e(s.groups.find(g=>g.id===owner)?.name||owner)}</h4><p>${n(x.goods.wool)} wool · ${n(x.goods.meat)} meat</p>${form('purchaseProduct',hidden('estate',x.estate)+select('commodity','Private stock',Object.entries(x.goods).filter(([,q])=>q>0).map(([k])=>[k,k+' · '+l.market.prices[k]+' coins/unit']))+quantity('quantity','Purchase quantity',1,150),'Purchase & dispatch')}</section>`;}).join('')||'<p class="empty">No private animal products are offered yet.</p>'}<details><summary>Wildlife & habitat</summary><p class="small">Felling shrinks the woods' game; game that loses its cover comes down on crops and herds. A public hunt needs your office's leave, labour, tools and supplies. Conservation suspends hunting.</p><p class="small">${n(l.wildlife.length)} woodland habitats hold ${n(sum('population'))} of ${n(sum('capacity'))} animals; ${n(sum('hunted'))} hunted, ${n(sum('displaced'))} displaced, ${n(sum('cropLoss'))} grain and ${n(sum('herdLoss'))} head of stock lost.</p>${busy.length?`<div class="table-scroll"><table><thead><tr><th>Habitat</th><th class="num">Animals</th><th class="num">Hunted / displaced</th><th class="num">Crop / herd losses</th></tr></thead><tbody>${busy.map(z=>{const t=w.map.tiles[z.tile];return `<tr><td><button data-tile="${t.id}" class="text-button">${t.x}, ${t.y}</button> · ${e(t.owner)}</td><td class="num">${z.population} / ${z.capacity}</td><td class="num">${n(z.hunted)} / ${n(z.displaced)}</td><td class="num">${n(z.cropLoss)} / ${n(z.herdLoss)}</td></tr>`;}).join('')}</tbody></table></div>`:''}</details>`;
}
export function bindLogisticsForms(issue,notify){document.addEventListener('submit',event=>{const form=event.target.closest('form[data-logistics-command]');if(!form)return;event.preventDefault();try{if(!form.reportValidity())return;Promise.resolve(issue(logisticsCommandFromFields(form.dataset.logisticsCommand,Object.fromEntries(new FormData(form))))).then(r=>{if(r?.ok)notify('Logistics instruction accepted.');}).catch(error=>notify(error.message,true));}catch(error){notify(error.message,true);}});}
