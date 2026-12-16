import {ruralArchitecture} from './hinterland-detail.js';

// Original Canvas architecture: drawn at any zoom, no texture loading or state.
export function drawRuralBuilding(c,x,y,{culture='italic',rank=0,scale=1}={}){
 const p=ruralArchitecture(culture,rank);
 c.save();c.translate(x,y);c.scale(scale,scale);
 const face=(points,fill,stroke=p.edge)=>{c.beginPath();points.forEach(([u,v],i)=>i?c.lineTo(u,v):c.moveTo(u,v));c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=1.1;c.stroke();};
 const line=(points,ink,width=1)=>{c.beginPath();points.forEach(([u,v],i)=>i?c.lineTo(u,v):c.moveTo(u,v));c.strokeStyle=ink;c.lineWidth=width;c.stroke();};
 c.fillStyle='#252b2140';c.beginPath();c.ellipse(12,20,66,21,-.08,0,Math.PI*2);c.fill();
 if(p.courtyard){face([[-56,-22],[49,-22],[71,27],[-35,39]],'#cebb91');face([[-38,-8],[27,-8],[43,22],[-25,27]],'#dcd0a9');line([[-35,32],[50,21]],'#a99570',2);}
 const block=(dx,dy,k=1,columns=0)=>{
  c.save();c.translate(dx,dy);c.scale(k,k);
  if(p.roofForm==='thatch'){
   c.fillStyle=p.wall;c.beginPath();c.ellipse(0,-2,31,20,0,0,Math.PI*2);c.fill();
   face([[-36,-8],[0,-55],[36,-8],[20,0],[-20,0]],p.roof);
   for(let u=-27;u<30;u+=6)line([[0,-50],[u,-8]],u%12?'#c5ad70':'#7b663f',1.3);
   line([[-30,4],[-20,13],[20,13],[30,4]],'#8f7955',2);
   c.fillStyle='#4b3b2b';c.fillRect(-6,-5,12,22);
  }else{
   face([[-38,-20],[36,-20],[36,16],[-38,16]],p.wall);
   face([[36,-20],[54,-34],[54,2],[36,16]],p.edge);
   // Stone footings and individual courses are visible at inspection zoom.
   c.fillStyle='#9a8b6a';c.fillRect(-38,10,74,6);
   for(let v=-13;v<11;v+=8){line([[-37,v],[35,v]],'#7f6d4a35');for(let u=-33+(v%3)*3;u<36;u+=15)line([[u,v],[u,v+7]],'#7f6d4a30');}
   for(const u of [-25,19]){c.fillStyle='#574832';c.fillRect(u,-11,10,10);c.fillStyle=p.culture==='hellenic'?'#63817b':'#9b7952';c.fillRect(u-2,-12,3,12);c.fillRect(u+9,-12,3,12);line([[u-2,0],[u+12,0]],'#ead3a3',2);}
   c.fillStyle='#503e2b';c.fillRect(-7,-8,14,24);line([[-11,-10],[11,-10]],'#f6e1b5',3);line([[-4,-6],[-4,13]],'#9a7951');
   if(p.roofForm==='terrace'){
    face([[-41,-21],[-23,-36],[57,-36],[38,-21]],p.roof);
    face([[-41,-21],[-41,-28],[38,-28],[57,-43],[57,-36],[38,-21]],p.wall);
    line([[-35,-29],[35,-29],[51,-41]],'#fae3b7',2);
    for(let u=-29;u<33;u+=10)c.fillRect(u,-24,3,6);
   }else{
    face([[-44,-20],[-23,-48],[59,-36],[38,-20]],p.roof);
    face([[-44,-20],[-23,-48],[-3,-20]],p.culture==='hellenic'?'#e7d2a7':'#ce9566');
    // Imbrices and ridgeline, rather than a single flat roof polygon.
    for(let t=0;t<=1;t+=.1)line([[-23+82*t,-48+12*t],[-3+41*t,-20]],'#e4a775',1.1);
    line([[-18,-40],[54,-30]],'#783d2d88');line([[-11,-31],[46,-24]],'#783d2d88');line([[-24,-48],[59,-36]],'#efbd8b',2.4);
   }
   if(columns){
    face([[-39,-13],[38,-13],[45,-5],[-33,-5]],p.roof);
    for(let i=0;i<columns;i++){const u=-32+i*64/(columns-1);c.fillStyle='#f3e2b8';c.fillRect(u,-5,4,24);c.fillRect(u-2,17,8,3);c.fillRect(u-1,-7,7,3);line([[u+3,-3],[u+3,16]],'#ab9570');}
    line([[-37,22],[41,22]],'#eee0b7',4);
   }
  }
  c.restore();
 };
 // Back wings are painted before the main facade and do not conceal workers.
 if(p.wings>0)block(-39,-17,.57);if(p.wings>1)block(39,-7,.6);
 block(0,0,rank===0?.8:1,p.columns);
 // Amphorae and a water trough are uncounted architectural dressing, not cargo.
 for(const [u,v] of [[-45,17],[-52,21]]){c.fillStyle='#ba7950';c.beginPath();c.ellipse(u,v-4,4,7,0,0,Math.PI*2);c.fill();c.fillStyle='#744a32';c.fillRect(u-2,v-12,4,3);}
 face([[36,25],[53,25],[58,30],[41,30]],'#b9aa89');line([[40,26],[52,26]],'#6b8580',2);
 c.restore();return p;
}
