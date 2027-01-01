import { defencesOf } from './fortifications.js';
import {waterNames} from './watch-waters.js';
import {noise} from './scene-model.js';
import {townWalls,townMask,wallPieces} from './town-circuit.js';
import {drawRuralBuilding} from './rural-architecture.js';
import {ruralCulture} from './hinterland-detail.js';
import {drawIllustratedTree,TREE,drawCivicSprite} from './city-sprites.js';
import {lookFor,localTrees,treeFor} from './place-look.js';
import {agePaper,mapName,compassRose,woodGlyph} from './cartography.js';
import {crews,duties,neighbours} from './quarter.js';

function halo(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,'#ffb93d00');
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function dot(c,x,y,r,fill,ink){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
 if(ink){c.strokeStyle=ink;c.lineWidth=2;c.stroke();}
}
function line(c,x,y,u,v,color,width){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}

function watchman(c,x,y,side,seed){
 c.save();c.translate(x,y);c.scale(side/62,side/62);
 const cloth=['#993f27','#e5c694','#a57344'][seed%3];
 c.fillStyle='#1b1b2490';c.beginPath();c.ellipse(3,2,7,3,0,0,7);c.fill();
 line(c,-1,-5,-3,1,'#da9a68',2);line(c,1,-5,2,0,'#e1b080',2);
 c.fillStyle=cloth;c.fillRect(-3,-13,6,9);
 line(c,2,-12,6,-9,'#dda36b',2);line(c,6,-8,8,-20,'#704226',2);
 dot(c,0,-15,3.2,'#d39b66');dot(c,-.6,-16.5,2.7,'#3f291e');
 halo(c,8,-20,19,'#ffb22ccc');dot(c,8,-20,2.8,'#ff993b');dot(c,8,-21,1.8,'#fffada');
 c.restore();
}

