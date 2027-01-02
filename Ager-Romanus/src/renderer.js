import {squareOf} from './civic-place.js';
import { bankAt, defencesOf } from './fortifications.js';
import {localPlan} from './house-plans.js';
import {drawShore,roadFrame,countryScene,layerClasses,foodShare,canvasPick,initialCamera,zoomCamera} from './landscape-engine.js';
import {signals,network} from './signals.js';
import {paintNaturalGround} from './natural-terrain.js';
import {battleScene} from './encounter.js';
import {roadFraction} from './town-feedback.js';
import {pixelDensity} from './scene-scale.js';
import {civicFrame} from './city-framing.js';
/*
 * Ager Romanus — original procedural Canvas2D artwork, no runtime assets.
 * Geometry lives in ground coordinates; illustration primitives use pixels of
 * height. Presentation randomness is a coordinate hash, never simulation RNG.
 * Importing this module is safe in Node. Only Renderer requires a browser.
 */
import {localTrees,lookFor,DEFAULT_LOOK} from './place-look.js';
import {PALETTE,weathered} from './art-palette.js';
import {scaffoldStage,houseTradition,housingStanding,houseLevel,wearStage,sceneSignature,pavedStreets,greekTemples,snowDepth,reliefTower} from './scene-model.js';
import {TREE,loadCanvasArt,drawIllustratedTree,drawCivicSprite} from './city-sprites.js';
import {wallPieces,townMask} from './town-circuit.js';
// Weathering stage of the building being painted; walls and roofs share the 3D town's curve.
let WEAR=1;
const IDENTITY = {x:0,y:0,zoom:1};
export function project(x,y,camera=IDENTITY) {
  return {x:camera.x+(x-y)*36*camera.zoom,y:camera.y+(x+y)*18*camera.zoom};
}
export function unproject(x,y,camera=IDENTITY) {
  const a=(x-camera.x)/(36*camera.zoom),b=(y-camera.y)/(18*camera.zoom);
  return {x:(a+b)/2,y:(b-a)/2};
}
export function pickTile(sx,sy,map,camera) {
  if(!map)return null;
  const id=canvasPick(sx,sy,map,camera??IDENTITY);
  return id<0?null:map.tiles[id]?.id??null;
}
export function tileScreen(id,map,camera) {
  if(id===null||!map)return null;
  const tile=map.tiles[id];
  return tile?project(tile.x+.5,tile.y+.5,camera):null;
}

