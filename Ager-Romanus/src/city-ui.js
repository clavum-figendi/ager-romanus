import {paintRelief} from './relief-map.js';
import {townSupply} from './town-supply.js';
import {getBuildings} from './content.js';
import {SETTLEMENT_VISUALS} from './settlement-catalog.js';
import {publicStock} from './logistics.js';
import {onSale,traded} from './private-trade.js';
import {LACKS,shopAt} from './polity/shops.js';
import {hasRoadAccess,connectedRoads} from './transport-graph.js';
import {needsStreet} from './parcel-info.js';
export function constructionGroups(definitions){
 const groups=[['routes','Roads & bridges',['road','bridge']],['sea','Harbour & river',['landing','harbor','shipyard','fishery']],['water','Water',['well','cistern','baths']],['food','Food & land',['granary','market','macellum','pasture','bakery']],['industry','Industry',['quarry','mine','forester','smithy','tannery','garum','foundry','dyeworks']],['trades','Trades & crafts',['craft','warehouse','emporium','tavern']],['military','Watch & defence',['firewatch','tower','barracks','wall','armoury']],['civic','Civic works',['temple','clinic','shrine','comitium','curia','basilica','theatre','monument','necropolis']],['other','Other',[]]].map(([id,label,roles])=>({id,label,roles,items:[]}));
 // Towns & trades workshops share the producer role with mod recipes, which stay under Other.
 for(const [id,d]of Object.entries(definitions))if(d.placeable){const key=d.role==='producer'&&SETTLEMENT_VISUALS.includes(d.visual)?(['tannery','garum','armoury','foundry','dyeworks'].includes(id)?id:'craft'):d.role;(groups.find(g=>g.roles.includes(key))||groups.at(-1)).items.push(id);}
 return groups.filter(g=>g.items.length);
}
export function parcelStatus(world,id){
 const t=world.map.tiles[id],b=t?.building,d=getBuildings(world)[b?.type],l=world.logistics;
 if(!b||!d)return null;
 const status={state:b.progress<100?'Under construction':b.condition<25?'Needs repair':'Functioning',blocker:'',workers:null,stock:[],inputs:[],outputs:[],panel:'resources',road:hasRoadAccess(world.map,id)};
 if(b.progress<100){status.blocker=world.labor<12?'Available labour below one work crew.':'Construction completes as days advance.';return status;}
 if(b.condition<25){status.blocker='Condition below 25%. Check public maintenance funds.';status.panel='economy';return status;}
 if(l&&t.owner==='public'){
 const k={quarry:'stone',mine:'ore',forester:'timber'}[d.role];
 if(k){
 status.workers=l.workers[id]??8;
 const deposits=l.deposits.filter(a=>a.commodity===k&&a.remaining>0&&world.map.tiles[a.tile].owner==='public'&&(a.tile===id||k==='timber'&&Math.abs(world.map.tiles[a.tile].x-t.x)+Math.abs(world.map.tiles[a.tile].y-t.y)===1));
 status.stock=l.stores.filter(s=>s.tile===id||deposits.some(d=>d.tile===s.tile)).flatMap(s=>Object.entries(s.goods).filter(([,q])=>q>0).map(([commodity,quantity])=>({tile:s.tile,commodity,quantity})));
 status.inputs=[['Tools',world.tools],...(k==='ore'?[['Timber fuel',world.timber]]:[])];status.outputs=[[k,'Monthly extraction']];
 status.blocker=!deposits.length?'No remaining publicly owned deposit.':world.tools<1?'No tools in the public store.':world.labor<1?'No available labour.':k==='ore'&&world.timber<1?'No timber fuel in the public store.':'';
 }
 if(d.production){status.inputs=Object.entries(d.production.inputs).map(([k,q])=>[k,`${publicStock(world,k)} / ${q} needed`]);status.outputs=Object.entries(d.production.outputs);status.blocker=Object.entries(d.production.inputs).some(([k,q])=>publicStock(world,k)<q)?'A workshop is short of materials in the public store.':world.labor<d.production.labor?'Too few free hands for this workshop.':status.blocker;}
 if(d.role==='baths'){status.inputs=[['Timber fuel',`${world.timber} / 3 a month`]];if(world.timber<3)status.blocker='No timber to heat the baths.';}
 if(d.role==='tavern'){status.inputs=[['Wine',`${onSale(world,'wine')} / 2 a month`]];if(onSale(world,'wine')<2)status.blocker='No wine to serve.';}
 if(d.role==='smithy'){status.inputs=[['Ore',world.ore],['Timber',world.timber],['Iron',world.iron]];status.outputs=[['iron / tools','Monthly processing']];if(world.labor<1||world.iron<1&&(world.ore<1||world.timber<1))status.blocker='No usable input or labour for smithing.';}
 }
 const shop=world.constitution?shopAt(world,id):null;
 if(shop){
  if(d.production){status.inputs=Object.entries(d.production.inputs).map(([k,q])=>[k,`${traded(world,k)} / ${q} needed`]);status.outputs=Object.entries(d.production.outputs);}
  status.blocker=LACKS[shop.lacks]??'';
 }
 if(status.blocker)status.state='Blocked';
 return status;
}
const KIND={housing:['house','houses'],farm:['farm','farms'],market:['market','markets'],granary:['granary','granaries'],temple:['sanctuary','sanctuaries']};
const listed=words=>words.length>1?words.slice(0,-1).join(', ')+' and '+words.at(-1):words[0];
/** Streets that lead nowhere, each with what stands along it and the parcel at which it could be joined: the one cause of many small complaints. */
export function severedStreets(world,reached=connectedRoads(world.map)){
 const {width:W,height:H,tiles}=world.map,part=new Int32Array(tiles.length).fill(-1),parts=[];if(!reached.size)return parts;
 const around=id=>{const x=id%W,y=(id-x)/W,out=[];if(y>0)out.push(id-W);if(x>0)out.push(id-1);if(x<W-1)out.push(id+1);if(y<H-1)out.push(id+W);return out;};
 for(const t of tiles)if(t.road&&!reached.has(t.id)&&part[t.id]<0){const n=parts.push({gap:null,stands:[]})-1,queue=[t.id];part[t.id]=n;for(let i=0;i<queue.length;i++)for(const o of around(queue[i]))if(tiles[o].road&&part[o]<0){part[o]=n;queue.push(o);}}
 for(const t of tiles)if(t.building&&t.building.progress===100&&t.building.type!=='annex'){const near=around(t.id);if(!near.some(id=>reached.has(id))){const id=near.find(id=>part[id]>=0);if(id!==undefined)parts[part[id]].stands.push(t.id);}}
 // Spreads out from the joined streets over dry ground: the first parcel of a cut street it meets lies across the shortest gap.
 const seen=new Uint8Array(tiles.length),queue=[...reached],from=new Int32Array(tiles.length).fill(-1);for(const id of queue)seen[id]=1;
 for(let i=0;i<queue.length;i++)for(const o of around(queue[i]))if(!seen[o]&&tiles[o].terrain!=='water'){seen[o]=1;from[o]=queue[i];if(part[o]>=0){parts[part[o]].gap??=queue[i];continue;}queue.push(o);}
 return parts;
}
export function cityDiagnostics(world){
 const groups=new Map(),explained=new Set();const add=(key,label,id,overlay='resources',panel='resources')=>{if(explained.has(id)&&key!=='construction')return;if(!groups.has(key))groups.set(key,{key,label,tiles:[],overlay,panel});groups.get(key).tiles.push(id);};
 const reached=connectedRoads(world.map),isForum=t=>t.building?.type==='forum'||t.building?.role==='forum',forumCut=reached.size===0&&world.map.tiles.some(isForum);
 // What hangs on one missing piece of street is said once, and first.
 const defs=getBuildings(world);
 for(const [i,s] of severedStreets(world,reached).entries())if(s.stands.length>1){const by=Map.groupBy(s.stands,id=>defs[world.map.tiles[id].building.type]?.role??'');add('cut:'+i,'One gap in the street cuts off '+listed([...by].map(([role,ids])=>{const [one,many]=KIND[role]??['other building','other buildings'];return ids.length>1?ids.length+' '+many:role in KIND?'a '+one:'an'+one;})),s.gap??s.stands[0],'access');for(const id of s.stands)explained.add(id);}
 for(const t of world.map.tiles){if(!t.building)continue;const s=parcelStatus(world,t.id);if(s?.state==='Blocked'||s?.state==='Needs repair')add('block:'+s.blocker,s.blocker,t.id,'resources',s.panel);if(t.building.progress<100)add('construction','Works under construction',t.id,'density');if(t.owner==='public'&&!hasRoadAccess(world.map,t.id,reached)){if(forumCut){if(isForum(t))add('forum','No street touches the forum, so no work counts as joined to the town. Draw a road from the forum to the nearest street.',t.id,'access','land');}else if(needsStreet(getBuildings(world)[t.building.type]))add('access','Worksites with no street to the forum: what they cut cannot be hauled',t.id,'access','land');}}
 for(const s of world.logistics?.stores??[])if(world.map.tiles[s.tile].owner==='public'&&Object.values(s.goods).some(q=>q>0))add('stock','Materials waiting at outlying stores',s.tile,'resources');
 const supply=townSupply(world);
 if(supply?.market<100)for(const t of supply.cutHomes)add('no-market','Homes no market can supply',t.id,'resources');
 if(supply?.haul<100)for(const t of supply.cutFarms)add('no-cart','Farms without a road to the forum',t.id,'resources');
 return [...groups.values()];
}
export function minimapTile(map,x,y){return Math.min(map.height-1,Math.max(0,Math.floor(y*map.height)))*map.width+Math.min(map.width-1,Math.max(0,Math.floor(x*map.width)));}
export class CityMinimap{
 // A press goes to the parcel and selects it; dragging on carries the camera along without changing the selection.
 constructor(canvas,{getWorld,focus,pan=focus,relief=()=>null}){this.relief=relief;this.canvas=canvas;this.getWorld=getWorld;this.focus=focus;this.cursor=0;
  const at=event=>{const r=canvas.getBoundingClientRect();return minimapTile(getWorld().map,(event.clientX-r.left)/r.width,(event.clientY-r.top)/r.height);};
  canvas.addEventListener('pointerdown',event=>{if(event.button!==0)return;event.preventDefault();canvas.setPointerCapture?.(event.pointerId);this.cursor=at(event);focus(this.cursor);canvas.focus({preventScroll:true});});
  canvas.addEventListener('pointermove',event=>{if(!canvas.hasPointerCapture?.(event.pointerId))return;const tile=at(event);if(tile!==this.cursor){this.cursor=tile;pan(tile);}});canvas.addEventListener('keydown',event=>{const m=getWorld().map,steps={ArrowLeft:-1,ArrowRight:1,ArrowUp:-m.width,ArrowDown:m.width};if(event.key in steps){event.preventDefault();this.cursor=Math.max(0,Math.min(m.tiles.length-1,this.cursor+steps[event.key]));focus(this.cursor);}else if(event.key==='Enter'||event.code==='Space'){event.preventDefault();focus(this.cursor);}});}
 /** The parcels are painted when one has changed; the frame of the view and the chosen parcel are laid over that picture. */
 draw(view,selected){
  const c=this.canvas;if(!c.getClientRects().length)return;
  const ctx=c.getContext('2d'),m=this.getWorld().map,sx=c.width/m.width,sy=c.height/m.height;let key=m.width;
  for(const t of m.tiles)key=(Math.imul(key,31)+(t.road?2:t.building?1:t.terrain?.length??0)+(t.terrain?.charCodeAt(0)??0))|0;
  const heights=this.relief();
  if(this.ground?.key!==key||this.ground.width!==c.width||this.ground.height!==c.height||this.reliefGrid!==heights){
   const ground=this.ground=Object.assign(document.createElement('canvas'),{width:c.width,height:c.height,key});
   this.reliefGrid=heights;
   paintRelief(ground.getContext('2d'),m,heights);
  }
  ctx.drawImage(this.ground,0,0);
  const line=c.width/140;
  if(view){
   const w=(view.span??20)*sx,h=(view.span??20)*sy;
   ctx.save();ctx.translate(view.center.x*sx,view.center.z*sy);
   if(view.right)ctx.rotate(Math.atan2(view.right.z,view.right.x));
   ctx.strokeStyle='#251908bb';ctx.lineWidth=line*2;ctx.strokeRect(-w/2,-h/2,w,h);
   ctx.strokeStyle='#ffe5a3';ctx.lineWidth=line;ctx.strokeRect(-w/2,-h/2,w,h);
   ctx.fillStyle='#fff0bd';ctx.beginPath();
   ctx.moveTo(0,-h/2-3*line);ctx.lineTo(-2*line,-h/2);ctx.lineTo(2*line,-h/2);ctx.fill();ctx.restore();
  }
  if(selected!==null&&m.tiles[selected]){
   const t=m.tiles[selected];ctx.strokeStyle='#fff';ctx.lineWidth=line;
   ctx.strokeRect(t.x*sx-line,t.y*sy-line,sx+2*line,sy+2*line);
  }
 }
}