// Camera stays in parcel coordinates. Even the whole-sheet view selects
// actual map IDs. The close view reserves room for the eight-step patrol.
export function paintWatch(canvas,w,model,state,reach){
 const {width:W,height:H}=canvas,c=canvas.getContext('2d'),{map}=w;
 const centre=map.tiles[state.focus],culture=ruralCulture(w),look=lookFor(w.geography),extra=localTrees(w.geography);
 const side=state.wide?Math.min(W/map.width,H/map.height):W/(state.zoom?10:21);
 const x0=state.wide?(W-map.width*side)/2:W/2-(centre.x+.5)*side;
 const y0=state.wide?(H-map.height*side)/2:H/2-(centre.y+.5)*side;
 const xy=t=>[x0+(t.x+.5)*side,y0+(t.y+.5)*side];
 const tiles=map.tiles.filter(t=>{const [x,y]=xy(t);return x>=-side&&x<W+side&&y>=-side&&y<H+side;});
 const mask=townMask(map),half=side/2;
 const ink=duties[state.duty].ink;
 c.fillStyle='#101e29';c.fillRect(0,0,W,H);
 c.save();c.beginPath();c.rect(x0,y0,map.width*side,map.height*side);c.clip();
 for(const t of tiles){
  const [x,y]=xy(t),wet=t.terrain==='water',marsh=t.ground==='marsh';
  c.fillStyle=wet?'#175370':marsh?'#3a655b':mask[t.id]?'#85725b':t.terrain==='field'?'#777047':t.terrain==='hill'?'#686256':'#456057';
  c.fillRect(x-half,y-half,side+1,side+1);
  c.fillStyle='rgba(12,21,34,'+noise(t.id,4)*.16+')';c.fillRect(x-half,y-half,side,side);
  if(!state.wide){
   for(let j=0;j<14;j++){
    const u=x+(noise(t.id,j)-.5)*side,v=y+(noise(j,t.id)-.5)*side;
    if(wet)line(c,u,v,u+noise(j)*15,v-1,'#a8e8f74d',2);
    else if(marsh)line(c,u,v,u-2,v-8,'#a0b568',2);
    else{c.fillStyle='#fff5cd23';c.fillRect(u,v,2,2);}
   }
   if(t.terrain==='field')for(let j=0;j<7;j++)line(c,x-half,y-half+j*side/7,x+half,y-half+j*side/7,'#3f351c66',3);
  }
  if(state.wide){
   if(t.terrain==='forest'&&noise(t.id)>.32)woodGlyph(c,x,y,4.2,t.id);
   else if(wet)line(c,x-4,y,x+3,y-.4,'#a3ecea50',1);
   else if(t.terrain==='hill')line(c,x-3,y+3,x+2,y-2,'#edc28a70',1.5);
   else if(t.terrain==='field')line(c,x-3,y+2,x+3,y+2,'#f1cf7866',1);
  }
  if(reach.has(t.id)){c.fillStyle=ink+'4d';c.fillRect(x-half,y-half,side,side);}
 }
 for(const t of tiles){
  const [x,y]=xy(t);
  if(t.terrain==='water')for(const n of neighbours(map,t))if(n.terrain!=='water'){
   const dx=n.x-t.x,dy=n.y-t.y;
   line(c,x+(dx-dy)*half,y+(dy+dx)*half,x+(dx+dy)*half,y+(dy-dx)*half,'#9bcec9',side*.09);
  }
  if(t.terrain==='forest'&&!state.wide)drawIllustratedTree(c,{x,y:y+half},TREE[treeFor(look,noise(t.id),extra)]??TREE.pine,side*1.6);
 }
 // Paint street borders before their surfaces to keep intersections open.
 c.save();c.lineCap='round';
 for(const [color,f] of [['#463429',.52],['#bc9c72',.43],['#d5bb90',.33]]){
  c.strokeStyle=color;c.lineWidth=f*side;c.beginPath();
  for(const t of tiles)if(t.road)for(const n of neighbours(map,t))if(n.road&&n.id>t.id){
   c.moveTo(...xy(t));c.lineTo(...xy(n));
  }
  c.stroke();
 }
 c.restore();
 if(!state.wide)for(const t of tiles)if(t.road){
  const [x,y]=xy(t);
  for(let k=0;k<11;k++){
   const u=x+(noise(t.id,k)-.5)*side*.37,v=y+(noise(k,t.id)-.5)*side*.37;
   line(c,u,v,u+side*.04,v,'#77573b60',1.4);
  }
 }
 c.lineJoin='round';
 for(const {points,closed} of (defencesOf(w).visible?townWalls(map,w.geography?.placeId):[])){
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x0+x*side,y0+y*side):c.moveTo(x0+x*side,y0+y*side));
  if(closed)c.closePath();
  for(const [color,f] of [['#28242a',.23],['#bcaa88',.15],['#fbe1aa',.046]]){
   c.lineWidth=side*f;c.strokeStyle=color;c.stroke();
  }
 }
 if(!state.wide)for(const p of wallPieces(map,defencesOf(w))){
  if(p.kind==='wall')continue;
  const x=x0+p.x*side,y=y0+p.y*side;
  if(x<-side||y<-side||x>W+side||y>H+side)continue;
  c.save();c.translate(x,y);c.rotate(Math.PI/2-p.turn);c.scale(side/60,side/60);
  for(const off of p.kind==='gate'?[-17,17]:[0]){
   c.fillStyle='#453532';c.fillRect(off-10,-9,20,19);
   c.fillStyle='#c2a383';c.fillRect(off-9,-15,18,18);
   c.fillStyle='#612f22';c.fillRect(off-6,-13,12,10);
   c.fillStyle='#c36539';c.fillRect(off-5,-13,10,5);
   c.fillStyle='#ffc86b';c.fillRect(off-1,4,3,4);
  }
  c.restore();
 }
 for(const t of tiles){
  const [x,y]=xy(t),b=t.building;
  if(!b||b.type==='annex')continue;
  if(state.wide){c.fillStyle='#ffcb85';c.fillRect(x-half*.85,y-half*.85,side*.85,side*.85);continue;}
  c.save();c.translate(x,y+side*.12);c.scale(side/75,side/75);
  if(b.type==='housing'){
   const flip=noise(t.id,71)>.5?-1:1;
   c.scale(flip,1);
   c.translate((noise(t.id,72)-.5)*8,0);
   drawRuralBuilding(c,0,0,{culture,rank:Math.min(2,b.level),scale:.76+.22*noise(t.id,73)});
   if(noise(t.id,75)>.45)drawIllustratedTree(c,{x:28,y:17},TREE.cypress,43+noise(t.id,20)*22);
   if(noise(t.id,76)>.55){
    c.fillStyle='#ffcf70';c.fillRect(-6,-5,4,8);
    halo(c,-4,-1,12,'#ffc46088');
   }
  }else if(!drawCivicSprite(c,b.type,{x:0,y:0},0))drawRuralBuilding(c,0,0,{culture,rank:2,scale:.81});
  c.restore();
 }
 c.fillStyle=state.wide?'#06132b47':'#06132b50';c.fillRect(0,0,W,H);
 for(const t of tiles){
  const [x,y]=xy(t),b=t.building;
  if(!state.wide&&(b||t.road&&noise(t.id)>.66)){
   const u=x+side*(b?-.16:.25),v=y+side*.23;
   halo(c,u,v,side*.7,'#ffac3377');dot(c,u,v,2.4,'#fff2a1');
   if(t.road&&!b&&mask[t.id])watchman(c,x-side*.1,y+side*.17,side,t.id);
  }
  if(reach.has(t.id)){
   for(const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]]){
    const n=map.tiles[t.id+dy*map.width+dx];
    if(n&&n.x===t.x+dx&&reach.has(n.id))continue;
    line(c,x+(dx-dy)*half,y+(dy+dx)*half,x+(dx+dy)*half,y+(dy-dx)*half,ink,state.wide?2:3);
   }
  }
  if(model.risk.has(t.id)){
   const color=model.active.has(t.id)?'#74efc1':ink;
   dot(c,x+side*.3,y-side*.31,state.wide?4:state.zoom?11:7,color,'#281918');
  }
  if(model.fires.has(t.id)){
   halo(c,x,y,side*1.6,'#ff3100');
   for(let j=0;j<4;j++)dot(c,x,y-j*side*.17,side*(.35-j*.065),['#c43411','#ff6522','#ffb737','#ffeba6'][j]);
  }
 }
 for(const job of crews(w)){
  const [x,y]=xy(map.tiles[job.data.tile]);
  dot(c,x,y+side*.25,state.wide?9:16,'#103636','#ffe8a6');
  c.font='bold '+(state.wide?14:22)+'px Ager Serif, Palatino, Georgia';c.fillStyle='#ffe8a6';c.textAlign='center';c.fillText('✓',x,y+side*.25+(state.wide?5:7));
 }
 c.restore();agePaper(c,W,H);
 if(state.wide){
  for(const [name,x,y,angle] of waterNames(w))
   mapName(c,name,x0+x*side,y0+y*side,{size:26,color:'#dcf5ed',halo:'#112b3f',spacing:2,angle,alpha:1});
  compassRose(c,80,110,51);
  for(const edge of [x0-6,W-x0+6])line(c,edge,0,edge,H,'#c29b61',3);
 }
 const [x,y]=xy(map.tiles[state.id]),r=state.wide?16:side*.63;
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.lineWidth=8;c.strokeStyle='#171716';c.stroke();c.lineWidth=4;c.strokeStyle='#fff6d5';c.stroke();
 return ev=>{
  const box=canvas.getBoundingClientRect(),ix=Math.floor(((ev.clientX-box.left)*W/box.width-x0)/side),iy=Math.floor(((ev.clientY-box.top)*H/box.height-y0)/side);
  return ix>=0&&iy>=0&&ix<map.width&&iy<map.height?map.tiles[iy*map.width+ix]:null;
 };
}