const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function noise(a,b=0,c=0) {
  let n=Math.imul((a*491+113)|0,374761393)^Math.imul((b*719+53)|0,668265263)^Math.imul(c|0,1274126177);
  n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;
}
const P=(x,y,z=0)=>({x:(x-y)*36,y:(x+y)*18-z});
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
function polygon(ctx,points,fill,stroke,width=1) {
  ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();
  if(fill){ctx.fillStyle=weathered(fill,WEAR);ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}
function line(ctx,points,color,width=1) {
  ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function ellipse(ctx,x,y,rx,ry,fill,rotation=0) {
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,rotation,0,TAU);ctx.fillStyle=fill;ctx.fill();
}
function parcel(ctx,x,y,w=1,d=1,fill,stroke,width=1,z=0) {
  polygon(ctx,[P(x,y,z),P(x+w,y,z),P(x+w,y+d,z),P(x,y+d,z)],fill,stroke,width);
}
function shadow(ctx,x,y,w=.7,d=.7,height=24) {
  const p=[P(x,y),P(x+w,y),P(x+w,y+d),P(x,y+d)];
  polygon(ctx,[p[0],p[1],{x:p[1].x+height*.55,y:p[1].y+height*.32},{x:p[2].x+height*.55,y:p[2].y+height*.32},{x:p[3].x+height*.55,y:p[3].y+height*.32},p[3]],'rgba(61,62,34,.20)');
}
const WOOD={top:'#ac885e',light:'#906c45',dark:'#644731',edge:'#bf9a71'};
const STONE={top:'#f1dfb6',light:'#dfc899',dark:'#b69f75',edge:'#f5e9ca'};
function box(ctx,x,y,w,d,h,colors=STONE,z=0) {
  const a=P(x,y,z),b=P(x+w,y,z),c=P(x+w,y+d,z),e=P(x,y+d,z);
  const A=P(x,y,z+h),B=P(x+w,y,z+h),C=P(x+w,y+d,z+h),D=P(x,y+d,z+h);
  polygon(ctx,[b,c,C,B],colors.dark);
  polygon(ctx,[e,c,C,D],colors.light);
  polygon(ctx,[A,B,C,D],colors.top);
  line(ctx,[D,C,B],colors.edge||'rgba(255,250,218,.4)',.7);
  return {a,b,c,e,A,B,C,D};
}
// Three firings of the same terracotta, from the shared palette.
const ROOFS=[[PALETTE.terracottaShade,PALETTE.terracotta,PALETTE.terracottaLight],[weathered(PALETTE.terracottaShade,2),weathered(PALETTE.terracotta,2),weathered(PALETTE.terracottaLight,2)],[weathered(PALETTE.terracottaShade,0),weathered(PALETTE.terracotta,0),weathered(PALETTE.terracottaLight,0)]];
function roof(ctx,x,y,w,d,z,h=12,variant=0) {
  const a=P(x-.045,y-.055,z),b=P(x+w+.045,y-.055,z),c=P(x+w+.045,y+d+.055,z),e=P(x-.045,y+d+.055,z);
  const r=P(x-.045,y+d/2,z+h),s=P(x+w+.045,y+d/2,z+h);
  const palette=ROOFS[variant%3];
  polygon(ctx,[a,b,s,r],palette[0]);polygon(ctx,[r,s,c,e],palette[1]);
  for(let j=1;j<5;j++) {
    const t=j/5;
    line(ctx,[mix(r,e,t),mix(s,c,t)],'rgba(116,58,35,.32)',.65);
    line(ctx,[mix(r,a,t),mix(s,b,t)],'rgba(238,169,109,.3)',.6);
  }
  const count=Math.max(5,Math.round(w*13));
  for(let i=0;i<=count;i++) {
    const t=i/count;
    line(ctx,[mix(r,s,t),mix(e,c,t)],i%3?'rgba(245,184,120,.45)':'rgba(122,57,34,.4)',.65);
    line(ctx,[mix(r,s,t),mix(a,b,t)],'rgba(236,161,99,.22)',.55);
  }
  line(ctx,[r,s],palette[2],2.2);line(ctx,[e,c],'#a85437',1.4);
  // Individually spaced ridge caps, not a flat red diamond.
  for(let i=0;i<count;i++) {const q=mix(r,s,(i+.25)/count);line(ctx,[{x:q.x-.6,y:q.y-1},{x:q.x+1.4,y:q.y+.5}],'#f2b77d',1);}
  polygon(ctx,[P(x+w,y,z),P(x+w,y+d,z),P(x+w,y+d/2,z+h-.8)],'#cfad7d');
}
function door(ctx,x,y,w=.13,h=11,face='south',color='#594b36',z=0) {
  const a=P(x,y,z),b=face==='south'?P(x+w,y,z):P(x,y+w,z);
  polygon(ctx,[a,b,{x:b.x,y:b.y-h},{x:a.x,y:a.y-h}],color);
  line(ctx,[{x:a.x-.6,y:a.y-h},{x:b.x+.7,y:b.y-h}],'#edd8ad',1.2);
}
// Painted socles seen at Pompeii and Cosa: red most often, then a darker red, yellow ochre and black.
const SOCLES=[['#a5483a','#84372c'],['#8a3f30','#6c3026'],['#c29a45','#9a7a36'],['#55504a','#3f3b37']];
// Limewash, cream, ochre and a faded rose.
const WASHES=[{top:'#efddba',light:'#ead6af',dark:'#b7a17e',edge:'#f6e7c7'},{top:'#f3ead2',light:'#f1e6cb',dark:'#bfb092',edge:'#fbf4df'},{top:'#e9cc9e',light:'#d9be8c',dark:'#a68b65',edge:'#f3d9ac'},{top:'#ecd2bd',light:'#e6c7b0',dark:'#b39682',edge:'#f5dfcf'}];
const AWNINGS=[['#b5533c','#f0e2c0'],['#5f7f8a','#f0e2c0'],['#c9a04a','#f4ead0'],['#6f8a55','#efe4c4']];
/** The socle painted along the foot of the two walls the viewer sees. */
function dado(ctx,x,y,w,d,h,k=0) {
  const z=h*.22,c=SOCLES[k%SOCLES.length];
  polygon(ctx,[P(x,y+d,0),P(x+w,y+d,0),P(x+w,y+d,z),P(x,y+d,z)],c[0]);
  polygon(ctx,[P(x+w,y,0),P(x+w,y+d,0),P(x+w,y+d,z),P(x+w,y,z)],c[1]);
  line(ctx,[P(x,y+d,z),P(x+w,y+d,z),P(x+w,y,z)],'rgba(255,244,214,.35)',.5);
}
/** A cloth awning on two poles over a shop front on the south wall. */
function awning(ctx,x,y,w,z,k=0) {
  const [a,b]=AWNINGS[k%AWNINGS.length],out=.13;
  for(let j=0;j<4;j++)polygon(ctx,[P(x+w*j/4,y,z+4),P(x+w*(j+1)/4,y,z+4),P(x+w*(j+1)/4,y+out,z),P(x+w*j/4,y+out,z)],j%2?b:a);
  for(const u of [x+.01,x+w-.01])line(ctx,[P(u,y+out,0),P(u,y+out,z)],'#7b6446',.9);
}
/** A masonry counter with a storage jar set into it, as in the food bars of Pompeii. */
function counter(ctx,x,y,w) {
  box(ctx,x,y,w,.05,4,{top:'#d9cdb0',light:'#cdbf9f',dark:'#a3957a'});
  for(const f of [.3,.7]){const q=P(x+w*f,y+.025,4);ellipse(ctx,q.x,q.y,1.3,.7,'#5a4634');}
}
/**
 * An atrium house: blank limewashed walls with a painted socle and a street door, under tile roofs that
 * slope inward to the compluvium, the opening that lit the atrium and fed its rain basin.
 * shops: tabernae open either side of the door; storey: an upper room over the street range.
 * The seed varies wash, socle, awnings, the width of the upper room, its balcony, benches, jars and painted notices.
 */
function domus(ctx,x,y,w,d,h,variant=0,{shops=false,storey=false,fine=false,seed=variant}={}) {
  const n=k=>noise(seed,k+300),wall=WASHES[Math.floor(n(0)*WASHES.length)],tiles=ROOFS[variant%3],socle=Math.floor(n(1)*(fine?4:2.6));
  shadow(ctx,x,y,w,d,h);box(ctx,x,y,w,d,h,wall);dado(ctx,x,y,w,d,h,socle);
  const rise=5,e=.035,ox=x-e,oy=y-e,ow=w+2*e,od=d+2*e,ix=x+w*.36,iy=y+d*(storey?.2:.36),iw=w*.28,id=d*(storey?.24:.28);
  const O=[P(ox,oy,h+rise),P(ox+ow,oy,h+rise),P(ox+ow,oy+od,h+rise),P(ox,oy+od,h+rise)],I=[P(ix,iy,h),P(ix+iw,iy,h),P(ix+iw,iy+id,h),P(ix,iy+id,h)];
  polygon(ctx,[O[0],O[1],I[1],I[0]],tiles[1]);polygon(ctx,[O[0],I[0],I[3],O[3]],tiles[2]);
  polygon(ctx,I,'#3b3026');if(fine)polygon(ctx,[mix(I[0],I[2],.3),mix(I[1],I[3],.3),mix(I[2],I[0],.3),mix(I[3],I[1],.3)],'#7fb1bb');
  polygon(ctx,[O[1],O[2],I[2],I[1]],tiles[0]);polygon(ctx,[O[3],O[2],I[2],I[3]],tiles[0]);
  // Pan tiles run down each slope under their cover tiles; a paler course marks the eaves.
  for(let k=0;k<4;k++)for(let j=1;j<9;j++)line(ctx,[mix(O[k],O[(k+1)%4],j/9),mix(I[k],I[(k+1)%4],j/9)],k<1?'rgba(245,184,120,.42)':'rgba(116,58,35,.3)',.55);
  for(let k=0;k<4;k++)line(ctx,[mix(O[k],I[k],.5),mix(O[(k+1)%4],I[(k+1)%4],.5)],'rgba(116,58,35,.2)',.5);
  line(ctx,[O[3],O[2],O[1]],'#a85437',1.3);line(ctx,[O[3],O[0],O[1]],tiles[2],1.6);
  for(let j=0;j<=6;j++){const q=mix(O[3],O[2],j/6);ellipse(ctx,q.x,q.y+.4,.9,.6,'#c97a52');}
  // Street front: the door in its stone frame, shops either side, slit windows high in the wall.
  const south=y+d,doorColor=['#594b36','#6e4a2a','#4f5a48','#5a4a52'][Math.floor(n(2)*4)];
  door(ctx,x+w*.43,south+.002,.15,h*.64,'south','#e2d3ac');door(ctx,x+w*.445,south+.003,.12,h*.6,'south',doorColor);
  line(ctx,[P(x+w*.505,south+.004,1),P(x+w*.505,south+.004,h*.58)],'rgba(30,24,18,.5)',.5);
  box(ctx,x+w*.41,south,.19*w+.02,.04,1.4,{top:'#d9cdb0',light:'#c9bb9b',dark:'#a3957a'});
  if(shops)for(const [f,k] of [[.07,3],[.66,4]]){
    door(ctx,x+w*f,south+.004,.24*w+.03,h*.5,'south','#3f3226');line(ctx,[P(x+w*f,south+.004,h*.5),P(x+w*f+.24*w+.03,south+.004,h*.5)],'#8a6a44',1.6);
    counter(ctx,x+w*f+.02,south+.02,.12);
    if(n(k)>.4)awning(ctx,x+w*f-.01,south+.005,.24*w+.05,h*.56,Math.floor(n(k+2)*4));
    else{const q=P(x+w*f+.05,south+.004,h*.72);ctx.fillStyle='#f4ead0';ctx.fillRect(q.x,q.y-3,9,4);ctx.fillStyle='#a5483a';ctx.fillRect(q.x+1.5,q.y-2,6,1);ctx.fillRect(q.x+1.5,q.y-.4,4,.8);}
  }
  else{for(const f of [.14,.78])door(ctx,x+w*f,south+.005,.06,3,'south','#5b5540',h*.64);
    // A masonry bench for waiting clients, and now and then an election notice painted on the wall.
    if(n(7)>.45)box(ctx,x+w*.62,south,.2,.05,2.6,{top:'#d9cdb0',light:'#cdbf9f',dark:'#a3957a'});
    if(n(8)>.6){const q=P(x+w*.16,south+.004,h*.42);for(let k=0;k<3;k++)line(ctx,[{x:q.x+k*.2,y:q.y+k*1.6},{x:q.x+7-k,y:q.y+k*1.6+.1}],'rgba(165,60,44,.75)',.7);}
    if(n(9)>.55)amphora(ctx,x+w*.3,south+.07,'#b9794f',.75);}
  for(const f of [.25,.62])door(ctx,x+w+.003,y+d*f,.06,3,'east','#5b5540',h*.64);
  if(n(10)>.7){const q=P(x+w+.004,y+d*.8,0);ctx.fillStyle='rgba(88,120,60,.75)';for(let k=0;k<7;k++)ctx.fillRect(q.x-1-noise(seed,k+40)*5,q.y-3-k*2.1,2.6,2.4);}
  if(storey){
    // The upper room (cenaculum) over the street range under its own lean-to roof: full width, or over one end,
    // sometimes with a timber balcony carried on beams over the street.
    const part=n(11)>.5?1:.58,left=n(12)>.5,sx=part===1?x:left?x:x+w*(1-part),sw=w*part,sy=y+d*.7,sd=d*.3,sh=h*.45,base=h+rise*.3;
    box(ctx,sx,sy,sw,sd,sh,wall,base);
    for(let k=0;k<(part===1?3:2);k++){const u=sx+sw*(.14+k*(part===1?.3:.44));door(ctx,u,sy+sd+.004,.07,4.4,'south','#4f4a3a',base+sh*.36);line(ctx,[P(u-.01,sy+sd+.005,base+sh*.36),P(u+.08,sy+sd+.005,base+sh*.36)],'#e8dcbc',.8);}
    if(n(13)>.55){const bz=base+sh*.12;polygon(ctx,[P(sx+.02,sy+sd,bz),P(sx+sw-.02,sy+sd,bz),P(sx+sw-.02,sy+sd+.07,bz),P(sx+.02,sy+sd+.07,bz)],'#9a7b52','#6f5638',.6);for(let k=0;k<=5;k++){const u=sx+.02+(sw-.04)*k/5;line(ctx,[P(u,sy+sd+.07,bz),P(u,sy+sd+.07,bz+4)],'#7b6142',.8);}line(ctx,[P(sx+.02,sy+sd+.07,bz+4),P(sx+sw-.02,sy+sd+.07,bz+4)],'#8f744e',1);}
    polygon(ctx,[P(sx-e,sy-e,base+sh+4),P(sx+sw+e,sy-e,base+sh+4),P(sx+sw+e,sy+sd+e,base+sh),P(sx-e,sy+sd+e,base+sh)],tiles[1],'#a85437');
    for(let k=1;k<Math.round(8*part);k++)line(ctx,[P(sx-e+(sw+2*e)*k/Math.round(8*part),sy-e,base+sh+4),P(sx-e+(sw+2*e)*k/Math.round(8*part),sy+sd+e,base+sh)],'rgba(116,58,35,.3)',.55);
  }
}
/** The peristyle of a rich house: a walled garden with a colonnade along the house side, clipped hedges, a basin and a tree. */
function peristyle(ctx,x,y,w,d,seed) {
  const wall={top:'#efddba',light:'#ead6af',dark:'#b7a17e'};
  box(ctx,x,y,w,.03,9,wall);box(ctx,x,y,.03,d,9,wall);
  parcel(ctx,x+.03,y+.03,w-.06,d-.03,'#9fb06c');
  for(const [u,v,r] of [[.2,.3,1],[.5,.22,.8],[.78,.34,1]]){const q=P(x+w*u,y+d*v);ellipse(ctx,q.x,q.y,5*r,2.2*r,'#5f8448');ellipse(ctx,q.x-1,q.y-1.2,3.6*r,1.6*r,'#7fa35a');}
  for(let k=0;k<5;k++){const q=P(x+w*(.12+k*.19),y+d*.62);ellipse(ctx,q.x,q.y-1,1,.8,FLOWERS[(seed+k)%FLOWERS.length]);}
  {const q=P(x+w*.5,y+d*.5);ellipse(ctx,q.x,q.y,7,3.2,'#d9cdb0');ellipse(ctx,q.x,q.y-.6,5.4,2.4,'#7fb1bb');line(ctx,[{x:q.x,y:q.y-.6},{x:q.x,y:q.y-5}],'#cfe6e6',.8);}
  if(seed%2)cypress(ctx,x+w*.14,y+d*.2,.5);else olive(ctx,x+w*.84,y+d*.2,.5,seed);
  box(ctx,x+w-.03,y,.03,d,9,wall);
  for(let k=0;k<6;k++)column(ctx,x+.06+(w-.12)*k/5,y+d-.04,10);
  line(ctx,[P(x+.03,y+d-.04,10.5),P(x+w-.03,y+d-.04,10.5)],'#efe3c4',2);
}
function house(ctx,x,y,w=.68,d=.65,h=21,variant=0,workshop=false) {
  const wall=workshop?[STONE,WASHES[0],WASHES[2]][variant%3]:WASHES[variant%WASHES.length];
  shadow(ctx,x,y,w,d,h);box(ctx,x,y,w,d,h,wall);
  // Limewashed walls, low stone plinth and a shaded recessed entrance.
  line(ctx,[P(x,y+d,3),P(x+w,y+d,3)],'#c4a77a',2);
  door(ctx,x+w*.43,y+d+.003,.15,12);
  for(const f of [.14,.76])door(ctx,x+w*f,y+d+.005,.08,4,'south','#777451',h*.56);
  door(ctx,x+w+.003,y+d*.35,.10,5,'east','#746d4b',h*.46);
  // Low-pitched tile roofs and a painted socle; Roman houses had no chimneys.
  dado(ctx,x,y,w,d,h,variant%2);
  roof(ctx,x,y,w,d,h,6+variant%2,variant);
  if(workshop) {
    const p=P(x+w*.3,y+d+.15,9);
    polygon(ctx,[P(x+.02,y+d+.01,14),P(x+w*.8,y+d+.01,14),P(x+w*.8,y+d+.24,9),P(x+.02,y+d+.24,9)],'#b88250');
    line(ctx,[{x:p.x-6,y:p.y},{x:p.x-6,y:p.y+9}],'#7f6946',1.3);
    dolium(ctx,x+w*.88,y+d+.10,3.1);
  }
}
/**
 * A country hut (casa): wattle and daub under thatch, a fenced kitchen plot, a woodpile and hens. The poor of town and
 * country lived in such huts long after the rich built in stone; Rome kept one on the Palatine as Romulus' own.
 */
/** Stains an ore leaves on the rock that holds it: iron rust, copper green, the yellow of sulphur, the grey of lead. */
const ORES=Object.freeze([['#8a4a2c','rgba(138,74,44,.55)'],['#4f8a78','rgba(79,138,120,.5)'],['#c9a93a','rgba(201,169,58,.5)'],['#6f7480','rgba(90,96,110,.5)']]);
/** A natural outcrop on a hill tile in one of five habits, with an ore's stain when the hill holds one. */
function outcrop(ctx,q,s,habit,ore,id){
  const shade='rgba(70,64,44,.22)',rock=['#c9c0a2','#b7ad92','#d6ceb4','#bdb6a0'][id%4],dark='#8f876c';
  ellipse(ctx,q.x+2,q.y+3.5,10*s,2.6*s,shade);
  if(habit===0){ // bedded crag: a tilted face of building stone, its strata showing
    polygon(ctx,[{x:q.x-9*s,y:q.y+2},{x:q.x-6*s,y:q.y-5*s},{x:q.x-1*s,y:q.y-8*s},{x:q.x+6*s,y:q.y-6*s},{x:q.x+10*s,y:q.y+1},{x:q.x+2*s,y:q.y+4}],rock,dark,.7);
    polygon(ctx,[{x:q.x-1*s,y:q.y-8*s},{x:q.x+6*s,y:q.y-6*s},{x:q.x+10*s,y:q.y+1},{x:q.x+2*s,y:q.y-1*s}],'#a9a085');
    for(let k=0;k<3;k++)line(ctx,[{x:q.x-7*s,y:q.y-1-k*2.2*s},{x:q.x+1*s,y:q.y-2.4*s-k*2.2*s}],'rgba(110,102,80,.55)',.6);
  }else if(habit===1){ // tor: rounded boulders heaped on one another, lichen on the weather side
    for(const [dx,dy,r] of [[-5,1,4.2],[3,2,4.8],[-1,-3.5,4],[7,-1,2.6],[-8,3,2.2]]){ellipse(ctx,q.x+dx*s,q.y+dy*s,r*s,r*.72*s,rock);ellipse(ctx,q.x+dx*s+r*.3*s,q.y+dy*s+r*.25*s,r*.62*s,r*.4*s,'rgba(120,112,88,.5)');ellipse(ctx,q.x+dx*s-r*.3*s,q.y+dy*s-r*.3*s,r*.3*s,r*.18*s,'rgba(196,202,150,.75)');}
  }else if(habit===2){ // a slab above its own scree
    polygon(ctx,[{x:q.x-7*s,y:q.y-3*s},{x:q.x-2*s,y:q.y-8*s},{x:q.x+7*s,y:q.y-7*s},{x:q.x+9*s,y:q.y-2*s},{x:q.x-3*s,y:q.y-1*s}],rock,dark,.7);
    line(ctx,[{x:q.x-2*s,y:q.y-8*s},{x:q.x+1*s,y:q.y-2*s}],'rgba(110,102,80,.6)',.6);
    for(let k=0;k<11;k++){const u=noise(id,k+300),v=noise(id,k+320);ellipse(ctx,q.x+(u-.5)*16*s*(.4+v),q.y+v*6*s,(.7+u)*s,(.4+u*.5)*s,k%3?'#cfc6a8':'#b3aa8e');}
  }else if(habit===3){ // a scar of pale marl, gullied by the rains
    polygon(ctx,[{x:q.x-10*s,y:q.y+1},{x:q.x-6*s,y:q.y-6*s},{x:q.x+2*s,y:q.y-7*s},{x:q.x+9*s,y:q.y-3*s},{x:q.x+8*s,y:q.y+3},{x:q.x-4*s,y:q.y+4}],'#e2d7b8','#b9a983',.6);
    for(let k=0;k<4;k++)line(ctx,[{x:q.x-5*s+k*3.6*s,y:q.y-5.5*s},{x:q.x-6*s+k*3.8*s,y:q.y-1*s},{x:q.x-5.4*s+k*3.6*s,y:q.y+2.5}],'rgba(150,132,96,.6)',.7);
  }else{ // stepped ledges, each with its line of thyme and broom
    for(let k=0;k<3;k++){const y=q.y+2-k*3.4*s,wd=(10-k*2.4)*s;polygon(ctx,[{x:q.x-wd,y},{x:q.x-wd+1.5*s,y:y-3*s},{x:q.x+wd-1*s,y:y-3.2*s},{x:q.x+wd,y:y-.4}],k%2?'#beb59a':rock,dark,.5);ellipse(ctx,q.x-wd*.4,y-3.3*s,1.8*s,.8*s,'#7d8a54');ellipse(ctx,q.x+wd*.5,y-3.4*s,1.3*s,.7*s,k?'#98a468':'#c9b54a');}
  }
  if(ore<0)return;
  // A vein across the face, the stain it weeps, and the dark mouth of an old trial pit.
  const [vein,stain]=ORES[ore];line(ctx,[{x:q.x-5*s,y:q.y-3*s},{x:q.x-1*s,y:q.y+.5},{x:q.x+3*s,y:q.y-2*s},{x:q.x+6*s,y:q.y-.5*s}],vein,1.4);
  ellipse(ctx,q.x+4*s,q.y+3,2.6*s,1.1,stain);ellipse(ctx,q.x-2*s,q.y+2.6,3*s,.9,stain);ellipse(ctx,q.x-3*s,q.y+1.2,1.7*s,1.1*s,'rgba(40,34,28,.75)');
}
/** What a shore or river bank offers on an open tile beside water, in one of four kinds. */
function shore(ctx,q,s,habit,id){
  if(habit===0){ // a slumped bank of clay: ochre above, blue-grey and wet below
    polygon(ctx,[{x:q.x-9*s,y:q.y-1},{x:q.x-4*s,y:q.y-4*s},{x:q.x+5*s,y:q.y-3.4*s},{x:q.x+9*s,y:q.y+.5},{x:q.x+3*s,y:q.y+3},{x:q.x-6*s,y:q.y+2.4}],'#c8a26a','#9a7a4c',.6);
    polygon(ctx,[{x:q.x-6*s,y:q.y+.6},{x:q.x+6*s,y:q.y+.2},{x:q.x+3*s,y:q.y+3},{x:q.x-6*s,y:q.y+2.4}],'#8f9a98');ellipse(ctx,q.x,q.y+1.6,3.4*s,.7,'rgba(230,240,240,.55)');
  }else if(habit===1){ // reeds for thatch and baskets, a few in flower
    for(let k=0;k<12;k++){const x=q.x+(noise(id,k+360)-.5)*16*s,y=q.y+(noise(id,k+380)-.5)*5*s,h=(6+noise(id,k+400)*5)*s;line(ctx,[{x,y},{x:x+(k%2?1.2:-.8),y:y-h}],k%3?'#7d8f4c':'#96a25e',.9);if(k%4===0)ellipse(ctx,x+(k%2?1.2:-.8),y-h-1.2,.8,1.8,'#7a5a36');}
  }else if(habit===2){ // a bar of shingle and driftwood
    ellipse(ctx,q.x,q.y,10*s,3*s,'rgba(214,204,176,.75)');for(let k=0;k<14;k++)ellipse(ctx,q.x+(noise(id,k+420)-.5)*17*s,q.y+(noise(id,k+440)-.5)*4.4*s,(.6+noise(id,k+460))*s,(.4+noise(id,k+460)*.5)*s,['#e6dfc6','#b8b09a','#cdbf9c','#9c958a'][k%4]);
    line(ctx,[{x:q.x-6*s,y:q.y-1},{x:q.x+2*s,y:q.y-2.2*s},{x:q.x+4*s,y:q.y-3.4*s}],'#8d7a62',1.1);
  }else{ // a salt flat: white crust in cracked plates, red glasswort at its edge
    ellipse(ctx,q.x,q.y,10*s,3.4*s,'rgba(236,236,226,.8)');for(let k=0;k<5;k++)line(ctx,[{x:q.x-8*s+k*4*s,y:q.y-2*s},{x:q.x-7*s+k*4*s,y:q.y+.3},{x:q.x-8.4*s+k*4*s,y:q.y+2.4*s}],'rgba(170,170,160,.6)',.5);
    for(let k=0;k<6;k++)ellipse(ctx,q.x+(noise(id,k+480)-.5)*20*s,q.y+(k%2?3:-3)*s,1.4*s,.7*s,k%2?'#a8544a':'#7f8f5a');
  }
}
/** A detail of managed woodland on a forest tile, in one of four kinds. */
function woodland(ctx,q,s,habit,id){
  if(habit===0){ // a windfall trunk, bark peeling, bracket fungus along it
    ellipse(ctx,q.x+1,q.y+2,9*s,1.8*s,'rgba(40,50,30,.3)');polygon(ctx,[{x:q.x-9*s,y:q.y-.5},{x:q.x+8*s,y:q.y-3.2*s},{x:q.x+8.6*s,y:q.y-1.2*s},{x:q.x-8.4*s,y:q.y+1.8}],'#6d5740','#4b3a2a',.6);
    ellipse(ctx,q.x-9*s,q.y+.6,1.2*s,1.4*s,'#b89a6a');for(let k=0;k<3;k++)ellipse(ctx,q.x-4*s+k*4*s,q.y-1.2*s-k*.7*s,1.3*s,.6*s,'#e3d2a8');
  }else if(habit===1){ // coppice: stools cut over, each with its sheaf of young poles
    for(const [dx,dy] of [[-5,1],[2,-2],[7,2]]){const x=q.x+dx*s,y=q.y+dy*s;ellipse(ctx,x,y,2.6*s,1.3*s,'#7a6248');ellipse(ctx,x,y-.4,1.7*s,.8*s,'#c8ab78');for(let k=0;k<5;k++)line(ctx,[{x:x+(k-2)*.7*s,y:y-.5},{x:x+(k-2)*1.9*s,y:y-(7+noise(id,k+dx+340)*4)*s}],k%2?'#6f8a4c':'#587a40',.8);}
  }else if(habit===2){ // a mossed boulder with ferns at its foot
    ellipse(ctx,q.x+1.5,q.y+2.5,7*s,2*s,'rgba(40,50,30,.3)');ellipse(ctx,q.x,q.y-1,6*s,4*s,'#9a977f');ellipse(ctx,q.x-1.2*s,q.y-2.4*s,4.4*s,2.2*s,'#6f8a4a');ellipse(ctx,q.x+1.5*s,q.y-3*s,2*s,1*s,'#8fa860');
    for(let k=0;k<4;k++)line(ctx,[{x:q.x-6*s+k*4*s,y:q.y+2.5},{x:q.x-7.5*s+k*4.4*s,y:q.y-1.5*s}],'#4f7a3c',.9);
  }else{ // a charcoal-burner's hearth: a ring of black earth, a stack of cordwood beside it
    ellipse(ctx,q.x,q.y,7.5*s,3.2*s,'rgba(38,34,30,.7)');ellipse(ctx,q.x,q.y-.3,4.6*s,1.8*s,'rgba(70,62,54,.8)');ellipse(ctx,q.x-1*s,q.y-.6,1.6*s,.6*s,'rgba(160,150,138,.6)');
    for(let k=0;k<4;k++)polygon(ctx,[{x:q.x+8*s,y:q.y-k*1.5*s},{x:q.x+14*s,y:q.y-1*s-k*1.5*s},{x:q.x+14*s,y:q.y+.3*s-k*1.5*s},{x:q.x+8*s,y:q.y+1.3*s-k*1.5*s}],k%2?'#8a6f4c':'#7a6040','#4b3a2a',.4);
  }
}

function hut(ctx,x,y,seed) {
  const n=k=>noise(seed,k+500),w=.44+n(0)*.08,d=.36,h=11,hx=x+.14+n(1)*.1,hy=y+.44,daub={top:'#cdb98f',light:'#c9b489',dark:'#9c8862'};
  parcel(ctx,x+.1,y+.1,.8,.3,'#9aa565');
  for(let k=0;k<5;k++){const q=P(x+.16+k*.15,y+.2+n(k+2)*.1);ellipse(ctx,q.x,q.y-1,2.4,1.5,k%2?'#6f8f4a':'#86a257');}
  fence(ctx,x+.08,y+.08,.84,.34);
  shadow(ctx,hx,hy,w,d,h);box(ctx,hx,hy,w,d,h,daub);
  for(let k=1;k<5;k++)line(ctx,[P(hx+w*k/5,hy+d+.002,1),P(hx+w*k/5,hy+d+.002,h)],'rgba(110,90,58,.35)',.6);
  door(ctx,hx+w*.4,hy+d+.003,.11,8,'south','#4a3b28');
  // Thatch: a steep hipped roof of reed with a darker ridge and combed strokes down the slopes.
  const e=.05,r=11,O=[P(hx-e,hy-e,h),P(hx+w+e,hy-e,h),P(hx+w+e,hy+d+e,h),P(hx-e,hy+d+e,h)],A=P(hx+w*.28,hy+d/2,h+r),B=P(hx+w*.72,hy+d/2,h+r);
  polygon(ctx,[O[0],O[1],B,A],'#b79b58');polygon(ctx,[O[0],A,O[3]],'#a38a4c');
  polygon(ctx,[O[1],O[2],B],'#d2b873');polygon(ctx,[O[3],O[2],B,A],'#c9ad66');
  for(let k=1;k<8;k++)line(ctx,[mix(O[3],O[2],k/8),mix(A,B,k/8)],'rgba(120,96,44,.45)',.6);
  line(ctx,[A,B],'#8a7340',1.8);
  dolium(ctx,hx+w+.1,hy+d*.7,2.2);
  for(let k=0;k<3;k++){const q=P(x+.68+k*.06,y+.86);line(ctx,[q,{x:q.x+7,y:q.y+3.5}],'#8a6c42',2.2);}
  for(let k=0;k<2;k++){const q=P(x+.2+n(k+8)*.5,y+.9-k*.07);ellipse(ctx,q.x,q.y-1.5,1.7,1.2,k?'#e9dfc7':'#a0643a');ellipse(ctx,q.x+1.5,q.y-2.6,.8,.7,'#b5483a');}
}
/**
 * A figure about fifteen pixels tall: sandalled legs in step, a belted tunic shaded down one side, arms that swing,
 * head and hair, sometimes a straw hat. `long` is a stola to the ankle; `stoop` (0–1) bends the back to the ground;
 * `carry` puts a hoe, sickle, basket, jar or pole in hand.
 */
function person(ctx,p,{tunic='#eee2b9',step=0,stoop=0,carry=null,hat=false,long=false,s=1.5}={}) {
  const sw=Math.sin(step)*1.3*s,lean=stoop*3.2*s,top=p.y-(7.4-stoop*2)*s,hem=p.y-(long?1.2:3)*s,cx=p.x+lean*.4,tx=p.x+lean;
  ellipse(ctx,p.x+1.8*s,p.y+.8*s,3*s,1.1*s,'rgba(50,56,36,.22)');
  for(const k of [-1,1]){line(ctx,[{x:p.x+k*.8*s,y:p.y-3.4*s},{x:p.x+k*(.8*s+sw*.5),y:p.y-.3*s}],'#a8845c',1.1*s);line(ctx,[{x:p.x+k*(.8*s+sw*.5)-.3*s,y:p.y},{x:p.x+k*(.8*s+sw*.5)+1*s,y:p.y}],'#5d4630',.8*s);}
  polygon(ctx,[{x:cx-2.1*s,y:hem},{x:cx+2.1*s,y:hem},{x:tx+1.7*s,y:top},{x:tx-1.7*s,y:top}],tunic);
  polygon(ctx,[{x:cx+.6*s,y:hem},{x:cx+2.1*s,y:hem},{x:tx+1.7*s,y:top},{x:tx+.5*s,y:top}],'rgba(60,40,20,.2)');
  line(ctx,[{x:(cx+tx)/2-1.9*s,y:(hem+top)/2+.6*s},{x:(cx+tx)/2+1.9*s,y:(hem+top)/2+.6*s}],'#6f5236',.7*s);
  const hand={x:tx+2.3*s-sw*.4+lean*.7,y:top+(4+stoop*2.4)*s};
  line(ctx,[{x:tx-1.7*s,y:top+.8*s},{x:tx-2.3*s+sw*.4+lean*.5,y:top+(4+stoop*2)*s}],'#b28e65',.95*s);line(ctx,[{x:tx+1.7*s,y:top+.8*s},hand],'#b28e65',.95*s);
  const hx=tx+lean*.3,hy=top-1.7*s+stoop*.7*s;
  ellipse(ctx,hx,hy,1.55*s,1.75*s,'#b9946b');ellipse(ctx,hx-.25*s,hy-.75*s,1.6*s,1.05*s,long?'#3f2f22':'#4a3a2a');
  if(long)ellipse(ctx,hx-1.3*s,hy+.2*s,.8*s,.9*s,'#3f2f22');
  if(hat)ellipse(ctx,hx,hy-1.25*s,2.7*s,.8*s,'#d9c07e');
  if(carry==='hoe'){line(ctx,[{x:hand.x-1.5*s,y:hand.y-5*s},{x:hand.x+2.4*s,y:hand.y+2.6*s}],'#7b6142',.8*s);line(ctx,[{x:hand.x+2.4*s,y:hand.y+2.6*s},{x:hand.x+.6*s,y:hand.y+3.2*s}],'#5c6266',1.2*s);}
  else if(carry==='sickle'){ctx.beginPath();ctx.arc(hand.x+1.2*s,hand.y,1.7*s,-1.2,1.9);ctx.strokeStyle='#5c6266';ctx.lineWidth=.8*s;ctx.stroke();ellipse(ctx,tx-2.6*s,top+3.4*s,1.3*s,2.2*s,'#d9b862');}
  else if(carry==='basket'){ellipse(ctx,hand.x-.3*s,hand.y+.4*s,2*s,1.3*s,'#a98250');ellipse(ctx,hand.x-.3*s,hand.y-.1*s,1.6*s,.8*s,'#d9c898');}
  else if(carry==='jar'){ellipse(ctx,hx+2.4*s,hy+1*s,1.5*s,2*s,'#b9794f');}
  else if(carry==='pole'){line(ctx,[{x:tx-5*s,y:top+.2*s},{x:tx+6*s,y:top-.6*s}],'#8a6c42',1.3*s);}
}
/** An ox, mule or ass at work: barrel, neck and head, four legs in step; `pack` loads it, a rider sits it. */
function beast(ctx,p,{hide='#b08d5f',step=0,pack=false,s=1.4,ox=false}={}) {
  const sw=Math.sin(step)*1.1*s;
  ellipse(ctx,p.x+2*s,p.y+.9*s,6*s,1.5*s,'rgba(50,56,36,.22)');
  for(const [u,k] of [[-3.2,1],[-2.2,-1],[2.4,-1],[3.3,1]])line(ctx,[{x:p.x+u*s,y:p.y-3*s},{x:p.x+u*s+k*sw*.5,y:p.y}],ox?'#7d6444':'#6a543a',1*s);
  ellipse(ctx,p.x,p.y-4.2*s,4.6*s,2.3*s,hide);ellipse(ctx,p.x+.6*s,p.y-4.8*s,3.4*s,1.4*s,'rgba(255,240,210,.18)');
  ellipse(ctx,p.x+5*s,p.y-(ox?4.4:6)*s,1.9*s,1.5*s,hide,ox?0:-.5);
  if(ox){line(ctx,[{x:p.x+5.6*s,y:p.y-5.6*s},{x:p.x+7*s,y:p.y-6.6*s}],'#efe6cf',.7*s);}else{line(ctx,[{x:p.x+4.6*s,y:p.y-7.2*s},{x:p.x+4.4*s,y:p.y-8.8*s}],hide,.8*s);line(ctx,[{x:p.x+5.4*s,y:p.y-7.2*s},{x:p.x+5.6*s,y:p.y-8.8*s}],hide,.8*s);}
  line(ctx,[{x:p.x-4.4*s,y:p.y-4.6*s},{x:p.x-5.4*s,y:p.y-2.4*s}],'#4a3a2a',.6*s);
  if(pack){ellipse(ctx,p.x-.4*s,p.y-6.4*s,2.6*s,1.5*s,'#c9b98a');line(ctx,[{x:p.x-.4*s,y:p.y-6.4*s},{x:p.x-.4*s,y:p.y-2.6*s}],'#6f5236',.6*s);}
}
/** A clay jar as wide as a man can reach, for oil, wine or water. Wooden casks belong to Gaul and the Alps (Strabo 5.1.8). */
function dolium(ctx,x,y,r=3.2) {
  const p=P(x,y);ellipse(ctx,p.x,p.y,r*1.15,r*.5,'rgba(66,50,29,.18)');
  ellipse(ctx,p.x,p.y-3,r,3.6,'#b9744c');ellipse(ctx,p.x-r*.32,p.y-3.6,r*.42,2.1,'#cf9166');
  ellipse(ctx,p.x,p.y-6.2,r*.62,r*.3,'#8a5233');ellipse(ctx,p.x,p.y-6.2,r*.42,r*.18,'#3a2418');
}
function amphora(ctx,x,y,color='#ba7950',size=1) {
  const p=P(x,y);ellipse(ctx,p.x+1,p.y+.5,3*size,1.2*size,'rgba(66,50,29,.16)');
  ellipse(ctx,p.x,p.y-3*size,2.2*size,3.5*size,color);
  ellipse(ctx,p.x,p.y-6*size,1.2*size,.7*size,'#765536');
  line(ctx,[{x:p.x-1.7*size,y:p.y-5*size},{x:p.x-3*size,y:p.y-5*size},{x:p.x-2.4*size,y:p.y-2*size}],color,.9*size);
}
function column(ctx,x,y,height=23,z=0) {
  const p=P(x,y,z);
  ellipse(ctx,p.x,p.y,3.7,1.8,'#b8a37d');
  ctx.fillStyle='#f3e6c6';ctx.fillRect(p.x-2.4,p.y-height,4.8,height);
  ctx.fillStyle='#c4b28b';ctx.fillRect(p.x+.8,p.y-height,1.6,height);
  line(ctx,[{x:p.x-.8,y:p.y-2},{x:p.x-.8,y:p.y-height+2}],'#ffefce',.7);
  ellipse(ctx,p.x,p.y-height,3.9,1.7,'#f6e9c9');
  ctx.fillStyle='#e1cda4';ctx.fillRect(p.x-4,p.y-height-1,8,2);
}
function cypress(ctx,x,y,size=1) {
  const p=P(x,y),h=43*size;
  if(drawIllustratedTree(ctx,p,TREE.cypress,h))return;
  ellipse(ctx,p.x+8*size,p.y+4*size,13*size,4*size,'rgba(48,66,40,.18)',.22);
  line(ctx,[p,{x:p.x,y:p.y-h*.67}],'#776a43',2*size);
  ctx.beginPath();ctx.moveTo(p.x,p.y-h);
  ctx.bezierCurveTo(p.x+3*size,p.y-h*.83,p.x+10*size,p.y-h*.22,p.x+2*size,p.y-6*size);
  ctx.bezierCurveTo(p.x-9*size,p.y-7*size,p.x-7*size,p.y-h*.56,p.x,p.y-h);
  ctx.fillStyle='#365b46';ctx.fill();
  ctx.beginPath();ctx.moveTo(p.x,p.y-h+3*size);ctx.quadraticCurveTo(p.x-5*size,p.y-h*.44,p.x-2*size,p.y-9*size);
  ctx.strokeStyle='#5f7c4e';ctx.lineWidth=3*size;ctx.stroke();
  for(let j=0;j<6;j++)line(ctx,[{x:p.x-2*size,y:p.y-h*.25-j*4*size},{x:p.x+2*size,y:p.y-h*.22-j*4*size}],'rgba(167,177,104,.25)',size);
}
function olive(ctx,x,y,size=1,seed=1) {
  const p=P(x,y),h=22*size;
  if(drawIllustratedTree(ctx,p,seed%5===0?TREE.pine:seed%3===0?TREE.oak:TREE.olive,43*size))return;
  ellipse(ctx,p.x+8*size,p.y+4*size,15*size,6*size,'rgba(49,65,38,.17)',.2);
  line(ctx,[p,{x:p.x-2*size,y:p.y-h*.55},{x:p.x+3*size,y:p.y-h*.83}],'#827452',3*size);
  line(ctx,[{x:p.x-1*size,y:p.y-h*.43},{x:p.x-7*size,y:p.y-h*.72}],'#998462',2*size);
  const colors=['#5c754a','#758852','#8d9c67','#a2ac75','#b4b787'];
  for(let i=0;i<13;i++) {
    const a=i*2.4,r=(i%4)*2.8*size;
    ellipse(ctx,p.x+Math.cos(a)*r,p.y-h+Math.sin(a)*r*.55+(i%3)*1.2*size,(5+noise(seed,i)*3)*size,(4+noise(seed,i+31)*2)*size,colors[(i+Math.floor(seed))%colors.length]);
  }
  for(let i=0;i<13;i++) {
    const a=noise(seed,i+91)*TAU,r=noise(seed,i+44)*10*size;
    line(ctx,[{x:p.x+Math.cos(a)*r,y:p.y-h+Math.sin(a)*r*.5},{x:p.x+Math.cos(a)*r+2*size,y:p.y-h+Math.sin(a)*r*.5-size}],'rgba(219,217,157,.5)',.8*size);
  }
}
function shrub(ctx,x,y,s=1) {
  const p=P(x,y);ellipse(ctx,p.x+2,p.y+1,5*s,1.7*s,'rgba(74,77,40,.12)');
  ellipse(ctx,p.x,p.y-2*s,4*s,3*s,'#7b8952');ellipse(ctx,p.x-1.2*s,p.y-3*s,2.5*s,2*s,'#a5ab70');
}
function rock(ctx,x,y,size=1) {
  const p=P(x,y);polygon(ctx,[{x:p.x-5*size,y:p.y},{x:p.x-3*size,y:p.y-5*size},{x:p.x+1*size,y:p.y-7*size},{x:p.x+5*size,y:p.y-2*size},{x:p.x+3*size,y:p.y+1*size}],'#9f9a80');
  polygon(ctx,[{x:p.x-3*size,y:p.y-5*size},{x:p.x+1*size,y:p.y-7*size},{x:p.x+2*size,y:p.y-3*size},{x:p.x-5*size,y:p.y}],'#c6bea1');
}
function fence(ctx,x,y,w,d) {
  const points=[[x,y+d],[x+w,y+d],[x+w,y]];
  for(let e=0;e<2;e++) {
    const a=points[e],b=points[e+1];
    for(const z of [3,7])line(ctx,[P(...a,z),P(...b,z)],'#a28a54',1.3);
    for(let j=0;j<=4;j++){const t=j/4,xx=a[0]+(b[0]-a[0])*t,yy=a[1]+(b[1]-a[1])*t;line(ctx,[P(xx,yy),P(xx,yy,9)],'#867245',1.8);}
  }
}
function sheep(ctx,x,y,phase=0,size=1) {
  const p=P(x,y),s=size;
  ellipse(ctx,p.x+2,p.y+1,4*s,1.5*s,'rgba(72,75,46,.17)');
  for(const dx of [-2,2])line(ctx,[{x:p.x+dx*s,y:p.y-2*s},{x:p.x+dx*s+Math.sin(phase+dx)*.7,y:p.y+1*s}],'#80745b',.9*s);
  ellipse(ctx,p.x,p.y-3.5*s,4.5*s,2.7*s,'#f6edce');ellipse(ctx,p.x+4*s,p.y-4*s,1.7*s,2*s,'#b8ac89');
  ellipse(ctx,p.x-1*s,p.y-5*s,3*s,1.2*s,'#fff5d8');
}
function well(ctx,x,y) {
  const p=P(x+.5,y+.52);shadow(ctx,x+.25,y+.3,.5,.4,20);
  ellipse(ctx,p.x,p.y,10,5.5,'#b59f78');
  ctx.fillStyle='#c8b286';ctx.fillRect(p.x-10,p.y-5,20,5);
  ellipse(ctx,p.x,p.y-5,10,5.5,'#eee0b6');ellipse(ctx,p.x,p.y-5,6.5,3.3,'#476b64');
  for(const dx of [-10,10])line(ctx,[{x:p.x+dx,y:p.y-4},{x:p.x+dx,y:p.y-25}],'#8a734a',2);
  line(ctx,[{x:p.x-12,y:p.y-23},{x:p.x+12,y:p.y-23}],'#a28a59',2.8);
  line(ctx,[{x:p.x,y:p.y-22},{x:p.x,y:p.y-5}],'#c4ae75',.8);
  roof(ctx,x+.19,y+.23,.63,.5,24,6,1);
  amphora(ctx,x+.72,y+.75,'#c48d5c',.9);
}
function temple(ctx,x,y) {
  shadow(ctx,x+.04,y+.1,.92,.85,43);
  box(ctx,x+.04,y+.1,.92,.85,3);
  box(ctx,x+.09,y+.16,.82,.72,3,STONE,3);
  box(ctx,x+.16,y+.2,.68,.55,4,STONE,6);
  // Deep cella behind a colonnaded portico, elevated marble stylobate.
  box(ctx,x+.28,y+.23,.48,.33,22,{top:'#eee1bc',light:'#e8d8b3',dark:'#bca780',edge:'#fff1cd'},10);
  for(const u of [.20,.42,.64,.84])column(ctx,x+u,y+.79,23,10);
  for(const v of [.31,.53])column(ctx,x+.84,y+v,23,10);
  box(ctx,x+.12,y+.16,.78,.68,3,{top:'#e5cfa3',light:'#f4e2b8',dark:'#c3ac82',edge:'#fff2d0'},33);
  roof(ctx,x+.10,y+.14,.82,.72,36,12,0);
  const a=P(x+.94,y+.15,36),b=P(x+.94,y+.86,36),c=P(x+.94,y+.50,47);
  polygon(ctx,[a,b,c],'#efdcb1','#c2a37c',.7);
  const med=P(x+.944,y+.50,39);ellipse(ctx,med.x,med.y,2.6,3,'#ba9a65');
}
/** A Doric peripteral temple of the Greek city: a stepped base, columns on every side, a low gable. */
function greekTemple(ctx,x,y) {
  shadow(ctx,x+.02,y+.04,.96,.92,40);
  for(let i=0;i<3;i++)box(ctx,x+.02+i*.03,y+.04+i*.03,.96-i*.06,.92-i*.06,2.5,STONE,i*2.5);
  box(ctx,x+.26,y+.24,.48,.44,20,{top:'#eee1bc',light:'#e3d2aa',dark:'#b9a37b',edge:'#fff1cd'},7.5);
  for(let i=0;i<6;i++)column(ctx,x+.14+i*.144,y+.82,22,7.5);
  for(let j=1;j<5;j++)column(ctx,x+.86,y+.14+j*.17,22,7.5);
  box(ctx,x+.1,y+.1,.8,.76,4,{top:'#e9d6aa',light:'#f3e3bb',dark:'#c4ad83',edge:'#fff2d0'},29.5);
  roof(ctx,x+.08,y+.08,.84,.8,33.5,8,1);
  const a=P(x+.92,y+.09,33.5),b=P(x+.92,y+.88,33.5),c=P(x+.92,y+.485,41);polygon(ctx,[a,b,c],'#efdcb1','#c2a37c',.7);
}
// At icon scale a civic silhouette and the place to gather must remain
// distinct, even when WebGL is unavailable. North points to map -y.
function localSquare(ctx,x,y,plan) {
  if (!plan || plan==='shops') return false;
  const timber={top:'#c89a67',light:'#9a6943',dark:'#63452e'};
  const pole=(u,v,h=20)=>line(ctx,[P(x+u,y+v),P(x+u,y+v,h)],'#795032',1.75);
  parcel(ctx,x+.035,y+.035,.93,.93,'#d1b88f');
  if(plan==='comitium') {
    house(ctx,x+.23,y+.07,.53,.3,22,1);
    const c=P(x+.5,y+.68);
    for (let i=0;i<3;i++)ellipse(ctx,c.x,c.y,16-i*3,8-i*1.5,i===2?'#bd9a69':i?'#dbc39d':'#f2deb9','#b89b72');
  } else if(plan==='tribunal'||plan==='benches') {
    box(ctx,x+.18,y+.14,.66,.33,7,timber);
    for(const d of [.14,.62]) for(let j=0;j<3;j++) box(ctx,x+d,y+.54+j*.13,.25,.06,4,timber);
  } else if(plan==='pegs'||plan==='survey'||plan==='camp') {
    for(const u of [.16,.84])for(const v of [.11,.54])pole(u,v);
    for(let i=0;i<6;i++) {
      const u=x+.11+i*.13;
      polygon(ctx,[P(u,y+.07,21),P(u+.133,y+.07,21),P(u+.133,y+.59,17),P(u,y+.59,17)],i%3?'#f1dbac':'#aa553b');
    }
    box(ctx,x+.34,y+.42,.31,.13,8,timber);
    pole(.75,.8,17);
    line(ctx,[P(x+.62,y+.8,16),P(x+.88,y+.8,16)],'#916733',1.25);
    if(plan==='camp')polygon(ctx,[P(x+.65,y+.8,15),P(x+.85,y+.8,15),P(x+.85,y+.8,7),P(x+.65,y+.8,7)],'#ac472f');
  } else if(plan==='landing') {
    for(const u of [.09,.68]) {
      for(const v of [.15,.51,.82])pole(u,v,14);
      roof(ctx,x+u-.04,y+.08,.26,.82,14,5,1);
      amphora(ctx,x+u+.12,y+.84);
    }
  } else if(plan==='port') {
    box(ctx,x+.05,y+.1,.9,.34,22,WASHES[1]);
    for(const d of [.16,.42,.68])door(ctx,x+d,y+.45,.14,14);
    for(const d of [.2,.36,.52])amphora(ctx,x+d,y+.76);
  } else {
    const greek=plan==='agora'||plan==='stoa', stops=greek?6:3;
    box(ctx,x+.07,y+.08,.86,.13,19,WASHES[2]);
    for(let i=0;i<stops;i++) {
      const d=.12+i*.76/(stops-1);
      if(greek)column(ctx,x+d,y+.39,19);else pole(d,.39,20);
    }
    box(ctx,x+.065,y+.365,.88,.05,2,greek?STONE:timber,19);
    roof(ctx,x+.03,y+.05,.94,.41,21,greek?5:8,greek?0:2);
    box(ctx,x+.28,y+.64,.44,.12,6,greek?STONE:timber);
    amphora(ctx,x+.77,y+.68);
  }
  return true;
}

function forum(ctx,x,y) {
  parcel(ctx,x+.02,y+.04,.96,.93,'#d8c69b');
  for(let i=1;i<6;i++) {
    line(ctx,[P(x+i*.16,y+.05),P(x+i*.16,y+.96)],'rgba(165,146,106,.42)',.65);
    line(ctx,[P(x+.04,y+i*.16),P(x+.96,y+i*.16)],'rgba(165,146,106,.42)',.65);
  }
  // Rear civic arcade and a small statue on its plinth.
  box(ctx,x+.06,y+.07,.88,.15,5);
  for(const u of [.13,.36,.60,.84])column(ctx,x+u,y+.15,22,5);
  box(ctx,x+.05,y+.03,.9,.25,3,STONE,27);
  roof(ctx,x+.02,y+.01,.96,.29,30,5,0);
  box(ctx,x+.47,y+.54,.16,.16,5);
  const p=P(x+.55,y+.62,5);
  line(ctx,[{x:p.x,y:p.y},{x:p.x-1,y:p.y-11},{x:p.x+1,y:p.y-16}],'#7b8a70',3);
  ellipse(ctx,p.x+1,p.y-19,2.5,2.6,'#8f9c7e');
  line(ctx,[{x:p.x,y:p.y-11},{x:p.x+6,y:p.y-15}],'#8c9979',2);
  for(const u of [.16,.80])amphora(ctx,x+u,y+.8,'#b9784d',1);
}
function market(ctx,x,y) {
  parcel(ctx,x+.05,y+.05,.9,.9,'#c8b989');
  for(let i=0;i<3;i++) {
    const xx=x+.08+i*.29,yy=y+.13+(i%2)*.28;
    box(ctx,xx,yy+.13,.24,.3,6,{top:'#c8a56b',light:'#b48a56',dark:'#8f724b'});
    const colors=i===1?['#779182','#eadfba']:['#ad6047','#f2dfb3'];
    for(let j=0;j<6;j++)polygon(ctx,[P(xx+j*.04,yy,19),P(xx+(j+1)*.04,yy,19),P(xx+(j+1)*.04,yy+.44,14),P(xx+j*.04,yy+.44,14)],colors[j%2]);
    for(const u of [0,.24])line(ctx,[P(xx+u,yy+.43),P(xx+u,yy+.43,15)],'#8b7049',1.2);
    for(let j=0;j<5;j++){const p=P(xx+.035+j*.042,yy+.29,7);ellipse(ctx,p.x,p.y,1.5,1.1,['#d9af52','#8b9b55','#d38a52'][i]);}
  }
  amphora(ctx,x+.6,y+.85);dolium(ctx,x+.15,y+.79);
}
function granary(ctx,x,y) {
  for(const u of [.19,.76])for(const v of [.2,.73])box(ctx,x+u,y+v,.11,.11,6,{top:'#a89a77',light:'#b1a07c',dark:'#8d8367'});
  shadow(ctx,x+.12,y+.12,.8,.74,29);
  box(ctx,x+.12,y+.12,.8,.74,22,STONE,6);
  for(const u of [.23,.43,.63,.83]) {
    box(ctx,x+u-.026,y+.86,.052,.065,21,{top:'#d8c49b',light:'#d5bd8e',dark:'#9e8c66'},6);
    door(ctx,x+u-.03,y+.863,.055,3,'south','#6f6a4a',20);
  }
  door(ctx,x+.92,y+.39,.16,15,'east','#79603f',6);
  roof(ctx,x+.1,y+.1,.84,.78,28,12,2);
  dolium(ctx,x+.28,y+.94);dolium(ctx,x+.43,y+.94,2.8);
}
function tower(ctx,x,y,watch=false) {
  const base=watch?30:33;
  shadow(ctx,x+.27,y+.25,.48,.47,base+5);
  if(watch){
    box(ctx,x+.27,y+.25,.48,.47,4,STONE);
    for(const u of [.3,.68])for(const v of [.28,.65])box(ctx,x+u,y+v,.045,.045,base-4,WOOD,4);
    for(let i=0;i<10;i++)line(ctx,[P(x+.45,y+.71,3+i*2.7),P(x+.55,y+.71,3+i*2.7)],'#614d36',1.6);
    for(const u of [.45,.55])line(ctx,[P(x+u,y+.71,0),P(x+u,y+.71,base)],'#876345',1.6);
  }else{
    box(ctx,x+.27,y+.25,.48,.47,base,STONE);
    door(ctx,x+.42,y+.72,.14,13);door(ctx,x+.75,y+.42,.08,6,'east','#746449',22);
  }
  const material=watch?WOOD:STONE;
  box(ctx,x+.26,y+.24,.5,.49,1,material,base);
  for(const u of [.26,.71])box(ctx,x+u,y+.24,.05,.49,4,material,base+1);
  for(const v of [.24,.68])box(ctx,x+.31,y+v,.4,.05,4,material,base+1);
}
function quarry(ctx,x,y,mine=false) {
  parcel(ctx,x+.04,y+.04,.92,.92,mine?'#a09a7d':'#c6bd9c');
  for(let i=0;i<4;i++) {
    const v=.12+i*.16;
    box(ctx,x+.08,y+v,.75-i*.09,.16,6+i*2,{top:mine?'#9a9680':'#e0d5b1',light:mine?'#898675':'#c8bd99',dark:mine?'#777565':'#aaa589',edge:mine?'#b1aa8b':'#eadfc1'});
  }
  if(mine) {
    const a=P(x+.50,y+.69);polygon(ctx,[{x:a.x-8,y:a.y},{x:a.x-7,y:a.y-14},{x:a.x+3,y:a.y-16},{x:a.x+9,y:a.y-10},{x:a.x+8,y:a.y+2}],'#454e44');
    line(ctx,[{x:a.x-9,y:a.y},{x:a.x-8,y:a.y-16},{x:a.x+9,y:a.y-13},{x:a.x+10,y:a.y+2}],'#93784c',3);
    dolium(ctx,x+.74,y+.89);
  } else {
    for(let i=0;i<4;i++)box(ctx,x+.12+i*.14,y+.85,.10,.08,4);
    const q=P(x+.78,y+.3);line(ctx,[q,{x:q.x,y:q.y-25},{x:q.x+14,y:q.y-17}],'#9a7d51',2.5);
    line(ctx,[{x:q.x+13,y:q.y-17},{x:q.x+13,y:q.y-4}],'#b29c6f',.8);
  }
  for(let i=0;i<6;i++)rock(ctx,x+.12+noise(i,4)*.74,y+.63+noise(i,9)*.3,.45+noise(i,10)*.4);
}
function landing(ctx,x,y) {
  for(let i=0;i<9;i++)parcel(ctx,x+.08+i*.095,y+.04,.085,.88,i%2?'#b19664':'#c2a775');
  for(const u of [.13,.85])for(const v of [.12,.87]) {
    const p=P(x+u,y+v);line(ctx,[p,{x:p.x,y:p.y-9}],'#806e4c',2.3);ellipse(ctx,p.x,p.y-9,2.2,1.2,'#ddc291');
  }
  // A narrow river barge with curved bow, oar and furled linen sail.
  const p=P(x+.8,y+.53);ctx.save();ctx.translate(p.x+10,p.y+7);ctx.rotate(.45);
  ctx.beginPath();ctx.moveTo(-17,0);ctx.quadraticCurveTo(0,-11,19,0);ctx.quadraticCurveTo(2,10,-17,0);ctx.fillStyle='#866c49';ctx.fill();
  ctx.beginPath();ctx.moveTo(-13,0);ctx.quadraticCurveTo(0,-6,14,0);ctx.quadraticCurveTo(0,5,-13,0);ctx.fillStyle='#c9ae76';ctx.fill();
  line(ctx,[{x:0,y:1},{x:0,y:-24}],'#886e44',1.4);polygon(ctx,[{x:0,y:-23},{x:12,y:-10},{x:1,y:-8}],'#eadbb3');
  line(ctx,[{x:-3,y:0},{x:-12,y:12}],'#ad8d58',1.3);ctx.restore();
  amphora(ctx,x+.3,y+.27);dolium(ctx,x+.4,y+.4);
}
function scaffolding(ctx,tile) {
  const {x,y}=tile,p=scaffoldStage(tile.building.progress)/100;
  parcel(ctx,x+.08,y+.08,.84,.84,'#bfae83');
  shadow(ctx,x+.16,y+.16,.67,.67,32);
  box(ctx,x+.15,y+.15,.7,.7,Math.max(2,p*25));
  if(p>.65)roof(ctx,x+.15,y+.15,.7,.7,p*25,9,1);
  for(const u of [.1,.88])for(const v of [.1,.88])line(ctx,[P(x+u,y+v),P(x+u,y+v,39)],'#9b8050',1.7);
  for(const h of [12,25,36]) {
    line(ctx,[P(x+.1,y+.88,h),P(x+.88,y+.88,h),P(x+.88,y+.1,h)],'#b19a67',1.5);
    line(ctx,[P(x+.1,y+.88,h-10),P(x+.88,y+.88,h)],'#a48a58',1);
  }
  parcel(ctx,x+.05,y+.84,.9,.14,'#c8ac75',null,1,25);
  for(let i=0;i<3;i++)box(ctx,x+.1+i*.14,y+.99,.12,.045,2,{top:'#d3b47b',light:'#a88c57',dark:'#a08756'});
  const q=P(x+.17,y+.13,40);line(ctx,[q,{x:q.x,y:q.y-11}],'#96764c',1);polygon(ctx,[{x:q.x,y:q.y-11},{x:q.x+13,y:q.y-9},{x:q.x+11,y:q.y-3},{x:q.x,y:q.y-4}],'#e3b65c');
}
// Keep the principal lines of local houses at the scale of a painted parcel.
// The drawing shares the selection seed with dwelling(), without loading 3D.
function localHouse(ctx,tile,level,r) {
  const {x,y,geography,startYearBCE,standing,id}=tile;
  const place=geography?.placeId??geography?.like;
  const form=localPlan(place,startYearBCE,id,level,standing);
  if(!form)return false;
  const wash=WASHES[r%WASHES.length],clay=ROOFS[r%ROOFS.length];
  const p=(u,v,h)=>P(x+u,y+v,h);
  const slope=(a,b,c,d,fill)=>{
    polygon(ctx,[a,b,c,d],fill);
    for(let i=1;i<8;i++)line(ctx,[mix(a,b,i/8),mix(d,c,i/8)],'rgba(255,215,172,.42)',.64);
  };
  if(form==='strip'){
    const h=16+r%3;
    shadow(ctx,x+.11,y+.1,.75,.64,h);
    box(ctx,x+.11,y+.1,.5,.64,h,wash);
    dado(ctx,x+.11,y+.1,.5,.64,h,r);
    door(ctx,x+.19,y+.74,.13,11);door(ctx,x+.46,y+.74,.05,3,'south','#524638',8);
    for(const a of [.14,.42,.71])line(ctx,[p(.87,a),p(.87,a,11)],'#65452e',1.3);
    slope(p(.61,.1,14),p(.61,.74,14),p(.91,.74,11),p(.91,.1,11),clay[0]);
    const a=p(.36,.066,h+6),b=p(.36,.78,h+6);
    polygon(ctx,[p(.11,.74,h),p(.61,.74,h),p(.36,.74,h+6)],wash.light);
    slope(a,b,p(.074,.78,h),p(.074,.066,h),clay[1]);
    slope(a,b,p(.646,.78,h),p(.646,.066,h),clay[0]);
    line(ctx,[a,b],clay[2],1.7);
    amphora(ctx,x+.67,y+.85,'#ae6846',.81);
  }else if(form==='posthouse'){
    hut(ctx,x,y,id);
    const timber={top:'#d3af73',light:'#b4935d',dark:'#7a573a'};
    for(const u of [.69,.88])for(const v of [.16,.32])line(ctx,[p(u,v),p(u,v,7)],'#705235',1);
    box(ctx,x+.67,y+.13,.23,.22,5,timber,5);
    polygon(ctx,[p(.63,.1,10),p(.94,.1,10),p(.94,.23,14),p(.63,.23,14)],'#93754d');
    slope(p(.63,.23,14),p(.94,.23,14),p(.94,.38,10),p(.63,.38,10),'#b79059');
  }else if(form==='prostas'){
    parcel(ctx,x+.07,y+.07,.86,.86,'#cfb993');
    house(ctx,x+.1,y+.095,.8,.34,18,r);
    box(ctx,x+.11,y+.43,.04,.38,8,wash);
    for (const u of [.24,.46])column(ctx,x+u,y+.61,12);
    slope(p(.1,.4,16),p(.61,.4,16),p(.61,.64,12),p(.1,.64,12),clay[1]);
    house(ctx,x+.61,y+.445,.29,.35,13,r+1);
    const rim=p(.42,.754,2);ellipse(ctx,rim.x,rim.y,2.8,1.45,'#ebd8af');
    ellipse(ctx,rim.x,rim.y,1.85,.85,'#725435');
    box(ctx,x+.085,y+.85,.83,.045,9,wash);door(ctx,x+.27,y+.9,.12,8);
    line(ctx,[p(.08,.88,9),p(.92,.88,9)],clay[0],1);
  }else if(form==='piercourt'||form==='adobeCourt'||form==='terraced'||form==='cottage'&&place==='carthage'){
    const white=form==='adobeCourt'?WASHES[2]:WASHES[1];
    const flat=(u,v,w,d,h)=>{
      box(ctx,x+u,y+v,w,d,h,white);
      parcel(ctx,x+u+.023,y+v+.023,w-.046,d-.046,'#d2b382',null,0,h);
      for(const q of [0,d-.025])box(ctx,x+u,y+v+q,w,.025,1.65,white,h);
      for(const q of [0,w-.025])box(ctx,x+u+q,y+v,.025,d,1.65,white,h);
    };
    if(form==='cottage'){flat(.12,.12,.76,.52,14);door(ctx,x+.32,y+.64,.12,10);amphora(ctx,x+.74,y+.79);return true;}
    const h=form==='adobeCourt'?16:r%2?25:19;
    flat(.08,.09,.83,.28,h);door(ctx,x+.27,y+.37,.1,9);
    if(h>20)for(const u of [.32,.68])door(ctx,x+u,y+.37,.05,3,'south','#735238',14);
    flat(.08,.37,.28,.26,12);
    if(form==='piercourt')for(const v of [.39,.58])line(ctx,[p(.36,v),p(.36,v,12)],'#b2906f',1.8);
    flat(.08,.63,.83,.29,12);
    door(ctx,x+.61,y+.92,.11,9);
    line(ctx,[p(.47,.92,12),p(.47,.98,12)],'#bb724b',1.45);
    if(form==='adobeCourt'){
      for(const u of [.15,.38])for(const v of [.69,.85])line(ctx,[p(u,v,12),p(u,v,21)],'#775634',1);
      slope(p(.12,.65,21),p(.43,.65,21),p(.43,.89,21),p(.12,.89,21),'#ae824e');
    }
  }else if(form==='tetrastyle'||form==='atrium'){
    domus(ctx,x+.08,y+.08,.84,.84,19,r,{shops:!!tile.shopfront,fine:true,seed:id});
  }else if(form==='cottage'||form==='hipped'||form==='angled'){
    house(ctx,x+.12,y+.09,.76,.5,16,r);
    if(form==='angled')house(ctx,x+.12,y+.55,.32,.34,11,r+1);
    amphora(ctx,x+.74,y+.79);
  }else return false;
  return true;
}

// Keep the small shrine and open beach in the painted view too. The plots
// on the founding survey at Tarracina face south, down to the Tyrrhenian.
function foundingWorks(ctx,tile,type){
  const {x,y}=tile, place=tile.geography?.placeId;
  const at=(u,v,h=0)=>P(x+u,y+v,h);
  if(type==='temple'&&(place==='tarracina'||place==='fregellae'&&tile.startYearBCE===328)){
    shadow(ctx,x+.2,y+.12,.6,.7,21);
    box(ctx,x+.21,y+.12,.58,.64,4);
    box(ctx,x+.31,y+.76,.38,.08,2);
    box(ctx,x+.34,y+.84,.32,.08,1);
    box(ctx,x+.25,y+.13,.5,.4,17,WASHES[0],4);
    door(ctx,x+.41,y+.53,.18,13,'south','#694b33',4);
    for(const u of [.34,.61])box(ctx,x+u,y+.66,.05,.05,17,WOOD,4);
    box(ctx,x+.2,y+.1,.6,.66,2,WOOD,21);
    roof(ctx,x+.2,y+.1,.6,.66,23,8,1);
    amphora(ctx,x+.76,y+.85,'#ac6245',.6);
    return true;
  }
  if(place!=='tarracina')return false;
  if(type==='landing'){
    for(const v of [.3,.55,.8,.91])line(ctx,[at(.11,v),at(.6,v)],'#896740',1.75);
    const rim=[at(.36,.12,7),at(.49,.37,5),at(.49,.6,5),at(.36,.8,8),at(.22,.6,5),at(.22,.37,5)];
    polygon(ctx,rim.map(p=>({...p,y:p.y+3})),'#6a4632');
    polygon(ctx,rim,'#b5946c','#673c29',1.1);
    for(const v of [.36,.46,.59])line(ctx,[at(.24,v,4),at(.48,v,4)],'#e4c384',1.2);
    line(ctx,[at(.36,.79,8),at(.74,.83,4)],'#e3ce99',.8);
    box(ctx,x+.73,y+.81,.038,.04,5,WOOD);
    for(const u of [.71,.84])amphora(ctx,x+u,y+.31,'#b86649',.74);
    return true;
  }
  if(type==='fishery'){
    for(const u of [.13,.87])line(ctx,[at(u,.31),at(u,.31,15)],'#694f38',2);
    const knot=(i,j)=>at(.13+i*.074,.31+j*.016,14-2.54*j-2*Math.sin(i*Math.PI/10));
    for(let i=0;i<10;i++){
      for(const j of [0,4])line(ctx,[knot(i,j),knot(i+1,j)],'#82562c',1);
      for(let j=0;j<4;j++){
        const d=(i+j)%2;
        line(ctx,[knot(i,j+d),knot(i+1,j+1-d)],'#8c6b41',.67);
      }
    }
    line(ctx,[at(.56,.72),at(.56,.72,10),at(.93,.72,10),at(.93,.72)],'#735338',1.5);
    for(let i=0;i<5;i++){const p=at(.6+i*.071,.72,7);ellipse(ctx,p.x,p.y,1,3,i%2?'#e1e2d4':'#8a9796');}
    dolium(ctx,x+.23,y+.67);
    return true;
  }
  return false;
}

function drawBuilding(ctx,tile) {
  const {x,y}=tile,b=tile.building,type=b.type,r=Math.floor(noise(x,y)*9);
  if(b.progress!==undefined&&b.progress<100){scaffolding(ctx,tile);return;}
  if(tile.greek&&b.progress===100){greekTemple(ctx,x,y);return;}
  if(b.condition!==0&&foundingWorks(ctx,tile,type))return;
  if(type==='forum'&&b.condition!==0&&localSquare(ctx,x,y,tile.plan))return;
  if(b.condition!==0&&drawCivicSprite(ctx,type,P(x+.5,y+.5),WEAR))return;
  if(type==='farm')return; // Crops are illustrated in the terrain pass, even on grass parcels.
  if(type==='road')return;
  if(type==='pasture') {
    parcel(ctx,x+.03,y+.03,.94,.94,'rgba(163,171,103,.4)');
    house(ctx,x+.07,y+.06,.39,.32,12,1);fence(ctx,x+.03,y+.03,.94,.94);
    for(let i=0;i<4;i++)sheep(ctx,x+.19+noise(i,x)*.61,y+.47+noise(i,y)*.39,0,.82);
    return;
  }
  if(type==='quarry'||type==='mine'){quarry(ctx,x,y,type==='mine');return;}
  if(type==='landing'){landing(ctx,x,y);return;}
  parcel(ctx,x+.04,y+.04,.92,.92,'rgba(216,196,148,.60)');
  switch(type) {
    case 'temple':temple(ctx,x,y);break;
    case 'forum':forum(ctx,x,y);break;
    case 'well':well(ctx,x,y);break;
    case 'market':market(ctx,x,y);break;
    case 'granary':granary(ctx,x,y);break;
    case 'tower':tower(ctx,x,y);break;
    case 'firewatch':case 'watch':case 'watchtower':tower(ctx,x,y,true);break;
    case 'clinic':
      house(ctx,x+.09,y+.09,.78,.56,20,2);parcel(ctx,x+.16,y+.70,.6,.18,'#a6ad72');
      for(let i=0;i<5;i++)shrub(ctx,x+.21+i*.11,y+.8,.7);
      // Linen treatment canopy; no anachronistic red-cross symbol.
      polygon(ctx,[P(x+.1,y+.6,14),P(x+.86,y+.6,14),P(x+.86,y+.83,10),P(x+.1,y+.83,10)],'#f3e7c5');
      for(const u of [.1,.86])line(ctx,[P(x+u,y+.83),P(x+u,y+.83,11)],'#9b8555',1.2);break;
    case 'forester':
      house(ctx,x+.1,y+.15,.5,.45,16,1,true);olive(ctx,x+.83,y+.3,.72,tile.id);cypress(ctx,x+.20,y+.86,.65);
      for(let i=0;i<3;i++){const p=P(x+.63+i*.08,y+.78);line(ctx,[p,{x:p.x+10,y:p.y+5}],'#927749',3);ellipse(ctx,p.x+10,p.y+5,1.5,1.2,'#d9b878');}break;
    case 'smithy':
      house(ctx,x+.08,y+.08,.68,.63,20,0,true);
      box(ctx,x+.65,y+.18,.17,.18,40,{top:'#99866a',light:'#aa9371',dark:'#807259',edge:'#c0a785'});
      const p=P(x+.79,y+.78);polygon(ctx,[{x:p.x-4,y:p.y},{x:p.x+4,y:p.y+2},{x:p.x+5,y:p.y-4},{x:p.x+11,y:p.y-5},{x:p.x-6,y:p.y-8}],'#56615a');
      ellipse(ctx,p.x-5,p.y-5,2,1,'#dba45b');break;
    case 'workshop':house(ctx,x+.1,y+.12,.74,.65,21,r,true);amphora(ctx,x+.88,y+.90);break;
    // Towns & trades works.
    case 'cistern':box(ctx,x+.18,y+.18,.64,.64,7);parcel(ctx,x+.26,y+.26,.48,.48,'#6f97a3','#4f7480',1,7);for(const u of [.24,.76])column(ctx,x+u,y+.22,14,7);amphora(ctx,x+.86,y+.88);break;
    case 'bakery':house(ctx,x+.08,y+.1,.56,.62,20,r,true);for(const v of [.32,.68]){const p=P(x+.8,y+v,6);polygon(ctx,[{x:p.x-6,y:p.y+6},{x:p.x+6,y:p.y+6},{x:p.x+3,y:p.y-4},{x:p.x+6,y:p.y-14},{x:p.x-6,y:p.y-14},{x:p.x-3,y:p.y-4}],'#a39478','#7f725a');}ellipse(ctx,P(x+.3,y+.86).x,P(x+.3,y+.86).y-4,8,5,'#b0805a');break;
    case 'tavern':house(ctx,x+.1,y+.1,.7,.52,20,r);polygon(ctx,[P(x+.1,y+.66,14),P(x+.8,y+.66,14),P(x+.8,y+.86,8),P(x+.1,y+.86,8)],'#c7553e');box(ctx,x+.2,y+.7,.46,.1,7,{top:'#e8d6ae',light:'#cdb487',dark:'#a99069'});for(let i=0;i<3;i++)amphora(ctx,x+.25+i*.16,y+.76,'#b06a43',.7);break;
    case 'baths':
      for(const [u,d,h] of [[.08,.74,13],[.54,.4,10]]){box(ctx,x+u,y+.08,.39,d,h);roof(ctx,x+u-.015,y+.06,.42,d+.04,h,6,0);}
      box(ctx,x+.55,y+.55,.37,.31,3,STONE);parcel(ctx,x+.59,y+.59,.29,.23,'#7aa4ad',null,1,3);break;
    case 'theatre':
      for(let k=0;k<7;k++){
        const rad=.47-k*.044,z=(7-k)*1.9,pts=[];
        for(let i=0;i<=24;i++){const a=Math.PI*i/24;pts.push(P(x+.5+Math.cos(a)*rad,y+.54-Math.sin(a)*rad,z));}
        for(let i=24;i>=0;i--){const a=Math.PI*i/24;pts.push(P(x+.5+Math.cos(a)*(rad-.044),y+.54-Math.sin(a)*(rad-.044),z));}
        polygon(ctx,pts,k%2?'#d8c69c':'#e6d5ad','#b49d72',.6);
      }
      box(ctx,x+.16,y+.78,.68,.15,8,WASHES[2]);roof(ctx,x+.14,y+.76,.72,.19,8,3,1);break;
    case 'warehouse':box(ctx,x+.06,y+.14,.88,.66,20,{top:'#d9c49a',light:'#c5a97c',dark:'#a68b61'});roof(ctx,x+.06,y+.14,.88,.66,20,12,r);for(let i=0;i<4;i++)door(ctx,x+.14+i*.2,y+.8,.1,9);break;
    case 'bridge':{
      // Stone piers and a plank deck from bank to bank.
      for(const u of [.22,.72])box(ctx,x+u,y+.4,.1,.2,9,{top:'#d9cdb0',light:'#cdbf9f',dark:'#a3957a'});
      box(ctx,x-.02,y+.36,1.04,.28,2.5,{top:'#b99b6c',light:'#9a7b52',dark:'#7b6142'},9);
      for(let k=1;k<10;k++)line(ctx,[P(x-.02+k*.104,y+.36,11.5),P(x-.02+k*.104,y+.64,11.5)],'rgba(90,70,44,.4)',.6);
      for(const v of [.36,.64]){for(let k=0;k<=5;k++)line(ctx,[P(x+k*.2,y+v,11.5),P(x+k*.2,y+v,16)],'#7b6142',.9);line(ctx,[P(x-.02,y+v,16),P(x+1.02,y+v,16)],'#8f744e',1.1);}
      break;}
    case 'aqueduct':{
      // Arches carry the channel across the lot to a distribution tower with a spout and basin.
      const piers=[.08,.36,.64],pier={top:'#d9cdb0',light:'#cdbf9f',dark:'#a3957a'};
      for(const u of piers)box(ctx,x+u,y+.42,.1,.16,26,pier);
      box(ctx,x+.04,y+.42,.72,.16,5,{top:'#e2d6b9',light:'#d4c6a4',dark:'#a99b7e'},26);
      for(const u of [.18,.46]){const q=P(x+u+.09,y+.58,20);ctx.beginPath();ctx.ellipse(q.x,q.y,7,5,0,Math.PI,0);ctx.fillStyle='#8f8369';ctx.fill();}
      line(ctx,[P(x+.04,y+.5,31.5),P(x+.76,y+.5,31.5)],'#7fb1bb',1.6);
      box(ctx,x+.72,y+.34,.22,.3,34,{top:'#e6dbc0',light:'#d9cba9',dark:'#ad9f82'});polygon(ctx,[P(x+.7,y+.32,34),P(x+.96,y+.32,34),P(x+.96,y+.66,34),P(x+.7,y+.66,34)],ROOFS[1][1],'#a85437');
      box(ctx,x+.74,y+.72,.18,.14,4,STONE);{const q=P(x+.83,y+.79,4);ellipse(ctx,q.x,q.y,6,3,'#7fb1bb');line(ctx,[P(x+.83,y+.64,14),q],'#9fd0d8',1.2);}
      break;}
    case 'porticus':{
      // A roofed colonnade open to the street, shops in its back wall.
      box(ctx,x+.06,y+.14,.88,.12,18,{top:'#efddba',light:'#ead6af',dark:'#b7a17e'});dado(ctx,x+.06,y+.14,.88,.12,18);
      for(const u of [.18,.44,.7])door(ctx,x+u,y+.262,.12,9,'south','#4a3a2a');
      parcel(ctx,x+.06,y+.26,.88,.44,'#d8ccb0','#b9ab8c',.7);
      for(const u of [.08,.25,.42,.59,.76,.9])column(ctx,x+u,y+.66,17);
      polygon(ctx,[P(x+.03,y+.11,24),P(x+.97,y+.11,24),P(x+.97,y+.72,18),P(x+.03,y+.72,18)],ROOFS[r%3][1],'#a85437');
      for(let j=1;j<10;j++)line(ctx,[P(x+.03+j*.094,y+.11,24),P(x+.03+j*.094,y+.72,18)],'rgba(116,58,35,.3)',.6);
      break;}
    case 'amphitheatre':for(let k=3;k>=0;k--){const pts=[];for(let i=0;i<24;i++){const a=Math.PI*2*i/24;pts.push(P(x+.5+Math.cos(a)*(.24+k*.07),y+.5+Math.sin(a)*(.17+k*.07),k*5));}polygon(ctx,pts,k%2?'#d8c69c':'#e6d5ad','#b49d72',.6);}{const p=P(x+.5,y+.5,0);ellipse(ctx,p.x,p.y,13,7,'#d9bd84');}break;
    case 'fountain':box(ctx,x+.3,y+.36,.4,.3,5);parcel(ctx,x+.34,y+.4,.32,.22,'#6f97a3','#4f7480',1,5);box(ctx,x+.45,y+.3,.1,.07,16,{top:'#efe3c4',light:'#e1d0a7',dark:'#c0ab82'});amphora(ctx,x+.78,y+.72);break;
    case 'arch':for(const u of [.2,.64])box(ctx,x+u,y+.4,.16,.2,24,{top:'#efe3c4',light:'#e1d0a7',dark:'#c0ab82'});box(ctx,x+.2,y+.4,.6,.2,8,{top:'#efe3c4',light:'#e1d0a7',dark:'#c0ab82'},24);for(const u of [.34,.5,.66]){const p=P(x+u,y+.5,32);ellipse(ctx,p.x,p.y-6,3,7,'#9a7a4a');}break;
    case 'monument':box(ctx,x+.36,y+.38,.28,.28,10);box(ctx,x+.4,y+.42,.2,.2,8,{top:'#efe3c4',light:'#e1d0a7',dark:'#c0ab82'},10);{const p=P(x+.5,y+.52,18);ellipse(ctx,p.x,p.y-8,4,9,'#9a7a4a');ellipse(ctx,p.x,p.y-19,3,3,'#a48352');}for(const [u,v] of [[.18,.8],[.82,.2]])shrub(ctx,x+u,y+v,.8);break;
    // A schoolroom: a shop opening on the street with an awning on poles, the master's chair and the pupils' benches.
    case 'school':house(ctx,x+.12,y+.08,.66,.5,19,r,true);for(const u of [.16,.72])column(ctx,x+u,y+.86,13);
      polygon(ctx,[P(x+.12,y+.58,16),P(x+.78,y+.58,16),P(x+.78,y+.88,13),P(x+.12,y+.88,13)],'#eadfb8','#b8a57c');
      for(const v of [.68,.78])box(ctx,x+.24,y+v,.36,.04,3,{top:'#a9845a',light:'#8f6c47',dark:'#77583a'});box(ctx,x+.66,y+.7,.08,.08,6,{top:'#7d5a3c',light:'#6a4c33',dark:'#563d29'});break;
    // An inn and stable: two storeys of rooms over the street and a fenced yard with a trough and hay.
    case 'stabulum':house(ctx,x+.06,y+.08,.5,.84,27,r);parcel(ctx,x+.6,y+.1,.34,.8,'#bfa77b','#8c7650',1.2,1);
      box(ctx,x+.66,y+.16,.22,.08,5,{top:'#a9845a',light:'#8f6c47',dark:'#77583a'});{const p=P(x+.78,y+.66,4);ellipse(ctx,p.x,p.y,11,7,'#d9bf72');ellipse(ctx,p.x,p.y-4,8,5,'#e7cf86');}
      for(const v of [.12,.9])line(ctx,[P(x+.6,y+v,7),P(x+.94,y+v,7)],'#6f5634',1.4);line(ctx,[P(x+.94,y+.12,7),P(x+.94,y+.9,7)],'#6f5634',1.4);break;
    // Civic works (settlement-v5).
    case 'shrine':box(ctx,x+.3,y+.3,.4,.4,6);box(ctx,x+.36,y+.32,.28,.1,18,{top:'#ead9b2',light:'#c94e3a',dark:'#a8452f'});for(const u of [.38,.62])column(ctx,x+u,y+.48,16,6);roof(ctx,x+.32,y+.3,.36,.24,22,6,r);box(ctx,x+.44,y+.66,.12,.1,6,{top:'#efe3c4',light:'#ddcca4',dark:'#bba67e'});cypress(ctx,x+.16,y+.86,.5);break;
    case 'comitium':for(let k=0;k<4;k++){const rad=.4-k*.08,pts=[];for(let i=0;i<=24;i++){const a=Math.PI*2*i/24;pts.push(P(x+.5+Math.cos(a)*rad,y+.56+Math.sin(a)*rad*.9,6-k*1.5));}polygon(ctx,pts,k%2?'#d8c69c':'#e6d5ad','#a8916a',.6);}box(ctx,x+.22,y+.06,.56,.14,18);roof(ctx,x+.22,y+.06,.56,.14,18,7,r);break;
    case 'basilica':box(ctx,x+.06,y+.14,.88,.62,18);box(ctx,x+.22,y+.26,.56,.38,8,{top:'#ead9b2',light:'#d8c39b',dark:'#b8a37b'},18);roof(ctx,x+.22,y+.26,.56,.38,26,10,r);for(let i=0;i<7;i++)column(ctx,x+.1+i*.13,y+.8,18);break;
    case 'macellum':parcel(ctx,x+.06,y+.06,.88,.88,'#d6c39b');for(const [u,v,w,d] of [[.06,.06,.88,.14],[.06,.8,.88,.14],[.06,.2,.14,.6],[.8,.2,.14,.6]])box(ctx,x+u,y+v,w,d,12,{top:'#9b5a3f',light:'#dcc8a0',dark:'#bba67e'});{const p=P(x+.5,y+.5,14);ellipse(ctx,p.x,p.y,12,7,'#efe3c4');ellipse(ctx,p.x,p.y-7,9,5,'#b5674a');}break;
    // Industry and works of the realm (settlement-v6).
    case 'tannery':house(ctx,x+.08,y+.08,.5,.46,16,r,true);for(let i=0;i<3;i++)for(let j=0;j<2;j++)parcel(ctx,x+.56+i*.13,y+.56+j*.18,.11,.14,'#7d5a3a','#5d4636',.6);for(const v of [.2,.38])polygon(ctx,[P(x+.66,y+v,14),P(x+.9,y+v,14),P(x+.9,y+v,4),P(x+.66,y+v,4)],'#b98458','#7d5a3a',.6);break;
    case 'armoury':house(ctx,x+.08,y+.1,.62,.56,20,r,true);box(ctx,x+.74,y+.14,.14,.14,30,{top:'#8d7f68',light:'#9b8a70',dark:'#756752'});for(let i=0;i<5;i++)line(ctx,[P(x+.14+i*.08,y+.86),P(x+.14+i*.08,y+.86,22)],'#6b4a2a',1.6);for(let i=0;i<3;i++){const p=P(x+.62+i*.12,y+.84,6);ellipse(ctx,p.x,p.y,6,8,'#a3362a');}break;
    case 'garum':parcel(ctx,x+.06,y+.06,.88,.88,'#d6c39b');for(let i=0;i<3;i++)for(let j=0;j<3;j++)box(ctx,x+.1+i*.28,y+.08+j*.24,.24,.18,5,{top:'#9c4b3a',light:'#dcc8a0',dark:'#bba67e'});for(let i=0;i<4;i++)amphora(ctx,x+.2+i*.18,y+.92,'#c8865a',.7);break;
    case 'curia':box(ctx,x+.16,y+.14,.68,.72,6);box(ctx,x+.2,y+.18,.6,.6,26,STONE,6);roof(ctx,x+.2,y+.18,.6,.6,32,12,r);door(ctx,x+.44,y+.78,.12,14,'south','#8a6a32',6);break;
    case 'wall':wallGate(ctx,{x:x+.5,y:y+.5,turn:-Math.PI/2});break;
    case 'emporium':box(ctx,x+.04,y+.08,.92,.5,18,{top:'#d9c49a',light:'#c5a97c',dark:'#a68b61'});roof(ctx,x+.04,y+.08,.92,.5,18,10,r);for(let i=0;i<7;i++)column(ctx,x+.08+i*.14,y+.64,14);for(let i=0;i<8;i++)amphora(ctx,x+.12+(i%4)*.2,y+.78+Math.floor(i/4)*.1,'#c8865a',.7);break;
    case 'necropolis':for(const [u,v,h] of [[.2,.25,10],[.5,.2,14],[.78,.28,9],[.25,.7,12],[.7,.7,11]])box(ctx,x+u-.08,y+v-.08,.16,.16,h);box(ctx,x+.44,y+.44,.14,.14,26,{top:'#e9dcbc',light:'#d9c79f',dark:'#b9a47c'});cypress(ctx,x+.12,y+.9,.6);cypress(ctx,x+.9,y+.12,.55);break;
    case 'claypit':parcel(ctx,x+.12,y+.12,.76,.76,'#a5714c');parcel(ctx,x+.22,y+.22,.56,.56,'#8a5a3a');for(let i=0;i<4;i++){const p=P(x+.2+i*.18,y+.86);ellipse(ctx,p.x,p.y-3,7,4,'#b98458');}line(ctx,[P(x+.3,y+.4),P(x+.3,y+.4,16)],'#8b7046',2);break;
    case 'pottery':house(ctx,x+.08,y+.1,.5,.56,18,r,true);{const p=P(x+.76,y+.34);ellipse(ctx,p.x,p.y-6,14,10,'#b4774e');ellipse(ctx,p.x,p.y-12,6,4,'#5d4636');}for(let i=0;i<6;i++)amphora(ctx,x+.58+(i%3)*.12,y+.76+Math.floor(i/3)*.1,'#c8865a',.75);break;
    case 'winepress':case 'oilpress':house(ctx,x+.08,y+.1,.6,.56,20,r,true);line(ctx,[P(x+.7,y+.25,22),P(x+.95,y+.72,9)],'#7a5b35',3);box(ctx,x+.72,y+.6,.18,.18,9,{top:'#e2cfa6',light:'#cbb286',dark:'#a8906a'});{const p=P(x+.3,y+.84);ellipse(ctx,p.x,p.y-3,10,6,type==='winepress'?'#7c2f3c':'#9c9a3e');}if(type==='oilpress')olive(ctx,x+.86,y+.2,.6,tile.id);else for(let i=0;i<3;i++)amphora(ctx,x+.5+i*.1,y+.9,'#b5704a',.7);break;
    case 'weaver':house(ctx,x+.1,y+.1,.62,.6,20,r,true);for(const [u,c] of [[.78,'#c9b07e'],[.88,'#a8484a']]){polygon(ctx,[P(x+u,y+.24,20),P(x+u,y+.7,20),P(x+u,y+.7,6),P(x+u,y+.24,6)],c);}line(ctx,[P(x+.74,y+.2,22),P(x+.92,y+.2,22)],'#7d6440',1.5);break;
    case 'saltworks':for(let i=0;i<3;i++)for(let j=0;j<3;j++)parcel(ctx,x+.1+i*.27,y+.1+j*.27,.24,.24,(i+j)%2?'#cfe0df':'#e8efe9','#a6b9b5',.6);for(const [u,v] of [[.3,.8],[.62,.82]]){const p=P(x+u,y+v);polygon(ctx,[{x:p.x-8,y:p.y},{x:p.x+8,y:p.y},{x:p.x,y:p.y-10}],'#f7f4ea','#c9c3b4');}break;
    default:
      {
        // Houses by standing: a street house with a yard; an atrium house; one with shops and an upper room;
        // a domus whose colonnaded garden lies behind the atrium.
        const level=houseLevel(tile,tile.standing),shops=!!tile.shopfront;
        const local=houseTradition(tile.geography,tile,level);
        if(type==='housing'&&tile.camp&&(b.level??1)===1&&!b.started)hut(ctx,x,y,tile.id);
        else if(type==='housing'&&localHouse(ctx,tile,level,r))break;
        else if((tile.standing==='hut'&&level===1)||local==='timber')hut(ctx,x,y,tile.id);
        else if(local==='terrace'){
          const white=WASHES[1],h=level===2?22:15;
          parcel(ctx,x+.05,y+.05,.9,.9,'#d8bb89');
          box(ctx,x+.08,y+.08,.78,.55,h,white);
          box(ctx,x+.08,y+.08,.78,.04,2,white,h);
          box(ctx,x+.08,y+.08,.04,.55,2,white,h);
          box(ctx,x+.82,y+.08,.04,.55,2,white,h);
          door(ctx,x+.38,y+.63,.15,10);
          awning(ctx,x+.21,y+.64,.46,8,tile.id);
          amphora(ctx,x+.8,y+.81);
        }else if(local==='stoneBase'){
          box(ctx,x+.07,y+.21,.84,.68,4,STONE);
          house(ctx,x+.1,y+.24,.78,.62,18,r);
          amphora(ctx,x+.22,y+.12);
        }
        else if(level>=4){
          peristyle(ctx,x+.06,y+.05,.88,.39,tile.id);
          domus(ctx,x+.06,y+.44,.88,.5,21,r,{shops,storey:true,fine:true,seed:tile.id});
        } else if(level===3){
          parcel(ctx,x+.08,y+.07,.84,.2,'#b7b47c');shrub(ctx,x+.3,y+.16,.8);amphora(ctx,x+.74,y+.2);
          if(tile.id%3===0){for(const u of [.14,.36,.58,.8]){line(ctx,[P(x+u,y+.1),P(x+u,y+.1,9)],'#7b6446',1);}polygon(ctx,[P(x+.12,y+.08,9),P(x+.82,y+.08,9),P(x+.82,y+.24,9),P(x+.12,y+.24,9)],'rgba(96,132,66,.75)');}
          domus(ctx,x+.07,y+.28,.86,.66,20,r,{shops,storey:true,seed:tile.id});
        } else if(level===2){
          parcel(ctx,x+.1,y+.08,.8,.2,'#c9b98a');amphora(ctx,x+.78,y+.2);shrub(ctx,x+.24,y+.18,.7);
          if(tile.id%4===1){const q=P(x+.5,y+.16);ellipse(ctx,q.x,q.y,5,2.2,'#d9cdb0');ellipse(ctx,q.x,q.y-.5,3.6,1.5,'#3b3026');}
          domus(ctx,x+.1,y+.3,.8,.62,18,r,{seed:tile.id});
          if(local==='portico'){
            for(const u of [.16,.39,.62,.85])column(ctx,x+u,y+.96,12);
            box(ctx,x+.1,y+.85,.8,.14,2,STONE,12);
          }
        } else if(r%2){
          parcel(ctx,x+.12,y+.1,.76,.3,'#d9c898');amphora(ctx,x+.7,y+.26);dolium(ctx,x+.26,y+.24,2.4);
          house(ctx,x+.12,y+.42,.76,.48,16,r);
        } else {
          house(ctx,x+.1,y+.44,.5,.46,16,r);house(ctx,x+.62,y+.56,.28,.34,12,r+1);
          parcel(ctx,x+.12,y+.12,.74,.28,'#a2a66e');shrub(ctx,x+.74,y+.3,.8);
        }
        // A street front: a party wall under a tiled coping closes the gap to the next house along the street.
        if(tile.joinEast&&tile.standing!=='hut'){box(ctx,x+.88,y+.5,.26,.4,14,WASHES[r%WASHES.length]);line(ctx,[P(x+.88,y+.7,14.5),P(x+1.14,y+.7,14.5)],'#b35f43',2.4);}
      }
  }
}

// Trace the union of water parcels and round its contour corners. This avoids
// the staircase river banks that make otherwise good isometric art look tiled.
function waterContours(map) {
  return drawShore(map,new Path2D());
}
/** A hex colour moved toward white (f > 0) or black (f < 0). */
const tone=(hex,f)=>`#${[1,3,5].map(i=>{const v=parseInt(hex.slice(i,i+2),16);return Math.round(f>0?v+(255-v)*f:v*(1+f)).toString(16).padStart(2,'0');}).join('')}`;
// Field palettes by season (spring growth, summer harvest, autumn plough, winter shoots): soil, furrow, highlight.
const FIELD_TONES=[['#93a055','#6f8546','#bcc47c'],['#d2b566','#b0924c','#f0dc98'],['#a98558','#8a6a44','#c2a274'],['#9c8a5a','#7c7046','#aeb573']];
const PULSE_TONES=[['#7f9a52','#5f7d40','#a9c070'],['#8c9a50','#6d7a3c','#b9c078'],['#a98558','#8a6a44','#c2a274'],['#9a875a','#7a6c46','#a7ad70']];
function vine(ctx,x,y,season,seed) {
  const q=P(x,y),leaf=['#6f9a48','#55883c','#b98a3a','#8a7654'][season];
  line(ctx,[q,{x:q.x,y:q.y-6}],'#7a6242',1);line(ctx,[{x:q.x-3,y:q.y-5},{x:q.x+3,y:q.y-5.6}],'#8a7150',.8);
  if(season<3){ellipse(ctx,q.x-1.5,q.y-6,2.6,1.7,leaf);ellipse(ctx,q.x+1.8,q.y-5.4,2.3,1.5,season===2?'#a8552f':'#7fae55');}
  if(season===1&&noise(seed,3)>.4)ellipse(ctx,q.x+.6,q.y-3.6,1,1.3,'#5b3a63');
}
function groveTree(ctx,x,y,season,seed) {
  const q=P(x,y);ellipse(ctx,q.x+2.5,q.y+1,5,1.8,'rgba(60,70,40,.2)');
  line(ctx,[q,{x:q.x-.6,y:q.y-5}],'#7b6a4a',1.5);
  ellipse(ctx,q.x-1.5,q.y-8,4.6,3.4,'#7d8f5c');ellipse(ctx,q.x+2,q.y-7,4,3,'#93a36e');ellipse(ctx,q.x,q.y-9.6,3.2,2.2,'#aab583');
  if(season>=2)for(let k=0;k<3;k++)ellipse(ctx,q.x-2+noise(seed,k)*5,q.y-8+noise(seed,k+7)*3,.6,.6,'#2f3524');
}
/** A cultivated parcel drawn for its crop and the season: cereals in strips, pulses in dotted rows, vines on stakes, olives as a grove. */
function field(ctx,tile,season,crop='grain') {
  const {x,y}=tile,seed=noise(x,y);
  if(crop==='grapes'||crop==='olives') {
    parcel(ctx,x+.015,y+.015,.97,.97,crop==='grapes'?(season===3?'#b39a68':'#b7a468'):'#b5b077');
    for(let i=0;i<5;i++)ellipse(ctx,P(x+.1+noise(tile.id,i)*.8,y+.1+noise(tile.id,i+9)*.8).x,P(x+.1+noise(tile.id,i)*.8,y+.1+noise(tile.id,i+9)*.8).y,5,1.6,'rgba(140,120,70,.18)');
    if(crop==='grapes')for(let r=0;r<5;r++){line(ctx,[P(x+.1+r*.2,y+.06),P(x+.1+r*.2,y+.94)],'rgba(122,98,66,.35)',.7);for(let k=0;k<5;k++)vine(ctx,x+.1+r*.2,y+.12+k*.19,season,tile.id*7+r*5+k);}
    else for(let r=0;r<3;r++)for(let k=0;k<3;k++)groveTree(ctx,x+.2+r*.3+(noise(tile.id,r*3+k)-.5)*.06,y+.2+k*.3+(noise(tile.id,r*3+k+20)-.5)*.06,season,tile.id*11+r*3+k);
    return;
  }
  if(crop==='garden') {
    // A kitchen garden (hortus): raised beds of cabbage, leek and onion between trodden paths, a water jar, a wattle hurdle on the street side.
    parcel(ctx,x+.015,y+.015,.97,.97,'#a99a66');
    for(let b=0;b<3;b++){
      const bx=x+.08+b*.3,kind=Math.floor(noise(tile.id,b+400)*3);
      parcel(ctx,bx,y+.1,.24,.8,season===2?'#8a7448':'#7d6a40');
      for(let k=0;k<6;k++){
        const q=P(bx+.12+(noise(tile.id,b*6+k+410)-.5)*.04,y+.17+k*.13);
        if(season===2&&k%2)continue;
        if(kind===0){ellipse(ctx,q.x,q.y-1,2.3,1.6,season===3?'#6f8f58':'#7fa860');ellipse(ctx,q.x-.3,q.y-1.5,1.2,.9,'#a7c78a');}
        else if(kind===1){for(const d of [-1.6,0,1.6])line(ctx,[{x:q.x+d,y:q.y},{x:q.x+d*1.3,y:q.y-4}],'#6c9a5a',.8);}
        else{ellipse(ctx,q.x,q.y-.8,1.4,1,'#8fae62');if(season===1)ellipse(ctx,q.x+.3,q.y-2,.6,.6,k%2?'#e3c23f':'#f4efd8');}
      }
    }
    amphora(ctx,x+.9,y+.9,'#b9794f',.7);
    for(let k=0;k<=6;k++){const u=x+.04+k*.153;line(ctx,[P(u,y+.985),P(u,y+.985,4)],'#8a6c42',.9);}
    line(ctx,[P(x+.04,y+.985,3),P(x+.96,y+.985,3)],'#a3875a',.8);line(ctx,[P(x+.04,y+.985,1.4),P(x+.96,y+.985,1.4)],'#a3875a',.8);
    return;
  }
  if(crop==='fallow') {
    // The resting half of a two-field rotation: last year's stubble gone to weeds, grazed and dunged by the flock.
    parcel(ctx,x+.015,y+.015,.97,.97,seed>.5?'#a89d66':'#9f9a62');
    for(let i=0;i<16;i++){const q=P(x+.05+noise(tile.id,i+430)*.9,y+.05+noise(tile.id,i+450)*.9);if(i%4===0)ellipse(ctx,q.x,q.y,3.4,1.2,'rgba(124,100,60,.3)');else{line(ctx,[q,{x:q.x+.4,y:q.y-2.2}],i%3?'rgba(118,138,74,.8)':'rgba(170,160,96,.8)',.7);if(i%5===0&&season<2)ellipse(ctx,q.x+.4,q.y-2.6,.7,.6,FLOWERS[i%FLOWERS.length]);}}
    if(seed>.55&&season!==3)for(let i=0;i<2+Math.floor(seed*3);i++)sheep(ctx,x+.2+noise(tile.id,i+470)*.6,y+.25+noise(tile.id,i+480)*.5,0,.7);
    line(ctx,[P(x+.02,y+.98),P(x+.98,y+.98)],'#a68b52',1.4);
    return;
  }
  const pulse=crop==='beans',[soil,furrow,light]=(pulse?PULSE_TONES:FIELD_TONES)[season],pale=crop==='barley'||crop==='millet';
  parcel(ctx,x+.015,y+.015,.97,.97,seed>.5?soil:tone(soil,-.06));
  // Strips follow the plough, turning a quarter on some parcels so a plain reads as many hands' work.
  const turn=(Math.floor(x/2)+Math.floor(y/3))%3===0,S=(u,v)=>turn?P(x+v,y+u):P(x+u,y+v);
  for(let j=0;j<9;j++) {
    const u=.07+j*.107;
    line(ctx,[S(u,.04),S(u,.96)],furrow,1.6);
    if(season!==2)line(ctx,[S(u+.035,.04),S(u+.035,.96)],pale?tone(light,.12):light,1.2);
    if(season===2){if(j%2===0)for(let k=0;k<4;k++){const q=S(u+.03,.14+k*.22+noise(tile.id,j*4+k)*.06);ellipse(ctx,q.x,q.y,1.3,.6,'rgba(96,72,44,.5)');}continue;}
    for(let k=0;k<6;k++) {
      const q=S(u+.02,.10+k*.15),h=season===1?3:season===0?2.3:1.2;
      if(pulse){ellipse(ctx,q.x,q.y-1,1.5,1.1,light);if(season===1&&k%2)ellipse(ctx,q.x+.4,q.y-1.6,.5,.5,'#f3ead0');}
      else{line(ctx,[q,{x:q.x+.5,y:q.y-h}],light,.7);if(season===1&&k%2===0)line(ctx,[{x:q.x+.5,y:q.y-h+1},{x:q.x+1.8,y:q.y-h+.3}],'#edcf87',.65);}
    }
  }
  // After the harvest: stooks of bound sheaves stand in the stubble.
  if(season===1&&!pulse&&seed>.45)for(let k=0;k<3;k++){const q=P(x+.2+noise(tile.id,k+70)*.6,y+.2+noise(tile.id,k+80)*.6);polygon(ctx,[{x:q.x-2.4,y:q.y},{x:q.x,y:q.y-5.5},{x:q.x+2.4,y:q.y}],'#d9b862','#a8853e',.6);line(ctx,[{x:q.x-1.3,y:q.y-2.6},{x:q.x+1.3,y:q.y-2.6}],'#8f6f38',.7);}
  // Earth margins and narrow irrigation cut, never a default parcel outline.
  line(ctx,[P(x+.02,y+.98),P(x+.98,y+.98)],'#a68b52',1.4);
  if(seed>.8){const q=P(x+.94,y+.5);line(ctx,[P(x+.94,y+.05),P(x+.94,y+.95)],'rgba(108,150,150,.45)',1.1);ellipse(ctx,q.x,q.y,1.2,.6,'rgba(190,220,210,.5)');}
}
const FLOWERS=['#c8452f','#f4efd8','#e3c23f','#b77fb0','#e8a0a0'];
/**
 * Ground by the country's climate: the dry south is tawny, stony and set with low scrub; the wet north is deep green.
 * tint: the two washes laid over open ground; wood: understory; scrub and stones: how often open ground carries them;
 * trees: the species mix of woodland, as [pine, cypress, olive, oak] weights out of ten.
 */
const BIOMES={
  dry:{base:'#b1a974',tint:['202,184,122','158,152,92'],wood:'96,108,58',scrub:.3,stones:.22,trees:[3,2,4,1]},
  normal:{base:'#a5ad77',tint:['190,181,125','136,154,94'],wood:'84,110,60',scrub:.14,stones:.1,trees:[2,1,3,4]},
  wet:{base:'#94a86d',tint:['156,176,108','110,146,84'],wood:'66,102,58',scrub:.06,stones:.04,trees:[2,0,1,7]},
};
// The climate's ground, shifted to the place's own soil, leaf and trees (place-look.js).
const placeBiomes=new Map();
const biomeOf=world=>{
  const climate=Object.hasOwn(BIOMES,world?.options?.climate)?world.options.climate:'normal',b=BIOMES[climate],look=lookFor(world?.geography);
  if(look===DEFAULT_LOOK)return b;
  const key=`${climate}/${world.geography?.placeId??world.geography?.atlasId}`;
  if(!placeBiomes.has(key)){
    const wash=(rgb,by)=>rgb.map((v,i)=>Math.max(0,Math.min(255,Math.round(v*by[i])))),list=text=>text.split(',').map(Number),hex=rgb=>'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('');
    const shares={...look.trees,...localTrees(world.geography)}, total=Object.values(shares).reduce((sum,weight)=>sum+weight,0);
    placeBiomes.set(key,{base:hex(wash([1,3,5].map(i=>parseInt(b.base.slice(i,i+2),16)),look.land)),tint:b.tint.map(t=>wash(list(t),look.land).join(',')),wood:wash(list(b.wood),look.leaf).join(','),
      scrub:Math.min(.5,b.scrub+look.arid*.25),stones:Math.min(.4,b.stones+look.arid*.2),trees:Object.keys(TREE).map(species=>(shares[species]??0)*10/total)});
  }
  return placeBiomes.get(key);
};
/** A map vertex pushed off the grid, the same for every parcel that shares it, so neighbours of a kind still meet. */
const J=(x,y,z=0)=>P(x+(noise(x*2,y*2,71)-.5)*.46,y+(noise(x*2,y*2,72)-.5)*.46,z);
/** A parcel's outline through its wandering corners and mid-edges: where two kinds of country meet, the line between them wavers. */
const outline=t=>[J(t.x,t.y),J(t.x+.5,t.y),J(t.x+1,t.y),J(t.x+1,t.y+.5),J(t.x+1,t.y+1),J(t.x+.5,t.y+1),J(t.x,t.y+1),J(t.x,t.y+.5)];
/** Parcels or things painted between two looks at the clock, and the milliseconds of a frame that go to a new painting of the whole map. */
const SLICE=24,FRAME_SHARE=8;
function* ground(ctx,map,day,near,world) {
  const {width:w,height:h,tiles}=map,biome=biomeOf(world);
  parcel(ctx,0,0,w,h,biome.base);
  const kind=(x,y)=>x>=0&&y>=0&&x<w&&y<h?tiles[y*w+x].terrain:null,forum=tiles.find(t=>t.building?.type==='forum'&&t.building.progress===100);
  const season=Math.floor((day||0)/90)%4,year=Math.floor((day||0)/360),crops=new Map((world?.logistics?.crops??[]).map(c=>[c.estate,c.crop]));
  // What a ploughed parcel carries: an estate's own parcel shows its vines or olives when it has them, else its cereal;
  // the land round it is gardens by the houses, a third in fallow by turns, and cereals and pulses in strips.
  for(const g of world?.settlement?.groves??[])crops.set(g.estate,g.crop);
  const home=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&tiles[y*w+x].building?.type==='housing';
  const cropOf=t=>{
    if(t.estateId!==undefined)return crops.get(t.estateId);
    if(t.building)return 'grain';
    if(home(t.x+1,t.y)||home(t.x-1,t.y)||home(t.x,t.y+1)||home(t.x,t.y-1))return 'garden';
    const bx=Math.floor(t.x/2),by=Math.floor(t.y/2),k=noise(bx,by,95);
    return (bx+by*2+year)%3===0?'fallow':k<.16?'beans':k<.26?'barley':'grain';
  };
  const wet=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&tiles[y*w+x].terrain==='water';
  const ores=new Map((world?.logistics?.deposits??[]).filter(d=>d.commodity==='ore').map(d=>[d.tile,d.capacity])),oreMean=ores.size?[...ores.values()].reduce((n,x)=>n+x,0)/ores.size:Infinity;
  let painted=0;
  for(const t of tiles) {
    if(t.terrain==='water'||!near(t))continue;
    if(++painted%SLICE===0)yield;
    if(t.terrain==='field'||t.building?.type==='farm'){field(ctx,t,season,cropOf(t));continue;}
    if(t.ground==='marsh'){parcel(ctx,t.x,t.y,1,1,'rgba(112,128,80,.5)');const m=P(t.x+.5,t.y+.5);ellipse(ctx,m.x,m.y,9,3,'rgba(95,140,150,.35)');ellipse(ctx,m.x-10,m.y+3,5,1.6,'rgba(95,140,150,.28)');for(let i=0;i<8;i++){const q=P(t.x+.1+noise(t.id,i+50)*.8,t.y+.1+noise(t.id,i+60)*.8);line(ctx,[q,{x:q.x+1,y:q.y-6}],'#6d7b45',1);line(ctx,[q,{x:q.x-1.5,y:q.y-5}],'#87945a',.8);if(i%3===0)ellipse(ctx,q.x+1,q.y-6.5,.8,1.6,'#6b4f30');}continue;}
    if(t.ground==='shore'){
      parcel(ctx,t.x,t.y,1,1,'rgba(232,216,168,.72)');
      for(let i=0;i<7;i++){const q=P(t.x+.06+noise(t.id,i+5)*.88,t.y+.06+noise(t.id,i+15)*.88);ellipse(ctx,q.x,q.y,1+noise(t.id,i+25)*1.4,.6,i%3?'rgba(170,158,120,.6)':'rgba(248,240,214,.8)');}
      if(noise(t.id,41)>.6){const q=P(t.x+.3+noise(t.id,42)*.4,t.y+.3+noise(t.id,43)*.4);line(ctx,[{x:q.x-4,y:q.y},{x:q.x,y:q.y-1.2},{x:q.x+5,y:q.y+.4}],'rgba(92,110,70,.55)',.9);}
      continue;
    }
    const r=noise(t.x,t.y),p=P(t.x+.5,t.y+.5),open=!t.building&&!t.road;
    // The open lots on the forum are its square: flagged with stone, with a statue on its base, benches and the stalls of market day.
    if(open&&forum&&t.terrain==='grass'&&Math.max(Math.abs(t.x-forum.x),Math.abs(t.y-forum.y))<=1){
      parcel(ctx,t.x,t.y,1,1,'#cdc2a0');
      for(let k=1;k<4;k++){line(ctx,[P(t.x+k/4,t.y),P(t.x+k/4,t.y+1)],'rgba(122,110,84,.35)',.6);line(ctx,[P(t.x,t.y+k/4),P(t.x+1,t.y+k/4)],'rgba(122,110,84,.35)',.6);}
      for(let i=0;i<5;i++){const q=P(t.x+.1+noise(t.id,i+500)*.8,t.y+.1+noise(t.id,i+510)*.8);ellipse(ctx,q.x,q.y,4,1.4,'rgba(236,226,196,.5)');}
      if(t.id%3===0){box(ctx,t.x+.42,t.y+.42,.16,.16,9,{top:'#e6dcc0',light:'#d9cdb0',dark:'#a3957a'});const q=P(t.x+.5,t.y+.5,9);ctx.fillStyle='#7d6a4a';ctx.fillRect(q.x-1.6,q.y-9,3.2,9);ellipse(ctx,q.x,q.y-10.5,1.9,2,'#8a7652');}
      else if(t.id%3===1){for(const u of [.2,.62])awning(ctx,t.x+u,t.y+.5,.22,9,t.id+Math.round(u*10));for(const u of [.24,.66])amphora(ctx,t.x+u+.05,t.y+.62,'#b9794f',.7);}
      else box(ctx,t.x+.2,t.y+.75,.6,.07,2.6,{top:'#d9cdb0',light:'#cdbf9f',dark:'#a3957a'});
      continue;
    }
    if(t.terrain==='hill')polygon(ctx,outline(t),`rgba(178,168,124,${.3+r*.2})`);
    else if(t.terrain==='forest')polygon(ctx,outline(t),`rgba(${biome.wood},${.34+r*.14})`);
    else polygon(ctx,outline(t),`rgba(${biome.tint[r>.5?0:1]},.16)`);
    // Wood and hill do not stop at a line: brush and scree straggle out over the neighbouring ground.
    if(t.terrain==='hill'||t.terrain==='forest')for(const [k,[dx,dy]] of [[1,0],[-1,0],[0,1],[0,-1]].entries()){
      const other=kind(t.x+dx,t.y+dy);if(!other||other===t.terrain||other==='water')continue;
      for(let i=0;i<4;i++){
        const along=noise(t.id,k*8+i+200),out=.5+noise(t.id,k*8+i+240)*.42,q=P(t.x+.5+dx*out+(dx?0:along-.5),t.y+.5+dy*out+(dy?0:along-.5)),s=1+noise(t.id,k*8+i+280);
        if(t.terrain==='forest'){ellipse(ctx,q.x,q.y,4.2*s,1.9*s,`rgba(${biome.wood},.42)`);ellipse(ctx,q.x-1,q.y-1.4*s,2.6*s,1.5*s,'rgba(104,132,72,.5)');}
        else{ellipse(ctx,q.x,q.y,4.6*s,1.7*s,'rgba(172,160,118,.4)');ellipse(ctx,q.x+1.5,q.y-.6,1.2*s,.7*s,'rgba(206,198,170,.75)');}
      }
    }
    // Sparse ground cover is drawn as organic dabs rather than tile boundaries.
    for(let i=0;i<6;i++) {
      const x=t.x+.08+noise(t.id,i)*.84,y=t.y+.08+noise(t.id,i+19)*.84,q=P(x,y);
      ellipse(ctx,q.x,q.y,2+noise(t.id,i+34)*4,.7+noise(t.id,i+64),i%2?'rgba(221,208,150,.24)':'rgba(111,135,73,.17)',-.25);
      if(open)line(ctx,[{x:q.x-.9,y:q.y-1.9},{x:q.x,y:q.y},{x:q.x+.3,y:q.y-2.3},{x:q.x+.5,y:q.y},{x:q.x+1.4,y:q.y-1.5}],i%2?'rgba(95,122,65,.34)':'rgba(134,150,86,.38)',.6);
    }
    if(!open)continue;
    if(t.terrain==='hill') {
      // Slope read from short contour strokes and a little scree.
      for(let i=0;i<3;i++){const q=P(t.x+.15+noise(t.id,i+100)*.7,t.y+.2+i*.27);ctx.beginPath();ctx.moveTo(q.x-9,q.y);ctx.quadraticCurveTo(q.x,q.y-3,q.x+9,q.y+.5);ctx.strokeStyle='rgba(120,112,80,.26)';ctx.lineWidth=.8;ctx.stroke();}
      for(let i=0;i<4;i++){const q=P(t.x+.1+noise(t.id,i+110)*.8,t.y+.1+noise(t.id,i+120)*.8);ellipse(ctx,q.x,q.y,.9,.5,'rgba(196,188,160,.7)');}
      // What the hill holds shows at the surface, and no two hills show it alike: bedded crags, a tor of weathered boulders,
      // a scree fan under a slab, a pale scar of marl, a knob stained by the ore in it.
      // A rich lode of iron (twice the town's average share of ore or more) always shows its rust on an outcrop.
      const lode=noise(t.id,125),rich=(ores.get(t.id)??0)>=oreMean*2;
      if(rich||lode>.66)outcrop(ctx,P(t.x+.3+noise(t.id,126)*.4,t.y+.35+noise(t.id,127)*.3),.8+noise(t.id,128)*.6+(rich?.3:0),Math.floor(noise(t.id,129)*5),rich?0:-1,t.id);
    } else if(t.terrain==='forest') {
      // Understory: leaf litter in shade, bracken and low brush between the trunks.
      for(let i=0;i<7;i++){const q=P(t.x+.06+noise(t.id,i+130)*.88,t.y+.06+noise(t.id,i+140)*.88),s=.8+noise(t.id,i+170)*.9;ellipse(ctx,q.x,q.y,4.4*s,1.6*s,i%3?'rgba(58,78,42,.28)':'rgba(124,108,66,.22)');if(i%2){ellipse(ctx,q.x,q.y-1.6,2.6*s,1.5*s,'rgba(92,124,64,.62)');ellipse(ctx,q.x-.8,q.y-2.4,1.5*s,1*s,'rgba(126,152,84,.6)');}else line(ctx,[{x:q.x-2,y:q.y-2.4},{x:q.x,y:q.y},{x:q.x+2.2,y:q.y-2.2}],'rgba(86,118,60,.5)',.7);}
      // What the wood offers: a windfall trunk, coppice stools cut over and sprouting, a mossed boulder, a charcoal-burner's old hearth.
      const wood=noise(t.id,205);if(wood>.6)woodland(ctx,P(t.x+.25+noise(t.id,206)*.5,t.y+.3+noise(t.id,207)*.4),.8+noise(t.id,208)*.5,Math.floor(noise(t.id,209)*4),t.id);
    } else {
      // Where open ground meets water it shows what the water has left: a slumped bank of potter's clay, a reed bed, a bar of shingle, a flat crusted with salt.
      const waterside=[[1,0],[-1,0],[0,1],[0,-1]].find(([dx,dy])=>kind(t.x+dx,t.y+dy)==='water');
      if(waterside&&noise(t.id,215)>.45)shore(ctx,P(t.x+.5+waterside[0]*.28,t.y+.5+waterside[1]*.28),.8+noise(t.id,216)*.5,Math.floor(noise(t.id,217)*4),t.id);
      // Scrub and stones of the open country, as common as the climate makes them.
      if(noise(t.id,180)<biome.scrub)for(let i=0;i<3;i++){const q=P(t.x+.15+noise(t.id,i+181)*.7,t.y+.15+noise(t.id,i+185)*.7),s=.8+noise(t.id,i+189)*.7;ellipse(ctx,q.x+1.5,q.y+.6,3.4*s,1.2*s,'rgba(60,70,40,.2)');ellipse(ctx,q.x,q.y-1.2*s,2.9*s,1.9*s,i%2?'#7d8a54':'#6c7c4c');ellipse(ctx,q.x-.9*s,q.y-1.9*s,1.5*s,1*s,'#98a468');}
      if(noise(t.id,193)<biome.stones)for(let i=0;i<3;i++){const q=P(t.x+.12+noise(t.id,i+194)*.76,t.y+.12+noise(t.id,i+197)*.76);ellipse(ctx,q.x+.6,q.y+.4,2,.8,'rgba(70,64,44,.22)');ellipse(ctx,q.x,q.y,1.7,1,'#cfc6a8');ellipse(ctx,q.x-.4,q.y-.3,.9,.5,'#e6dfc6');}
      const f=noise(t.id,90);
      if(f>.7) {
        // A drift of wild flowers: poppies, chamomile, broom, mallow.
        const color=FLOWERS[Math.floor(noise(t.id,91)*FLOWERS.length)],cx=t.x+.25+noise(t.id,92)*.5,cy=t.y+.25+noise(t.id,93)*.5;
        for(let i=0;i<7;i++){const q=P(cx+(noise(t.id,i+94)-.5)*.34,cy+(noise(t.id,i+104)-.5)*.34);line(ctx,[q,{x:q.x,y:q.y-2}],'rgba(88,120,60,.6)',.5);ellipse(ctx,q.x,q.y-2.4,.95,.8,color);}
      } else if(f<.07)ellipse(ctx,p.x,p.y,9,3,'rgba(194,172,120,.4)',-.2);
      if(r>.85)ellipse(ctx,p.x,p.y,8,2,'rgba(217,204,145,.16)');
      // Reeds stand where meadow meets water.
      // Clay lies in the banks of rivers and lagoons: a cut of red earth, cracked where it has dried.
      if(!t.ground&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>wet(t.x+dx,t.y+dy))&&noise(t.id,146)>.7){const q=P(t.x+.5,t.y+.5);ellipse(ctx,q.x,q.y,13,4.6,'rgba(176,112,74,.55)',-.2);ellipse(ctx,q.x-2,q.y-.6,8,2.6,'rgba(198,138,96,.6)',-.2);for(let i=0;i<4;i++)line(ctx,[{x:q.x-8+i*5,y:q.y-1.5},{x:q.x-6+i*5,y:q.y+1.6}],'rgba(120,70,44,.5)',.6);}
      if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>wet(t.x+dx,t.y+dy))&&noise(t.id,150)>.45)for(let i=0;i<5;i++){const q=P(t.x+.2+noise(t.id,i+151)*.6,t.y+.2+noise(t.id,i+161)*.6);line(ctx,[q,{x:q.x+.8,y:q.y-7}],'#748248',.9);ellipse(ctx,q.x+.9,q.y-7.6,.7,1.6,'#7a5b36');}
    }
  }
  paintNaturalGround(ctx,map,world?.geography,P,near);
}
const urban=(map,t)=>{for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const o=map.tiles[(t.y+dy)*map.width+t.x+dx];if(o&&Math.abs(o.x-t.x)<=1&&o.building&&o.building.type!=='farm'&&o.building.type!=='pasture')return true;}return false;};
/**
 * Streets and roads. In town, once paving has come into use, streets are polygonal slabs between kerbs with stepping
 * stones at crossings; elsewhere a road is rammed gravel with wheel ruts and a grassy crown. Water parcels carry a bridge.
 */
