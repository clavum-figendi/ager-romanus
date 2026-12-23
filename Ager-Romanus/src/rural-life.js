import {ruralWorkers} from './hinterland-detail.js';

/** The country's ground is foreshortened to 72 parts in 100. Draws what stands at (x, y) at its full height, with that point as its origin. */
export const FORESHORTENED=.72;
export function upright(c,x,y,draw){c.save();c.translate(x,y);c.scale(1,1/FORESHORTENED);draw();c.restore();}
/** Articulated figures are samples of the holding's recorded labour only. */
export function drawRuralWorkers(c,e,day,options={}){
 const workers=ruralWorkers(e,day,options);
 for(const p of workers){
  const {x,y,bend:b,arm:a,stride:s}=p;
  const line=(points,color='#6b5035',width=1.7)=>{c.beginPath();points.forEach(([u,v],i)=>i?c.lineTo(u,v):c.moveTo(u,v));c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke();};
  c.save();c.translate(0,y);c.scale(1,1/FORESHORTENED);c.translate(0,-y);if(p.mirror){c.translate(x*2,0);c.scale(-1,1);}c.fillStyle='#262c1b35';c.beginPath();c.ellipse(x+3,y+3,7,2.4,0,0,Math.PI*2);c.fill();
  line([[x-2,y-3],[x-3-s,y+3]],'#66513a',2);line([[x+2,y-3],[x+3+s,y+3]],'#66513a',2);
  c.fillStyle=p.tunic;c.beginPath();c.moveTo(x-4,y-2);c.lineTo(x+4,y-2);c.lineTo(x+3+b,y-13);c.lineTo(x-2+b,y-13);c.closePath();c.fill();
  c.fillStyle='#c2956d';c.beginPath();c.arc(x+b,y-17,3.2,0,Math.PI*2);c.fill();
  c.fillStyle='#674a34';c.beginPath();c.arc(x+b,y-18,3.3,Math.PI,0);c.fill();
  // Belt, fold highlights, ankle straps and the broad brim of a sun hat.
  line([[x-3+b*.5,y-8],[x+3+b*.5,y-8]],'#63452c',1.3);
  line([[x-2+b*.4,y-7],[x-3,y-3]],'#fff0cc80',1);
  line([[x-3-s,y+3],[x-s,y+3]],'#4d3924',1.5);
  line([[x+3+s,y+3],[x+5+s,y+3]],'#4d3924',1.5);
  if(p.tool==='sickle'||p.tool==='hoe'){
   c.fillStyle='#bd873d';c.beginPath();c.ellipse(x+b,y-19,5.3,1.3,.12,0,Math.PI*2);c.fill();
   c.fillStyle='#edd191';c.beginPath();c.ellipse(x+b,y-20,2.7,1.7,.12,0,Math.PI*2);c.fill();
  }
  const hand=[x+7+b,y-9+a];line([[x+b+2,y-11],[x+4+b,y-6],hand],'#c2956d',2.2);line([[x-2+b,y-11],[x-5,y-7+a]],'#c2956d',2);
  if(p.tool==='hoe'||p.tool==='plough'){line([[hand[0]-4,hand[1]-7],[hand[0]+7,hand[1]+10]],'#755c3c',1.7);line([[hand[0]+5,hand[1]+10],[hand[0]+11,hand[1]+9]],'#55574a',2.6);}
  else if(p.tool==='sickle'){c.beginPath();c.arc(hand[0]+1,hand[1]-2,4,-1.7,1.3);c.strokeStyle='#c8c4a4';c.lineWidth=1.8;c.stroke();}
  else if(p.tool==='flail'){line([hand,[hand[0]+a,hand[1]-15]],'#806541',2);line([[hand[0]+a,hand[1]-15],[hand[0]+9,hand[1]-10+a]],'#9a7c48',3);}
  else if(p.tool==='staff')line([[hand[0],y-23],[hand[0]+2,y+2]],'#6c593e',1.5);
  else {c.fillStyle='#b5955b';c.fillRect(hand[0]-1,hand[1],9,7);line([[hand[0],hand[1]],[hand[0]+3,hand[1]-3],[hand[0]+7,hand[1]]],'#715c37',1);line([[hand[0],hand[1]+3],[hand[0]+7,hand[1]+3]],'#80683f',1);}
  c.restore();
 }
 return workers;
}

/** A single icon for an actual load; planks, axle and wheels follow its leg. */
export function drawRuralCart(c,cargo,day,{reducedMotion=false}={}){
 if(!(cargo.quantity>0))return false;
 c.save();c.translate(cargo.x,cargo.y);c.scale(Math.cos(cargo.heading??0)<0?-1:1,1/FORESHORTENED);
 c.fillStyle='#252b2138';c.beginPath();c.ellipse(4,4,27,6,0,0,Math.PI*2);c.fill();
 c.strokeStyle='#705335';c.lineWidth=2;c.beginPath();c.moveTo(-20,-3);c.lineTo(-38,-6);c.moveTo(-20,-8);c.lineTo(-36,-12);c.stroke();
 c.fillStyle='#8c623b';c.fillRect(-21,-20,42,18);c.fillStyle='#bf9860';c.fillRect(-23,-21,46,4);
 for(let y=-15;y<-3;y+=5){c.beginPath();c.moveTo(-20,y);c.lineTo(20,y);c.strokeStyle='#d0ad73';c.lineWidth=1;c.stroke();}
 if(cargo.commodity==='manure'){
  c.fillStyle='#664933';c.beginPath();c.ellipse(0,-23,18,6,0,0,Math.PI*2);c.fill();
  for(let i=0;i<16;i++){c.fillStyle=i%2?'#a1844c':'#493421';c.fillRect((i*7)%29-14,-22-i%5,3,1.6);}
 }else for(let n=0;n<Math.min(4,Math.ceil(cargo.quantity/10));n++){c.fillStyle=/grain|wheat/.test(cargo.commodity)?'#e0c282':'#d6d1b3';c.beginPath();c.ellipse(-13+n*9,-23,6,9,-.15,0,Math.PI*2);c.fill();c.strokeStyle='#9f8050';c.lineWidth=1;c.stroke();}
 for(const x of [-14,15]){
  c.save();c.translate(x,0);c.rotate(reducedMotion?0:day*5);c.beginPath();c.arc(0,0,8,0,Math.PI*2);c.fillStyle='#ae8854';c.fill();c.strokeStyle='#5e472e';c.lineWidth=2.2;c.stroke();c.lineWidth=1.2;
  for(let n=0;n<4;n++){const a=n*Math.PI/4;c.beginPath();c.moveTo(Math.cos(a)*-7,Math.sin(a)*-7);c.lineTo(Math.cos(a)*7,Math.sin(a)*7);c.stroke();}c.restore();
 }
 c.restore();return true;
}
