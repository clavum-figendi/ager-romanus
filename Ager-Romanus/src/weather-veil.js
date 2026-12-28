import {localDay} from './local-weather.js';
import {skyOf} from './scene-model.js';

const VEILS={rain:[.27,.32,.36,.22],storm:[.21,.25,.3,.36],dry:[.95,.78,.5,.09],fair:[0,0,0,0]};
/**
 * The weather of the day for the 3D town, which lets it fall in its own last pass (scene-lighting.js): the tint of the air, and
 * how much falls, how far the wind carries it and whether it is snow. `local` tells whether the place keeps weather of its own.
 */
export function weatherOver(w,local){
 const d=local?localDay(w):null,sky=d?.sky??skyOf(w),wet=d?!!d.rain:sky==='rain'||sky==='storm';
 return {veil:VEILS[sky]??VEILS.fair,fall:wet?[d?.snow?.42:sky==='storm'?.6:.34,d?-Math.sin(d.wind*Math.PI/4)*(.06+d.breeze*.1):-.1,d?.snow?1:0]:[0,0,0]};
}
// A near layer of precipitation in screen space, independent of the scene
// renderer. Draw only wet frames and hold the pattern under calm motion.
let last=-Infinity,previous='',clock=0;
/** How many depths of rain are told apart. */
const BANDS=6;
export function weatherVeil(canvas,w,time,still,active){
 const d=active?localDay(w):null;
 if(!d?.rain){if(previous){canvas.hidden=true;previous='';}return;}
 const width=canvas.clientWidth||innerWidth,height=canvas.clientHeight||innerHeight;
 const key=[w.day,d.wind,d.sky,width,height,d.snow,still].join('/');
 if(previous===key&&(still||time-last<40))return;
 if(!still)clock+=Math.min(70,time-last)*.001;
 last=time;previous=key;canvas.hidden=false;
 const W=Math.min(1680,width),H=Math.round(height*W/width);
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
 const c=canvas.getContext('2d');c.clearRect(0,0,W,H);
 const drift=-Math.sin(d.wind*Math.PI/4)*(.06+d.breeze*.1);
 const wrap=(v,m)=>(v%m+m)%m;
 const count=Math.ceil(Math.min(900,W*H/(d.sky==='storm'?1850:3400)));
 // Drops and flakes of about the same depth are one path: a thousand strokes of their own cost far more than their ink.
 c.lineCap='round';const colour=d.snow?'251,251,245':'221,241,250',length=12+d.breeze*3;
 for(let band=0;band<BANDS;band++){
  const middle=.35+(band+.5)/BANDS*.777;c.beginPath();
  for(let i=0;i<count;i++){
   const place=i*29%101;if(Math.floor(place*BANDS/101)!==band)continue;
   const depth=.35+place/130,speed=(d.snow?69:720)*depth,y=wrap(i*163.39+clock*speed,H+48)-24,x=wrap(i*257.7+clock*speed*drift+(d.snow?18*Math.sin(clock+i):0),W);
   if(d.snow){c.moveTo(x+depth*2.35,y);c.arc(x,y,depth*2.35,0,Math.PI*2);}
   else{c.moveTo(x,y);c.lineTo(x+drift*depth*length,y+depth*length);}
  }
  if(d.snow){c.fillStyle=`rgba(${colour},${middle*.7})`;c.fill();}else{c.strokeStyle=`rgba(${colour},${middle*.39})`;c.lineWidth=middle*1.35;c.stroke();}
 }
}