function drawRoads(ctx,map,near,paved=false) {
  const at=(x,y)=>x>=0&&y>=0&&x<map.width&&y<map.height?map.tiles[y*map.width+x]:null,road=(x,y)=>{const o=at(x,y);return !!o&&(o.road||o.building?.type==='road');};
  ctx.lineCap='round';ctx.lineJoin='round';
  const sorted=map.tiles.filter(t=>(t.road||t.building?.type==='road')&&near(t));
  // Three passes over every parcel, so no parcel's edge is painted across its neighbour's surface.
  for(const pass of [0,1,2])for(const t of sorted) {
    const links=[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy])=>road(t.x+dx,t.y+dy)),ends=links.length?links:[[.7,0],[-.7,0]],center=P(t.x+.5,t.y+.5);
    const bridge=t.terrain==='water',street=!bridge&&paved&&urban(map,t);
    if(bridge) {
      if(pass<2)continue;
      // The deck stands clear of the water on a stone wall pierced by an arch; parapets run along both edges.
      const along=links.some(([dx])=>dx)||!links.length,rise=7,h=.17;
      const C=(u,v,z=rise)=>along?P(t.x+u,t.y+.5+v,z):P(t.x+.5+v,t.y+u,z);
      polygon(ctx,[C(-.02,h,0),C(1.02,h,0),C(1.02,h),C(-.02,h)],'#a99b7c');
      {const q=C(.5,h,0);ctx.beginPath();ctx.ellipse(q.x,q.y,along?9:9,6.4,along?.46:-.46,Math.PI,0);ctx.fillStyle='#4f7f7c';ctx.fill();ctx.strokeStyle='#8a7d62';ctx.lineWidth=1;ctx.stroke();}
      for(const u of [.02,.98]){const q=C(u,h,0);ellipse(ctx,q.x,q.y+1,4,1.4,'rgba(236,244,230,.45)');}
      polygon(ctx,[C(-.02,-h),C(1.02,-h),C(1.02,h),C(-.02,h)],'#d2c5a0','#9c8f70',.7);
      for(let k=1;k<9;k++)line(ctx,[C(k/9,-h+.02),C(k/9,h-.02)],'rgba(120,108,80,.38)',.6);
      for(const v of [-h,h]){line(ctx,[C(-.02,v,rise),C(1.02,v,rise)],'#8f8468',1.2);line(ctx,[C(-.02,v,rise+3),C(1.02,v,rise+3)],v<0?'#efe4c4':'#d9cca8',1.6);for(let k=0;k<=4;k++)line(ctx,[C(k/4,v,rise),C(k/4,v,rise+3)],'#a79a7a',1);}
      continue;
    }
    for(const [dx,dy] of ends) {
      const end=P(t.x+.5+dx*.51,t.y+.5+dy*.51);
      if(!pass) {
        line(ctx,[center,end],street?'rgba(96,90,70,.45)':'rgba(128,117,73,.23)',street?13:12);
      } else if(pass===1) {
        line(ctx,[center,end],street?'#8f8a78':'#d5c18c',street?10.5:9);
      } else {
        line(ctx,[center,end],street?'#b4ad98':'rgba(236,215,161,.65)',street?8.6:5.4);
      }
    }
    if(pass<2)continue;
    if(street) {
      // Slab joints: irregular polygons suggested by short strokes, lighter worn faces, a pair of ruts.
      for(let i=0;i<9;i++){const q=P(t.x+.14+noise(t.id,i+200)*.72,t.y+.14+noise(t.id,i+210)*.72),a=noise(t.id,i+220)*TAU;
        const onRoad=ends.some(([dx,dy])=>{const e=P(t.x+.5+dx*.5,t.y+.5+dy*.5),vx=e.x-center.x,vy=e.y-center.y,L=Math.hypot(vx,vy),u=((q.x-center.x)*vx+(q.y-center.y)*vy)/(L*L);if(u<0||u>1)return false;return Math.abs((q.x-center.x)*vy-(q.y-center.y)*vx)/L<3.6;});
        if(!onRoad)continue;
        line(ctx,[{x:q.x-Math.cos(a)*2.2,y:q.y-Math.sin(a)*1.1},{x:q.x+Math.cos(a)*2.2,y:q.y+Math.sin(a)*1.1}],'rgba(92,86,70,.55)',.6);
        if(i%3===0)ellipse(ctx,q.x+1.5,q.y+.6,1.6,.8,'rgba(214,208,190,.55)');
      }
      // Stepping stones let people cross above the muck where a street runs straight past doors.
      if(links.length===2&&links[0][0]===-links[1][0]&&noise(t.id,230)>.72){const [dx,dy]=links[0];for(const k of [-1,0,1]){const q=P(t.x+.5+(dy?k*.07:0),t.y+.5+(dx?k*.07:0));ellipse(ctx,q.x,q.y-1,2.2,1.3,'#8d8672');ellipse(ctx,q.x,q.y-1.8,2.2,1.3,'#cfc8b2');}}
    } else {
      for(const [dx,dy] of ends){const end=P(t.x+.5+dx*.5,t.y+.5+dy*.5),nx=dy?1.7:.85,ny=dy?-.85:1.7;for(const s of [-1,1])line(ctx,[{x:center.x+s*nx,y:center.y+s*ny},{x:end.x+s*nx,y:end.y+s*ny}],'rgba(150,128,84,.42)',.8);}
      for(let i=0;i<5;i++){const q=P(t.x+.2+noise(t.id,i)*.6,t.y+.2+noise(t.id,i+40)*.6);ellipse(ctx,q.x,q.y,.8,.45,i%2?'#c2ae7c':'#ece0b8');}
      if(noise(t.id,240)>.55){const q=P(t.x+.5,t.y+.5);line(ctx,[{x:q.x-1,y:q.y-1.4},{x:q.x,y:q.y},{x:q.x+1.2,y:q.y-1.6}],'rgba(110,132,72,.6)',.6);}
    }
  }
}
function water(ctx,map,path,near) {
  ctx.save();
  ctx.strokeStyle='#c5bd8b';ctx.lineWidth=14;ctx.lineJoin='round';ctx.stroke(path);
  ctx.strokeStyle='#dfce9e';ctx.lineWidth=7;ctx.stroke(path);
  const gradient=ctx.createLinearGradient(-100,100,400,(map.width+map.height)*18);
  gradient.addColorStop(0,'#709f91');gradient.addColorStop(.43,'#518f88');gradient.addColorStop(1,'#427f80');
  ctx.fillStyle=gradient;ctx.fill(path);
  ctx.clip(path);
  // Shallows pale toward the shore, and a broken line of foam where the swell meets it.
  ctx.strokeStyle='rgba(150,205,190,.16)';ctx.lineWidth=46;ctx.stroke(path);ctx.strokeStyle='rgba(160,212,190,.22)';ctx.lineWidth=24;ctx.stroke(path);
  ctx.strokeStyle='rgba(153,202,173,.58)';ctx.lineWidth=10;ctx.stroke(path);
  ctx.save();ctx.setLineDash([9,7,3,11]);ctx.strokeStyle='rgba(246,248,232,.55)';ctx.lineWidth=1.3;ctx.translate(0,2.2);ctx.stroke(path);ctx.restore();
  ctx.strokeStyle='rgba(212,222,173,.50)';ctx.lineWidth=2;ctx.stroke(path);
  for(const t of map.tiles)if(t.terrain==='water'&&near(t)) {
    for(let j=0;j<3;j++) {
      const p=P(t.x+noise(t.id,j),t.y+noise(t.id,j+10));
      // Catch the light on the crest, leaving a cooler trough just below it.
      const span=3+noise(t.id,j+20)*9,tilt=noise(t.id,j+25)*2-1;
      line(ctx,[{x:p.x-span,y:p.y+tilt},{x:p.x,y:p.y+1},{x:p.x+span,y:p.y-tilt}],'rgba(27,85,88,.17)',1.2);
      line(ctx,[{x:p.x-span*.65,y:p.y+tilt*.65-.6},{x:p.x,y:p.y-.2},{x:p.x+span*.82,y:p.y-tilt*.82-.7}],'rgba(222,239,207,.34)',.75);
    }
    if(noise(t.id,33)>.8){const p=P(t.x+noise(t.id,34),t.y+noise(t.id,35));for(const [dx,dy] of [[0,0],[3,1],[-2,1.5]])ellipse(ctx,p.x+dx,p.y+dy,.9,.4,'rgba(250,250,235,.6)');}
  }
  ctx.restore();
}
function decorations(map,biome,season,mask) {
  const items=[],species=seed=>{let k=noise(seed,311)*10;return biome.trees.findIndex(n=>(k-=n)<0);};
  const forums=map.tiles.filter(t=>t.building?.type==='forum'),square=t=>forums.some(f=>Math.max(Math.abs(f.x-t.x),Math.abs(f.y-t.y))<=1);
  for(const t of map.tiles) {
    if(t.terrain==='water'||t.road||t.building||t.terrain==='field')continue;
    if(t.terrain==='forest') {
      // A wood, not an orchard: trees of several ages stand close, by the species the climate favours.
      const count=3+Math.floor(noise(t.x,t.y)*3);
      for(let j=0;j<count;j++) {
        const x=t.x+.08+noise(t.id,j+3)*.84,y=t.y+.08+noise(t.id,j+27)*.84;
        items.push({depth:x+y,kind:'tree',species:species(t.id*8+j),x,y,size:.55+noise(t.id,j+65)*.62});
      }
    } else if(t.terrain==='hill') {
      // Outcrops, not a boulder field: one or two weathered stones on a hill parcel.
      for(let j=0;j<(noise(t.id,71)>.72?1:0)+(noise(t.id,72)>.93?1:0);j++) {
        const x=t.x+.1+noise(t.id,j)*.8,y=t.y+.1+noise(t.id,j+5)*.8;
        items.push({depth:x+y,kind:'rock',x,y,size:.4+noise(t.id,j+9)*.6});
      }
      if(noise(t.x,t.y)>.7)items.push({depth:t.x+t.y+1,kind:'shrub',x:t.x+.5,y:t.y+.5,size:1.2});
    } else if(mask?.[t.id]&&!square(t)) {
      // Open lots inside the walls are kitchen gardens and yards with a fruit tree or two.
      const r=noise(t.id,523);
      if(r<.55)items.push({depth:t.x+t.y+.2,kind:'hortus',tile:t,season,x:t.x+.5,y:t.y+.5});
      else if(r<.8)for(let j=0;j<2;j++)items.push({depth:t.x+t.y+1,kind:'tree',species:species(t.id*3+j),x:t.x+.3+j*.4,y:t.y+.35+j*.3,size:.62});
    } else {
      const r=noise(t.x,t.y);
      if(r>.925)items.push({depth:t.x+t.y+1,kind:'tree',species:species(t.id),x:t.x+.5,y:t.y+.5,size:.78});
      else if(r>.82)items.push({depth:t.x+t.y+1,kind:'shrub',x:t.x+.5,y:t.y+.5,size:.8});
    }
  }
  return items;
}

/** Hands in a field gang. */
const GANG=4,TUNICS=['#eee2b9','#b66f4d','#7d9181','#d2bb84','#c9b98a','#8f6a8a'];
// The town circuit: a run of ashlar wall with its walk and parapet, and square towers with merlons.
const WALL={top:'#e3cfa1',light:'#cdb486',dark:'#a68f66',edge:'#efe0bb'};
// The joints on the outer face, by the town's way of building: fitted polygons, rough boulders under ashlar, or courses.
function masonryFace(ctx,F,h,masonry,seed) {
  const joint='rgba(110,90,58,.55)',course=(z0,z1,n,shift)=>{for(let z=z0+(z1-z0)/n;z<z1-.5;z+=(z1-z0)/n)line(ctx,[F(0,z),F(1,z)],joint,.6);for(let k=0;k<n;k++)for(let u=(k%2?shift:0)+.25;u<1;u+=.5)line(ctx,[F(u,z0+(z1-z0)*k/n),F(u,z0+(z1-z0)*(k+1)/n)],joint,.6);};
  if(masonry==='polygonal'){
    const mid=[0,.2,.4,.6,.8,1].map((u,i)=>[u+(i%5?(noise(seed,i)-.5)*.12:0),h*(.35+noise(i,seed)*.3)]);
    line(ctx,mid.map(([u,z])=>F(u,z)),joint,.7);
    for(let i=1;i<5;i++){const [u,z]=mid[i],lo=u+(noise(seed,i+9)-.5)*.14,hi=u+(noise(seed,i+19)-.5)*.14;line(ctx,[F(lo,0),F(u,z)],joint,.7);line(ctx,[F(u,z),F(hi+(i%2?.08:-.08),h)],joint,.7);}
  } else if(masonry==='cyclopean'){
    const base=h*.5;polygon(ctx,[F(0,0),F(1,0),F(1,base),F(0,base)],'rgba(120,104,76,.28)');
    line(ctx,[0,.18,.36,.55,.72,.9,1].map((u,i)=>F(u,base+(noise(seed,i)-.5)*3)),joint,.8);
    for(const u of [.18+noise(seed,31)*.08,.5+noise(seed,32)*.1,.8])line(ctx,[F(u-.04,0),F(u+.03,base)],joint,.8);
    course(base,h,3,.12);
  } else course(0,h,4,.12);
}
function wallGate(ctx,{x,y,turn,bank=false,masonry='ashlar'}) {
  const n=Math.sin(turn),c=Math.cos(turn),h=bank?5:masonry==='rampart'?14:17;
  for(const side of [-1,1])box(ctx,x+side*n*.364-.116,y+side*c*.364-.116,.232,.232,h,masonry==='rampart'?WOOD:WALL);
  if(!bank)line(ctx,[P(x-n*.48,y-c*.48,h),P(x+n*.48,y+c*.48,h)],'#65432c',3.1);
}
function wallRun(ctx,{a,b,masonry='ashlar',bank=false}) {
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,nx=-dy/len*.07,ny=dx/len*.07,h=bank?4:17;
  const at=(p,s,z)=>P(p[0]+nx*s,p[1]+ny*s,z),face=(s,color)=>polygon(ctx,[at(a,s,0),at(b,s,0),at(b,s,h),at(a,s,h)],color);
  if(bank){
    face(-1,'#74614b');face(1,'#a88a63');
    polygon(ctx,[at(a,-1,h),at(b,-1,h),at(b,1,h),at(a,1,h)],'#b9a077');
    return;
  }
  if(masonry==='rampart'){
    face(-1,'#513728');face(1,'#8d6541');
    const n=Math.ceil(len*6);
    for(let i=0;i<n;i++){
      const p=[a[0]+dx*(i+.5)/n,a[1]+dy*(i+.5)/n];
      line(ctx,[at(p,0,0),at(p,0,h+2)],i%2?'#785132':'#a57951',3);
    }
    return;
  }
  const front=nx+ny>0?1:-1;face(-front,WALL.dark);face(front,WALL.light);
  masonryFace(ctx,(u,z)=>at([a[0]+dx*u,a[1]+dy*u],front,z),h,masonry,Math.round(a[0]*7+a[1]*13));
  polygon(ctx,[at(a,-1,h),at(b,-1,h),at(b,1,h),at(a,1,h)],WALL.top);
  for(let k=0;k<2;k++){const u=(k+.25)/2,v=u+.22,p=[a[0]+dx*u,a[1]+dy*u],q=[a[0]+dx*v,a[1]+dy*v];polygon(ctx,[at(p,front,h),at(q,front,h),at(q,front,h+4),at(p,front,h+4)],WALL.light);}
}
function wallTower(ctx,{x,y,masonry='ashlar',relief=false}) {
  shadow(ctx,x-.17,y-.17,.34,.34,30);box(ctx,x-.17,y-.17,.34,.34,27,WALL);
  masonryFace(ctx,(u,z)=>P(x-.17+u*.34,y+.17,z),27,masonry,Math.round(x*11+y*5));
  // Minerva in relief, helmeted, with her shield, on the face of the tower.
  if(relief){const p=P(x,y+.17,18);polygon(ctx,[{x:p.x-6,y:p.y-8},{x:p.x+2,y:p.y-4},{x:p.x+2,y:p.y+6},{x:p.x-6,y:p.y+2}],'#efe3c2','#8d7a55',.8);ellipse(ctx,p.x-2,p.y-4,1.6,2,'#a9946a');line(ctx,[{x:p.x-2,y:p.y-2},{x:p.x-2,y:p.y+3}],'#8d7a55',1);ellipse(ctx,p.x,p.y+1,1.8,2.2,'#b59f73');}
  for(const [ox,oy] of [[-.17,-.17],[.07,-.17],[-.17,.07],[.07,.07]])box(ctx,x+ox,y+oy,.1,.1,4,WALL,27);
}
const DECOR={tree:(ctx,i)=>{const height=43*i.size;if(i.species>=TREE.palm&&drawIllustratedTree(ctx,P(i.x,i.y),i.species,height))return;return i.species===TREE.cypress||i.species===TREE.fir?cypress(ctx,i.x,i.y,i.size):olive(ctx,i.x,i.y,i.size,[5,0,1,3][i.species]??3);},olive:(ctx,i)=>olive(ctx,i.x,i.y,i.size,i.seed),cypress:(ctx,i)=>cypress(ctx,i.x,i.y,i.size),rock:(ctx,i)=>rock(ctx,i.x,i.y,i.size),shrub:(ctx,i)=>shrub(ctx,i.x,i.y,i.size),hortus:(ctx,i)=>field(ctx,i.tile,i.season,'garden'),wall:wallRun,tower:wallTower,gate:wallGate};

export class Renderer {
  constructor(canvas,{onSelect=()=>{},onHover=()=>{}}={}) {
    this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});
    if(!this.ctx)throw new Error('Canvas 2D is required.');
    this.onSelect=onSelect;this.onHover=onHover;this.world=null;this.overlay='none';this.tool=null;
    this.selected=null;this.hovered=null;this.camera={x:0,y:0,zoom:1};this.reducedMotion=false;
    this.width=0;this.height=0;this.dpr=1;this.scene=null;this.overviewVersion=null;this.painting=null;this.unfinished=false;this.restUntil=0;this.waterPath=null;this.destroyed=false;
    this.dirty=true;this.pointer=null;this.wasDragged=false;this.listeners=[];
    this.greek=new Set();this.roads=[];this.walkers=new Float64Array();this.waterTiles=[];this.worksites=[];this.gangs=[];this.sites=[];this.forum=null;this.gate=null;this.startTime=null;
    this.originalTouchAction=canvas.style.touchAction;canvas.style.touchAction='none';
    loadCanvasArt(()=>{if(!this.destroyed&&this.world?.map){this.rebuildScene();this.dirty=true;}});
    const listen=(type,fn,options)=>{canvas.addEventListener(type,fn,options);this.listeners.push([type,fn,options]);};
    const local=e=>{const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};};
    listen('pointerdown',e=>{
      if(e.button!==0)return;
      const p=local(e);this.pointer={id:e.pointerId,start:p,last:p,cam:{...this.camera}};this.wasDragged=false;
      canvas.setPointerCapture?.(e.pointerId);canvas.style.cursor='grabbing';
    });
    listen('pointermove',e=>{
      const p=local(e);
      if(this.pointer&&this.pointer.id===e.pointerId) {
        const dx=p.x-this.pointer.start.x,dy=p.y-this.pointer.start.y;
        if(Math.hypot(dx,dy)>5)this.wasDragged=true;
        if(this.wasDragged){this.camera.x=this.pointer.cam.x+dx;this.camera.y=this.pointer.cam.y+dy;this.dirty=true;}
        this.pointer.last=p;
      }
      if(!this.wasDragged)this.updateHover(p);
    });
    const end=e=>{
      if(!this.pointer||this.pointer.id!==e.pointerId)return;
      if(!this.photoMode&&e.type==='pointerup'&&!this.wasDragged) {
        const p=local(e),id=pickTile(p.x,p.y,this.world?.map,this.camera);
        this.setSelected(id);this.onSelect(id);
      }
      if(canvas.hasPointerCapture?.(e.pointerId))canvas.releasePointerCapture(e.pointerId);
      this.pointer=null;this.wasDragged=false;canvas.style.cursor=this.tool?'crosshair':'grab';
    };
    listen('pointerup',end);listen('pointercancel',end);
    listen('pointerleave',()=>{if(!this.pointer&&this.hovered!==null){this.hovered=null;this.onHover(null);this.dirty=true;}});
    listen('wheel',e=>{e.preventDefault();const p=local(e),delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?this.height:1);this.zoomAt(Math.exp(-clamp(delta,-150,150)*.0018),p);},{passive:false});
    this.resizeObserver=typeof ResizeObserver!=='undefined'?new ResizeObserver(()=>this.resize()):null;
    this.resizeObserver?.observe(canvas);
    this.windowResize=()=>this.resize();window.addEventListener('resize',this.windowResize);
    canvas.style.cursor='grab';this.resize();
    const frame=time=>{
      if(this.destroyed)return;
      if(this.startTime===null)this.startTime=time;
      if(this.dirty||(!this.reducedMotion&&this.world))this.draw(this.reducedMotion?0:(time-this.startTime)/1000);
      this.raf=requestAnimationFrame(frame);
    };
    this.raf=requestAnimationFrame(frame);
  }
  resize() {
    const rect=this.canvas.getBoundingClientRect(),width=Math.max(1,rect.width),height=Math.max(1,rect.height),dpr=pixelDensity(width,height,globalThis.devicePixelRatio,'map');
    if(width===this.width&&height===this.height&&dpr===this.dpr)return;
    const oldW=this.width,oldH=this.height;
    this.width=width;this.height=height;this.dpr=dpr;
    this.canvas.width=Math.round(width*dpr);this.canvas.height=Math.round(height*dpr);
    if(this.world) {
      if(!oldW||!oldH)this.resetCamera();
      else {this.camera.x+=(width-oldW)/2;this.camera.y+=(height-oldH)/2;}
    }
    this.dirty=true;
  }
  setWorld(world) {
    const first=!this.world||this.world.map.width!==world?.map?.width||this.world.map.height!==world?.map?.height;
    // Another campaign shares nothing with the pictures kept of the last one.
    if(this.world!==world){this.overviewVersion=null;this.painting=null;this.detailKey=null;this.restUntil=0;}
    this.world=world;
    this.relay=signals(world).length?network(world):null;
    if(!world?.map){this.scene=null;this.dirty=true;return;}
    // Repaint the static scene only when what it depicts has changed.
    const signature=sceneSignature(world,this.definitions);
    if(!this.scene||this.signature!==signature){this.rebuildScene();this.signature=signature;}
    if(first)this.resetCamera();this.dirty=true;
  }
  setOverlay(name) {
    this.customOverlay=null;
    this.overlay=['none','ownership','food','access','resources','density'].includes(name)?name:'none';this.dirty=true;
  }
  setCustomOverlay(cells) {
    if(cells===null){this.customOverlay=null;this.dirty=true;return;}
    if(!Array.isArray(cells)||cells.length>16384||cells.some(c=>!Number.isSafeInteger(c.id)||!/^#[a-fA-F0-9]{6}$/.test(c.color)))throw new Error('Invalid extension overlay');
    this.customOverlay=cells.map(c=>({id:c.id,color:c.color}));this.dirty=true;
  }
  /** Parcels from the top of the picture to the bottom, as the other renderer counts them. */
  get span() {return this.height/(36*this.camera.zoom);}
  getViewContext() {const p=unproject(this.width/2,this.height/2,this.camera);return {center:{x:p.x,z:p.y},span:this.span,right:{x:Math.SQRT1_2,z:-Math.SQRT1_2},mapWidth:this.world?.map.width||0,mapHeight:this.world?.map.height||0};}
  setPlanPreview(cells) {if(cells!==null&&(!Array.isArray(cells)||cells.length>256||cells.some(c=>!Number.isSafeInteger(c.id)||c.id<0||typeof c.valid!=='boolean')))throw new Error('Invalid plan preview');this.planPreview=cells===null?null:cells.map(({id,valid})=>({id,valid}));this.dirty=true;}
  /** The client's own ruling on a parcel for the work in hand. */
  setPlacementTest(test) {this.placementTest=test;}
  setTool(type) {this.tool=type??null;this.canvas.style.cursor=this.tool?'crosshair':'grab';this.dirty=true;}
  setDefinitions(definitions){this.definitions=definitions;this.signature=null;this.dirty=true;}
  setSelected(id) {this.selected=id??null;this.dirty=true;}
  setReducedMotion(value) {this.reducedMotion=Boolean(value);this.dirty=true;}
  screenForTile(id) {return tileScreen(id,this.world?.map,this.camera);}
  screenForPoint(x,z) {return this.world?.map?project(x,z,this.camera):null;}
  focusPoint(x,z,span) {if(span<=10&&this.camera.zoom<1.6)this.zoomBy(1.6/this.camera.zoom);const p=this.screenForPoint(x,z);if(!p)return false;this.camera.x+=this.width*.5-p.x;this.camera.y+=this.height*.5-p.y;this.dirty=true;return true;}
  resetCamera() {
    if(!this.world)return;
    const {width:w,height:h}=this.world.map;
    // The whole of the town's land.
    this.camera=initialCamera(this.width,this.height,w,h);
    this.dirty=true;
  }
  /** The forum in the middle, close enough to read roofs and people. */
  focusCivic() {
    if(!this.world)return;
    const {center}=civicFrame(this.world.map,this.width,this.height,this.definitions),zoom=Math.max(.62,Math.min(1.05,Math.min(this.width,this.height)/900)),p=project(center.x,center.z,{x:0,y:0,zoom});
    this.camera={zoom,x:this.width*.5-p.x,y:this.height*.5-p.y};this.dirty=true;
  }
  arrive() {this.focusCivic();}
  zoomAt(factor,anchor) {
    if(!Number.isFinite(factor)||factor<=0)return;
    if(factor<1&&this.camera.zoom<=.20001&&this.crossScale?.())return;
    zoomCamera(this.camera,anchor,factor);this.dirty=true;
  }
  zoomBy(factor) {this.zoomAt(factor,{x:this.width*.5,y:this.height*.5});}
  updateHover(p) {
    const id=pickTile(p.x,p.y,this.world?.map,this.camera);
    if(id!==this.hovered){this.hovered=id;this.onHover(id);this.dirty=true;}
  }
  rebuildScene() {
    const map=this.world.map;
    this.scene??=document.createElement('canvas');
    this.sceneOffset={x:-map.height*36-90,y:-100};
    // Browsers refuse canvases wider than 8192 px or much over 24 megapixels: large maps paint at a lower scale,
    // and the view in front of the camera is repainted sharp once it comes to rest (see paintDetail).
    const sceneWidth=(map.width+map.height)*36+180,sceneHeight=(map.width+map.height)*18+210;
    this.sceneScale=Math.min(2,this.dpr||1,8192/sceneWidth,Math.sqrt(24e6/(sceneWidth*sceneHeight)));
    this.sceneSize=[Math.ceil(sceneWidth*this.sceneScale),Math.ceil(sceneHeight*this.sceneScale)];
    this.waterPath=waterContours(map);
    Object.assign(this,countryScene(map,this.definitions));
    this.standing=housingStanding(map,this.definitions);
    this.items=decorations(map,biomeOf(this.world),Math.floor((this.world.day||0)/90)%4,townMask(map));this.greek=greekTemples(this.world);
    for(const t of map.tiles)if(t.building)this.items.push({depth:t.x+t.y+(this.definitions?.[t.building.type]?.footprint===2?3.05:1.05),kind:'building',tile:t,x:t.x,y:t.y});
    const scenario=this.world.options?.scenario;
    if(scenario){
      const policy=defencesOf(this.world),{style}=policy;
      let relief=reliefTower(this.world);
      for(const p of wallPieces(map,policy)){
        this.items.push({...p,masonry:style.stuff==='polygon'?'polygonal':style.masonry,bank:bankAt(style,p.turn),relief:p.kind==='tower'&&relief,depth:p.x+p.y+(p.kind==='tower'?.1:.05)});
        if(p.kind==='tower')relief=false;
      }
    }
    this.items.sort((a,b)=>a.depth-b.depth||a.x-b.x);
    // When zoomed in, only the detail canvas is visible. Defer the full
    // map raster until a pan or zoom actually requests that backing image.
    this.sceneVersion=(this.sceneVersion??0)+1;
  }
  /** Paints the static landscape and its buildings, a slice at a time; `seen` limits the work to the parcels in front of the camera. */
  *scenery(ctx,seen=null) {
    const map=this.world.map,near=seen??(()=>true);
    ctx.lineJoin='round';ctx.lineCap='round';
    // A soft landscape edge dissolves the map into the parchment surround.
    ctx.save();ctx.shadowColor='rgba(88,92,55,.14)';ctx.shadowBlur=30;ctx.shadowOffsetY=8;
    parcel(ctx,0,0,map.width,map.height,'#a5ad77');ctx.restore();
    yield* ground(ctx,map,this.world.day,near,this.world);
    water(ctx,map,this.waterPath,near);yield;drawRoads(ctx,map,near,pavedStreets(this.world));yield;
    // Winter snow on a mountain town: drifts on open ground, thinner on streets and yards.
    const snow=snowDepth(this.world);
    if(snow)for(const t of map.tiles)if(t.terrain!=='water'&&near(t)){const k=snow*(.45+.5*noise(t.id,77))*(t.road?.4:1);if(k>.2)parcel(ctx,t.x,t.y,1,1,`rgba(244,246,250,${Math.min(.85,k).toFixed(2)})`);}
    let painted=0;
    for(const item of this.items) {
      // A house may burn down between two slices.
      if(!near(item.kind==='building'?item.tile:item)||item.kind==='building'&&!item.tile.building)continue;
      if(++painted%SLICE===0)yield;
      if(item.kind==='building'){
        const t=item.tile,visual=this.definitions?.[t.building.type]?.visual;
        if(visual==='annex')continue;
        WEAR=t.building.progress===100&&t.building.condition!==0?wearStage(this.world,t,visual||t.building.type):1;
        if(this.definitions?.[t.building.type]?.footprint===2){const o=P(t.x,t.y);ctx.save();ctx.translate(o.x,o.y);ctx.scale(2,2);ctx.translate(-o.x,-o.y);drawBuilding(ctx,{...t,building:{...t.building,type:visual}});ctx.restore();}
        else if((visual||t.building.type)==='forum')drawBuilding(ctx,{...t,plan:squareOf(this.world),building:{...t.building,type:'forum'}});
        else if(this.greek.has(t.id))drawBuilding(ctx,{...t,greek:true});
        else drawBuilding(ctx,visual||t.building.type==='housing'?{...t,standing:this.standing.get(t.id),geography:this.world.geography,startYearBCE:this.world.startYearBCE,camp:this.world.geography?.placeId==='carthage'&&[122,44].includes(this.world.startYearBCE)&&this.world.day<3600,shopfront:!!map.tiles[(t.y+1)*map.width+t.x]?.road&&t.y+1<map.height,joinEast:t.x+1<map.width&&map.tiles[t.id+1].building?.type==='housing'&&map.tiles[t.id+1].building.progress===100&&this.standing.get(t.id+1)!=='hut',building:visual?{...t.building,type:visual}:t.building}:t);
        WEAR=1;
      }
      else DECOR[item.kind](ctx,item);
    }
    // Fringe vegetation and dry grasses break the perfectly straight outer edge.
    for(const t of map.tiles)if((t.x===0||t.y===0||t.x===map.width-1||t.y===map.height-1)&&t.terrain!=='water'&&near(t)) {
      const q=P(t.x+.5,t.y+.5);
      for(let j=0;j<4;j++){const a=noise(t.id,j)*TAU,r=14+noise(t.id,j+19)*12;ellipse(ctx,q.x+Math.cos(a)*r,q.y+Math.sin(a)*r*.4,3,1,'rgba(167,172,116,.38)');}
    }
  }
  /**
   * The sharp view. The whole-map canvas is capped in size, so on large maps or close zooms it is drawn magnified
   * and soft. Once the camera rests, the parcels in front of it are painted again at screen resolution.
   */
  paintDetail() {
    const {camera:c,dpr,width:w,height:h}=this,margin=170;
    const x0=-c.x/c.zoom-margin,x1=(w-c.x)/c.zoom+margin,y0=-c.y/c.zoom-margin,y1=(h-c.y)/c.zoom+margin;
    const canvas=this.detail??(this.detail=document.createElement('canvas'));
    if(canvas.width!==this.canvas.width||canvas.height!==this.canvas.height){canvas.width=this.canvas.width;canvas.height=this.canvas.height;}
    const ctx=canvas.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(dpr*c.zoom,0,0,dpr*c.zoom,dpr*c.x,dpr*c.y);
    const drawing=this.scenery(ctx,t=>{const q=P(t.x+.5,t.y+.5);return q.x>x0&&q.x<x1&&q.y>y0&&q.y<y1;});while(!drawing.next().done);
    this.detailKey=this.viewKey();this.detailVersion=this.sceneVersion;
  }
  /** Paints the whole map, as large as browsers allow, beside the last painting of it, for at most `budget` ms; the finished one takes its place. */
  paintOverview(budget=Infinity) {
    // One that was begun is finished even when the town has changed again: a busy town would never see the end of it otherwise.
    if(this.painting?.scale!==this.sceneScale){
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),scale=this.sceneScale;
      [canvas.width,canvas.height]=this.sceneSize;ctx.scale(scale,scale);ctx.translate(-this.sceneOffset.x,-this.sceneOffset.y);
      this.painting={canvas,scale,version:this.sceneVersion,work:this.scenery(ctx)};
    }
    const p=this.painting,end=performance.now()+budget;
    while(!p.work.next().done)if(performance.now()>=end)return;
    // The old one gives its memory back at once: on a large map it holds almost a hundred megabytes.
    this.scene.width=this.scene.height=0;this.painting=null;this.scene=p.canvas;this.overviewScale=p.scale;this.overviewVersion=p.version;
  }
  /** While time runs, painting takes at most a ninth of it: what changes meanwhile is shown together, a moment later. */
  repaint(paint) {
    const start=performance.now();if(!this.reducedMotion&&start<this.restUntil)return;
    paint.call(this);const now=performance.now();this.restUntil=now+(now-start)*8;
  }
  viewKey() {const c=this.camera;return `${c.x}|${c.y}|${c.zoom}|${this.width}|${this.height}|${this.dpr}`;}
  /** Draws the landscape: the sharp view when it matches the camera, otherwise the whole-map canvas while a sharp one is prepared. */
  drawLandscape(ctx) {
    this.unfinished=false;
    const c=this.camera,key=this.viewKey(),close=c.zoom*this.dpr>this.sceneScale*1.12;
    if(close) {
      if(this.detailKey===key&&this.detailVersion!==this.sceneVersion)this.repaint(this.paintDetail);
      if(this.detailKey===key){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(this.detail,0,0);ctx.restore();return;}
      if(this.detailPending!==key){this.detailPending=key;clearTimeout(this.detailTimer);this.detailTimer=setTimeout(()=>{if(this.destroyed||!this.world?.map||this.viewKey()!==key)return;this.paintDetail();this.dirty=true;},110);}
    }
    // Close by, it only stands in while the view moves: the last painting will do.
    if(this.overviewVersion===null)this.paintOverview();else if(!close&&this.overviewVersion!==this.sceneVersion){this.paintOverview(FRAME_SHARE);this.unfinished=this.overviewVersion!==this.sceneVersion;}
    ctx.drawImage(this.scene,this.sceneOffset.x,this.sceneOffset.y,this.scene.width/this.overviewScale,this.scene.height/this.overviewScale);
  }
  draw(time=0) {
    const ctx=this.ctx,{width:w,height:h,dpr}=this;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    const paper=ctx.createRadialGradient(w*.46,h*.4,30,w*.5,h*.5,Math.max(w,h)*.8);
    paper.addColorStop(0,'#ede8d2');paper.addColorStop(.7,'#e2dfc7');paper.addColorStop(1,'#cfceb5');ctx.fillStyle=paper;ctx.fillRect(0,0,w,h);
    if(!this.scene||!this.world){this.dirty=false;return;}
    ctx.save();ctx.translate(this.camera.x,this.camera.y);ctx.scale(this.camera.zoom,this.camera.zoom);
    this.drawLandscape(ctx);
    this.drawAmbient(ctx,time);
    if(this.overlay!=='none')this.drawOverlay(ctx);
    if(this.customOverlay){ctx.save();ctx.globalAlpha=.48;for(const cell of this.customOverlay){const tile=this.world.map.tiles[cell.id];if(tile)parcel(ctx,tile.x,tile.y,1,1,cell.color);}ctx.restore();}
    if(this.planPreview){ctx.save();for(const c of this.planPreview){const t=this.world.map.tiles[c.id];if(t)parcel(ctx,t.x+.06,t.y+.06,.88,.88,c.valid?'rgba(91,207,140,.55)':'rgba(225,91,67,.6)');}ctx.restore();}
    this.drawSelection(ctx);ctx.restore();
    // Restrained warm paper grain, generated once in screen space; no assets.
    ctx.globalAlpha=.045;
    for(let i=0;i<120;i++){ctx.fillStyle=i%2?'#766d46':'#fff9d8';ctx.fillRect(noise(i,88)*w,noise(i,93)*h,1,1);}
    ctx.globalAlpha=1;this.dirty=this.unfinished;
  }
  drawAmbient(ctx,time) {
    const animated=!this.reducedMotion,t=animated?time:0;
    // Water highlights drift along the river, clipped to the organic contour.
    ctx.save();ctx.clip(this.waterPath);
    for(let i=0;i<this.waterTiles.length;i+=2) {
      const tile=this.waterTiles[i],phase=(t*.15+noise(tile.id,1))%1;
      const p=P(tile.x+.15+noise(tile.id,13)*.65,tile.y+phase);
      const alpha=.12+Math.sin(phase*Math.PI)*.20;
      line(ctx,[{x:p.x-6,y:p.y},{x:p.x+6,y:p.y-1.3}],`rgba(215,234,205,${alpha})`,.8);
    }
    ctx.restore();
    // Road-bound inhabitants are interpolated only between connected road tiles.
    const frame=roadFrame(this.walkers,t),{tiles,width}=this.world.map;
    const built=(x,y)=>x<width&&!!tiles[y*width+x]?.building;
    for(let k=0;k<frame.length;k+=7) {
      const i=frame[k],x=frame[k+1],y=frame[k+2];
      if(built(x+1,y+1)||(built(x+1,y)&&built(x,y+1)))continue;
      const p={x:frame[k+3],y:frame[k+4]},bob=animated?Math.sin(t*5+i)*.35:0;
      if(i%9===0){this.drawCart(ctx,p,i);continue;}
      person(ctx,{x:p.x,y:p.y+bob*.3},{tunic:TUNICS[i%TUNICS.length],step:animated?t*6+i:i,long:i%3===1,hat:i%4===0,carry:i%5===2?'jar':i%7===3?'basket':null});
    }
    this.drawCountry(ctx,t,animated);
    // Smoke over the hearths: translucent disks rise and disperse, never affect the sim.
    for(let i=0;i<this.worksites.length;i++) {
      const tile=this.worksites[i];if(i%3&&tile.building.type!=='smithy')continue;
      const p=P(tile.x+.72,tile.y+.27,tile.building.type==='smithy'?42:34);
      for(let j=0;j<4;j++) {
        const f=((t*.12+j*.24+noise(tile.id,2))%1),drift=Math.sin(f*3+i)*4;
        ellipse(ctx,p.x+f*8+drift,p.y-f*29,2+f*5,1.8+f*3,`rgba(222,214,187,${(1-f)*.17})`);
      }
    }
    // A few birds, kept over the river rather than crossing the interface.
    if(this.waterTiles.length&&animated)for(let i=0;i<3;i++) {
      const tile=this.waterTiles[Math.floor(noise(i,71)*this.waterTiles.length)],p=P(tile.x+.5+Math.sin(t*.10+i)*.6,tile.y+.5,50+i*12),wing=Math.sin(t*3+i)*1.8;
      line(ctx,[{x:p.x-4,y:p.y-wing},{x:p.x,y:p.y+1},{x:p.x+4,y:p.y-wing}],'rgba(78,94,76,.55)',.9);
    }
    this.drawMilitary(ctx,t);
    for(const site of this.relay?.posts??[]){
      if(site.building&&site.building.type!=='tower')continue;
      const p=P(site.x+.5,site.y+.5,site.building?54:0);
      ctx.save();ctx.translate(p.x,p.y);
      if(!site.building)for(const d of [-1,1]){
        line(ctx,[{x:d*6,y:0},{x:d*5,y:-19}],'#513322',2.4);
        line(ctx,[{x:d*6,y:-1},{x:-d*5,y:-16}],'#845232',1.8);
      }
      ctx.fillStyle='#55321d';ctx.fillRect(-8,-20,16,5);
      if(this.relay.live.includes(site)){
        const glow=ctx.createRadialGradient(0,-24,0,0,-24,25);
        glow.addColorStop(0,'#ffb231ef');glow.addColorStop(1,'#ff951600');ctx.fillStyle=glow;ctx.fillRect(-25,-49,50,50);
        for(let i=0;i<5;i++)polygon(ctx,[{x:i*2-6,y:-20},{x:i*2-3+Math.sin(t*7+i)*3,y:-31+Math.sin(t*9+i)*4},{x:i*2,y:-20}],i%2?'#ffeb79':'#eb5916');
      }
      ctx.restore();
    }
  }
  /**
   * The country at work and the town's errands. Gangs in the ploughland by the season (hoeing in spring and winter, reaping
   * in summer, ox teams and sowers in autumn); men and a pack mule between the forum and each building site; a mounted
   * messenger on the road while an errand is leaving or coming home.
   */
  drawCountry(ctx,t,animated) {
    this.travelPins ??= []; this.travelPins.length = 0;
    const season=Math.floor((this.world.day||0)/90)%4,carry=['hoe','sickle','basket','hoe'][season];
    const actors=this.gangs;
    let row=0;
    for(let i=0,k=0;k<actors.length;i++,k+=3) {
      if(animated&&i%GANG===0)row=Math.sin(t*.05+i/GANG)*.3;
      const along=actors[k+2],x=actors[k]+(along?row:0),y=actors[k+1]+(along?0:row),p=P(x,y);
      if(season===2&&i%GANG===0){beast(ctx,{x:p.x+9,y:p.y-2},{ox:true,hide:'#c8b08a',step:animated?t*3+i:0});beast(ctx,{x:p.x+6,y:p.y+1},{ox:true,hide:'#a98a62',step:animated?t*3+i+1:0});line(ctx,[{x:p.x+1,y:p.y-4},{x:p.x+8,y:p.y-5}],'#7b6142',1.2);line(ctx,[{x:p.x+1,y:p.y-4},{x:p.x-1,y:p.y}],'#5c6266',1.4);person(ctx,{x:p.x-3,y:p.y},{tunic:'#d2bb84',step:animated?t*5+i:0,hat:true});}
      else person(ctx,p,{tunic:TUNICS[(i+2)%TUNICS.length],stoop:season===2?.1:animated?.45+Math.sin(t*2.4+i)*.4:.5,carry,hat:i%2===0,long:i%GANG===3});
    }
    if(this.distribution){
      const {x,z}=this.distribution,p=P(x,z);
      beast(ctx,p,{pack:true,step:animated?t*6:0});
      person(ctx,{x:p.x-9,y:p.y},{tunic:'#a5483a',step:animated?t*6:0,carry:'basket'});
    }
    if(!this.forum)return;
    // East–west first, then north–south: the way the street grid runs.
    const along=(from,to,k)=>{const dx=to.x-from.x,dy=to.y-from.y,d=k*(Math.abs(dx)+Math.abs(dy)),onX=d<Math.abs(dx);return P(from.x+.5+(onX?Math.sign(dx)*d:dx),from.y+.5+(onX?0:Math.sign(dy)*(d-Math.abs(dx))));};
    for(const [n,site] of this.sites.entries())for(let i=0;i<3;i++){
      const f=animated?((t*.022+i*.31+n*.17)%2+2)%2:.5+i*.2,p=along(this.forum,site,f<=1?f:2-f);
      if(i===1){beast(ctx,p,{pack:true,step:animated?t*6+i:0});person(ctx,{x:p.x-8,y:p.y+1},{tunic:'#d2bb84',step:animated?t*6+n:0});}
      else person(ctx,p,{tunic:i?'#c9b98a':'#b66f4d',step:animated?t*6+i+n:0,carry:i?'pole':'basket'});
    }
    // The year's hauling: sheaves carted in from the fields to the granary in summer, grapes to the press at the vintage.
    {const season=Math.floor((this.world?.day||0)/90)%4,to=season===1?this.stores?.granary:season===2?this.stores?.winepress:null;
     if(to&&this.gate)for(let i=0;i<2;i++){const f=animated?((t*.025+i*.5)%1+1)%1:.3+i*.4,p=along(this.gate,to,f);beast(ctx,p,{pack:true,hide:season===1?'#a58a5c':'#8f7355',step:animated?t*6+i:0});
      const q={x:p.x,y:p.y-6};ellipse(ctx,q.x,q.y,5,3,season===1?'#e1c46c':'#6b3f63');person(ctx,{x:p.x-8,y:p.y+1},{tunic:'#d2bb84',step:animated?t*6+i:0});}}
    // A festal day of the town's year (the host sets `festival`): garlands on the temples, and a procession in white
    // leading a garlanded ox from the forum to the altar, the pompa before a sacrifice.
    if(this.festival)for(const [n,site] of (this.temples??[]).entries()){
      for(const k of [0,1,2]){const a=P(site.x+.18+k*.22,site.y+.92,20),b=P(site.x+.4+k*.22,site.y+.92,20);ctx.strokeStyle='#4f7a3a';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo((a.x+b.x)/2,(a.y+b.y)/2+7,b.x,b.y);ctx.stroke();ctx.fillStyle='#b8402f';ctx.beginPath();ctx.arc((a.x+b.x)/2,(a.y+b.y)/2+3.5,1.6,0,7);ctx.fill();}
      if(!this.forum)continue;
      const f=animated?((t*.018+n*.29)%1+1)%1:.5;
      for(let j=0;j<6;j++){const p=along(this.forum,site,Math.max(0,Math.min(1,f-j*.035)));if(j===2)beast(ctx,p,{hide:'#efe6d2',ox:true,step:animated?t*5+j:0});else person(ctx,p,{tunic:'#f4efe2',step:animated?t*5+j:0,carry:j===0?'pole':null});}
    }
    // The town's travellers on the road out while they leave and come home (the host sets `travellers`, travellers.js):
    // messengers, pack trains, the levy in file, voters walking to the comitia, funerals and weddings.
    const edge=this.gate;
    if(edge)for(const [i,v] of (this.travellers??[]).filter(v=>v.mode==='road').slice(0,4).entries()){
      const f=roadFraction(v,this.dayFraction),file=['soldiers','voters','funeral','wedding'].includes(v.kind)?Math.min(8,Math.max(1,Math.ceil(v.count/6))):v.kind==='envoy'?1:2;
      for(let j=0;j<file;j++){
        const p=along(this.forum,edge,Math.max(0,Math.min(1,f+(v.out?-1:1)*j*.03)));
        if(!j)this.travelPins.push({trip:v,point:p});
        if(v.kind==='envoy'){beast(ctx,p,{hide:'#8f7355',step:animated?t*8+i:0});person(ctx,{x:p.x-.5,y:p.y-5.4},{tunic:'#a5483a',s:1.3});}
        else if(v.kind==='caravan'||v.kind==='cargo'){beast(ctx,p,{pack:true,step:animated?t*7+j:0});if(!j)person(ctx,{x:p.x-8,y:p.y+1},{tunic:'#d2bb84',step:animated?t*7:0});}
        else person(ctx,p,{tunic:v.kind==='soldiers'?'#a5483a':v.kind==='funeral'?(j%4?'#3b332c':'#efe9da'):v.kind==='wedding'?(j===1?'#d9a441':'#efe4c8'):'#efe9da',step:animated?t*6+j:0,carry:v.kind==='soldiers'?'pole':null,long:v.kind!=='soldiers'});
      }
    }
  }
  /** Sentries, the levy, the enemy and what a raid leaves behind, as small figures on the plan. The host sets `military`
   * (military-picture.js): the painter itself imports nothing from the simulation. */
  drawMilitary(ctx,t) {
    const m=this.military;if(!m)return;
    // How each side is armed: the town's men with the oblong shield, crested helmet and spear; a band by its people.
    const ARMS={town:{tunic:['#a9553c'],shield:'#8f2f22',rim:'#d4a64a',crest:'#b8302a',oblong:true},italic:{tunic:['#8a6a48','#b89a58','#6c8b7b'],shield:'#9a7a4a',rim:'#5c4a32',crest:'#e8dcc0',oblong:true},
      gaul:{tunic:['#c9a27a','#7f9a6b','#c9a27a'],shield:'#4f6f8f',rim:'#c8c0a8',oblong:true,bare:true},iberian:{tunic:['#efe6d2','#e8dfc8'],shield:'#6b4a2c',rim:'#c9b07a',round:true},
      libyan:{tunic:['#e6dfcd','#d9cfb6','#d9b88f'],shield:'#8a6a4c',rim:'#4f3a2a',round:true},roman:{tunic:['#cbbfa6','#a58662'],shield:'#3f5a63',rim:'#d4a64a',crest:'#2a2620',oblong:true},
      pirate:{tunic:['#6c8b7b','#b08a4a','#7a4a34','#a5483a'],shield:'#5a4a3a',rim:'#9a8a6a',round:true},brigand:{tunic:['#7a5a3a','#8a7a5a','#6a5a40','#a08060'],shield:'#6a5a40',rim:'#4a3a2a',round:true}};
    ARMS.rustic=ARMS.brigand;
    const soldier=(x,z,arms,i,{face=1,step=0,thrust=0,fallen=false}={})=>{const p=P(x,z),tunic=arms.tunic[i%arms.tunic.length];
      if(fallen){ellipse(ctx,p.x,p.y+.5,7,2.2,'rgba(59,65,41,.25)');polygon(ctx,[{x:p.x-6,y:p.y-1},{x:p.x+3,y:p.y-2.2},{x:p.x+4,y:p.y+.8},{x:p.x-5,y:p.y+1.4}],tunic);ellipse(ctx,p.x+5.5,p.y-1,1.8,1.5,'#b28e65');ellipse(ctx,p.x-2,p.y+3,3.2,1.6,arms.shield);line(ctx,[{x:p.x-9,y:p.y+3.5},{x:p.x+5,y:p.y-4.5}],'#5c4a32',.8);return;}
      const lift=Math.abs(Math.sin(step))*1.4,lean=thrust*2.2*face;ellipse(ctx,p.x+2,p.y+1.2,4,1.5,'rgba(59,65,41,.24)');
      line(ctx,[{x:p.x-1,y:p.y-4},{x:p.x-1.6+Math.sin(step)*1.5,y:p.y-lift*.4}],'#6b5338',1.1);line(ctx,[{x:p.x+1,y:p.y-4},{x:p.x+1.6-Math.sin(step)*1.5,y:p.y-(1.4-lift)*.4}],'#6b5338',1.1);
      polygon(ctx,[{x:p.x-2.6+lean*.3,y:p.y-4},{x:p.x+2.6+lean*.3,y:p.y-4},{x:p.x+2+lean*.6,y:p.y-10},{x:p.x-2+lean*.6,y:p.y-10}],arms.bare?'#c9a27a':tunic);
      if(arms.bare)polygon(ctx,[{x:p.x-2.7+lean*.3,y:p.y-4},{x:p.x+2.7+lean*.3,y:p.y-4},{x:p.x+2.4+lean*.3,y:p.y-6},{x:p.x-2.4+lean*.3,y:p.y-6}],tunic);
      const hx=p.x+lean*.8,hy=p.y-12.2;ellipse(ctx,hx,hy,1.8,2,'#b28e65');
      if(arms.crest){ellipse(ctx,hx,hy-1,2,1.3,'#b08a4a');polygon(ctx,[{x:hx-.6,y:hy-2},{x:hx+.6,y:hy-2},{x:hx+.2,y:hy-5},{x:hx-1.8,y:hy-4}],arms.crest);}
      // Spear in the weapon hand, thrust forward in a fight; shield on the other arm, toward the enemy.
      const sx=p.x+face*3.2+lean,reach=thrust*5*face;line(ctx,[{x:sx-face*2,y:p.y-3},{x:sx+reach+face*3,y:p.y-15}],'#5c4a32',.9);polygon(ctx,[{x:sx+reach+face*3,y:p.y-15},{x:sx+reach+face*2.4,y:p.y-17.6},{x:sx+reach+face*3.8,y:p.y-15.8}],'#c8c0a8');
      const shx=p.x-face*.4+lean*.9;if(arms.round)ellipse(ctx,shx+face*2.2,p.y-7,3.1,3.3,arms.shield);else polygon(ctx,[{x:shx+face*.8,y:p.y-3},{x:shx+face*4.4,y:p.y-3.6},{x:shx+face*4.4,y:p.y-11.4},{x:shx+face*.8,y:p.y-11}],arms.shield);
      if(arms.round)ellipse(ctx,shx+face*2.2,p.y-7,.9,1,arms.rim);else line(ctx,[{x:shx+face*2.6,y:p.y-3.4},{x:shx+face*2.6,y:p.y-11.2}],arms.rim,.8);};
    const screenFace=dir=>{const a=P(0,0),b=P(dir.x,dir.z);return b.x>=a.x?1:-1;};
    // A body of men in ranks round an anchor, facing `dir` (sign +1 the band, −1 the town); in a fight each man presses forward and back on his own beat.
    const ranks=(at,dir,n,sign,arms,{fight=false,still=false,offset=0}={})=>{const wide=Math.ceil(n/2),face=screenFace(dir)*-sign;
      for(let i=0;i<n;i++){const col=i%wide-(wide-1)/2,beat=t*2.6+i*1.9+offset,press=fight?Math.max(0,Math.sin(beat))*.16:0,back=sign*(Math.floor(i/wide)*.3+.06-press),side=fight?Math.sin(t*1.3+i*2.7)*.05:0;
        soldier(at.x-dir.z*(col*.3+side)+dir.x*back,at.z+dir.x*(col*.3+side)+dir.z*back,arms,i,{face,step:still?0:t*7+i,thrust:fight?Math.max(0,Math.sin(beat)):0});}};
    // Men down on the field, lying where the lines met.
    const bodies=(at,dir,n,arms,seed)=>{for(let i=0;i<n;i++){const u=Math.sin(seed*13+i*7.1),v=Math.cos(seed*5+i*3.3);soldier(at.x+u*.45-dir.z*v*.35,at.z+v*.45+dir.x*u*.35,arms,i,{fallen:true});}};
    const blaze=tile=>{const g=this.world.map.tiles[tile],p=P(g.x+.5,g.y+.5,14);for(let j=0;j<4;j++){const f=(t*.5+j*.25)%1;ellipse(ctx,p.x+Math.sin(j*2.1+t)*5,p.y-f*16,4-f*2,6-f*3,`rgba(232,${120+j*20},48,${.7*(1-f)})`);ellipse(ctx,p.x+f*9,p.y-18-f*30,3+f*6,2.5+f*4,`rgba(70,62,54,${(1-f)*.3})`);}};
    const dust=(a,b)=>{for(let j=0;j<5;j++){const f=(t*.35+j*.2)%1,p=P((a.x+b.x)/2+Math.sin(j*2.3)*.5,(a.z+b.z)/2+Math.cos(j*1.7)*.5,4+f*14);ellipse(ctx,p.x+f*6,p.y,5+f*7,3+f*4,`rgba(196,176,138,${.35*(1-f)})`);}};
    const boat=(p,i)=>{polygon(ctx,[{x:p.x-12,y:p.y},{x:p.x+12,y:p.y},{x:p.x+8,y:p.y+4.5},{x:p.x-8,y:p.y+4.5}],'#4a3526');for(let k=-2;k<=2;k++)line(ctx,[{x:p.x+k*4,y:p.y+2},{x:p.x+k*4-2,y:p.y+7+Math.sin(t*4+k+i)*1.2}],'#3b2a1e',.8);polygon(ctx,[{x:p.x-1,y:p.y-1},{x:p.x+8,y:p.y-6},{x:p.x-1,y:p.y-16}],'#3b332c');};
    const town=ARMS.town;
    for(const g of m.guards){const k=Math.sin(t*.22+g.tile)*.5+.5;soldier(g.x+(g.ax-g.x)*k,g.z+(g.az-g.z)*k,town,g.tile,{face:Math.cos(t*.22+g.tile)>0?1:-1,step:t*5+g.tile});}
    if(m.drill)ranks({x:m.drill.x+Math.sin(t*.5)*.3,z:m.drill.z},{x:0,z:1},12,-1,town);
    const b=m.band,f=m.aftermath;
    if(b){const foe=ARMS[b.culture]??ARMS.italic,at={x:b.from.x+(b.to.x-b.from.x)*b.progress,z:b.from.z+(b.to.z-b.from.z)*b.progress},fight=b.phase==='fight'&&b.defenders>0;
      if(b.sea){const shore=b.phase==='fight';for(let i=0;i<Math.min(3,Math.ceil(b.count/8));i++)boat(P(at.x-b.dir.z*(i-1)*.9,at.z+b.dir.x*(i-1)*.9,Math.sin(t+i)*.6),i);
        if(shore&&!fight)ranks(b.to,b.dir,Math.min(12,b.count-b.fallen.foe),1,foe,{fight});}
      else if(!fight)ranks(at,b.dir,b.count-b.fallen.foe,1,foe,{fight,still:b.phase==='camp'||b.phase==='parley'});
      if(fight){
        const frame=battleScene(b,this.dayFraction);
        for(const u of frame.units){const sign=u.side==='town'?1:-1;
          soldier(u.x,u.z,sign===1?town:foe,u.i,{face:screenFace(b.dir)*sign*(u.power&&!u.retreat?1:-1),step:u.press*3,thrust:u.power?u.press:0});
        }
      }else if(b.defenders){const s=b.sortie,live=b.defenders-b.fallen.town;
        // On the march out the column strings along from the forum; then the men stand in line where they will meet the band.
        if(s&&s.progress<1)for(let i=0;i<live;i++){const k=Math.max(0,s.progress-i*.04),x=s.from.x+(b.meet.x-s.from.x)*k,z=s.from.z+(b.meet.z-s.from.z)*k;soldier(x+(i%2-.5)*.2,z+(i%2-.5)*.2,town,i,{face:screenFace({x:b.meet.x-s.from.x,z:b.meet.z-s.from.z}),step:t*7+i});}
        else ranks(b.meet,b.dir,live,-1,town,{fight,offset:Math.PI});}
      bodies(b.sea?b.to:{x:(b.meet.x+b.to.x)/2,z:(b.meet.z+b.to.z)/2},b.dir,b.fallen.foe,foe,b.id);bodies(b.meet,b.dir,b.fallen.town,town,b.id+7);
      if(fight)dust(b.meet,b.sea?b.meet:b.to);
    }
    if(f){const foe=ARMS[f.culture]??ARMS.italic;for(const tile of f.burning)blaze(tile);
      if(f.outcome==='repelled'&&!f.sea){ranks(f.meet,f.dir,8,-1,town,{still:true});bodies(f.to,f.dir,3,foe,f.event);const p=P(f.to.x,f.to.z);line(ctx,[{x:p.x,y:p.y},{x:p.x,y:p.y-16}],'#5c4a32',1.4);line(ctx,[{x:p.x-6,y:p.y-11},{x:p.x+6,y:p.y-11}],'#5c4a32',1.2);ellipse(ctx,p.x,p.y-17,2.6,2.2,'#b08a4a');ellipse(ctx,p.x+4,p.y-7,2.6,3,foe.shield);}
      else if(!f.sea){bodies(f.meet,f.dir,2,town,f.event);f.burning.forEach((tile,k)=>{const g=this.world.map.tiles[tile];for(let i=0;i<4;i++){const ang=i/4*Math.PI*2+k+t*.5;soldier(g.x+.5+Math.cos(ang)*.8,g.y+.5+Math.sin(ang)*.8,foe,i,{face:Math.sin(ang)>0?1:-1,step:t*7+i});}});}
    }
  }
  drawCart(ctx,p,seed) {
    ellipse(ctx,p.x+3,p.y+2,8,2.3,'rgba(58,67,41,.16)');
    polygon(ctx,[{x:p.x-5,y:p.y-3},{x:p.x+2,y:p.y-6},{x:p.x+7,y:p.y-3},{x:p.x,y:p.y}], '#b9985f');
    polygon(ctx,[{x:p.x-5,y:p.y-3},{x:p.x,y:p.y},{x:p.x,y:p.y-4},{x:p.x-5,y:p.y-7}],'#b19563');
    ellipse(ctx,p.x-2,p.y+1,2,2.5,'#706447');ellipse(ctx,p.x+5,p.y-1,2,2.5,'#706447');
    ellipse(ctx,p.x-2,p.y+1,.8,1,'#c6b079');
    for(let i=0;i<3;i++)ellipse(ctx,p.x-1+i*2,p.y-5,2,1.5,seed%2?'#ccbd85':'#d7c798');
    line(ctx,[{x:p.x+6,y:p.y-2},{x:p.x+12,y:p.y+1}],'#9e8554',1.2);
  }
  drawOverlay(ctx) {
    const map=this.world.map,mode=this.overlay;
    const colors={
      ownership:['rgba(92,151,166,.27)','rgba(208,141,74,.34)','rgba(162,128,190,.35)'],
      access:['rgba(91,166,147,.34)','rgba(212,183,90,.33)','rgba(168,100,83,.30)'],
      resources:['rgba(204,201,159,.14)','rgba(65,128,88,.43)','rgba(155,141,180,.43)','rgba(92,111,135,.43)','rgba(219,183,79,.40)'],
      density:['rgba(96,153,144,.18)','rgba(211,179,100,.36)','rgba(194,113,74,.48)']
    };
    if(mode==='food'){
      const f=foodShare(this.world),empty='rgba(204,201,159,.12)';
      colors.food=[empty,f===null?empty:`rgba(${Math.round(213-f*171)},${Math.round(94+f*33)},${Math.round(f*186)},.4)`];
    }
    const palette=colors[mode];if(!palette)return;
    const classes=layerClasses(map,mode,true);
    for(let i=0;i<map.tiles.length;i++){
      const tile=map.tiles[i];
      parcel(ctx,tile.x+.025,tile.y+.025,.95,.95,palette[classes[i]]);
    }
  }
  setPhotoMode(on) { this.photoMode=on;this.dirty=true; }
  drawPicture() { this.draw(this.reducedMotion?0:(performance.now()-this.startTime)/1000); }
  drawSelection(ctx) {
    if(this.photoMode)return;
    const map=this.world.map;
    for(const [id,selected] of [[this.selected,true],[this.hovered,false]]) {
      if(id===null||id===undefined)continue;
      const tile=map.tiles[id];if(!tile)continue;
      const {x,y}=tile,refused=!selected&&this.tool&&this.placementTest?.(id)===false,color=selected?'#fff1b8':refused?'#ed8066':this.tool?'#bfe59e':'#fff7d5';
      const width=(selected?2.1:1.25)/this.camera.zoom;
      parcel(ctx,x+.025,y+.025,.95,.95,selected?'rgba(255,233,160,.12)':'rgba(255,246,206,.10)',color,width);
      if(selected) {
        // Corner ticks remain legible at the overview scale.
        for(const [a,b,c] of [[[x+.025,y+.24],[x+.025,y+.025],[x+.24,y+.025]],[[x+.76,y+.975],[x+.975,y+.975],[x+.975,y+.76]]])line(ctx,[P(...a,1),P(...b,1),P(...c,1)],'#fff5cf',width*1.5);
      }
      if(!selected&&!refused&&this.tool&&this.tool!=='road'&&tile.terrain!=='water') {
        ctx.save();ctx.globalAlpha=.36;
        if(this.tool==='well')well(ctx,x,y);
        else if(this.tool==='temple')temple(ctx,x,y);
        else if(this.tool==='market')market(ctx,x,y);
        else if(this.tool==='granary')granary(ctx,x,y);
        else house(ctx,x+.16,y+.16,.68,.68,22,1);
        ctx.restore();
      }
    }
  }
  destroy() {
    if(this.destroyed)return;this.destroyed=true;cancelAnimationFrame(this.raf);clearTimeout(this.detailTimer);
    this.resizeObserver?.disconnect();window.removeEventListener('resize',this.windowResize);
    for(const [type,fn,options]of this.listeners)this.canvas.removeEventListener(type,fn,options);
    this.canvas.style.touchAction=this.originalTouchAction;this.canvas.style.cursor='';
    this.scene=null;this.world=null;this.listeners=[];
  }
}