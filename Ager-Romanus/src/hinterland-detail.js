// Read-only scene descriptors; no stores, people or production are created here.
import {localCulture} from './place-look.js';
import {townOf} from './towns.js';
export function ruralCulture(w){return localCulture(w?.geography?.placeId?w.geography:{placeId:townOf(w?.options?.scenario)?.place??(w?.options?.scenario==='sicily-agyrium'?'agyrium':null)},true);}
export function estateScene(e,day){
 const month=Math.floor(((day%360)+360)%360/30),orchard=/olive|fruit|vine|grape/.test(e.crop)||!!e.grove;
 const activity=e.labor<=0?'No field labour':e.grazing?.length?'Tending herds':orchard?(month>=6&&month<=9?'Gathering fruit':month>=10?'Pruning trees and vines':'Tending the grove'):['Hoeing young grain','Hoeing young grain','Cutting grain','Cutting grain','Threshing','Threshing','Autumn ploughing','Autumn ploughing','Field work','Field work','Winter maintenance','Winter maintenance'][month];
 const xs=e.polygon.map(p=>p[0]),ys=e.polygon.map(p=>p[1]),left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys),w=right-left,h=bottom-top;
 return {activity,workers:Math.min(3,Math.max(0,Math.floor(e.labor??0))),fields:Array.from({length:3},(_,i)=>[[left+w*.05,top+h*(.08+i*.29)],[right-w*.05,top+h*(.08+i*.29)],[right-w*.05,top+h*(.29+i*.29)],[left+w*.05,top+h*(.29+i*.29)]]),yard:{x:e.x,y:e.y+18,rx:46,ry:27}};
}
export function hamletSummary(model,hamlet){
 const members=model.estates.filter(e=>hamlet.members.includes(e.id));
 return {holdings:members.length,connected:members.filter(e=>e.connected).length,grain:members.reduce((n,e)=>n+(e.grain??0),0),labor:members.reduce((n,e)=>n+(e.labor??0),0),shipments:members.reduce((n,e)=>n+e.shipments.filter(s=>s.status!=='arrived').length,0)};
}

/** Authored regional fabric; wings and porticoes are scenery, not new holdings. */
export function ruralArchitecture(culture='italic',rank=0){
 const palettes={italic:['#dfc392','#a65339','#977a57','pitched'],hellenic:['#f0dfb6','#ba6948','#a88d65','pitched'],punic:['#e8c99a','#d7bb8b','#a78658','terrace'],iberian:['#c7a77b','#b59a72','#82694e','terrace'],gallic:['#c3a173','#a58b50','#776343','thatch']};
 const key=Object.hasOwn(palettes,culture)?culture:'italic',[wall,roof,edge,roofForm]=palettes[key],level=Math.max(0,Math.min(3,Math.floor(rank)));
 return {culture:key,wall,roof,edge,roofForm,wings:level>=2?2:level,columns:key==='hellenic'?4:level>=2?5:0,courtyard:level>=2};
}

/** A bounded sample of recorded labour, not a population or production system. */
export function ruralWorkers(e,day,{reducedMotion=false,contract=false}={}){
 const month=Math.floor(((day%360)+360)%360/30),orchard=/olive|fruit|vine|grape/.test(e.crop)||!!e.grove;
 const tool=contract?(e.production?.stage==='Ripening'?'sickle':'hoe'):e.grazing?.length?'staff':orchard?(month>=6&&month<=9?'basket':month>=10?'sickle':'hoe'):month<2?'hoe':month<4?'sickle':month<6?'flail':month<8?'plough':'basket';
 // Stagger small teams on opposite strips, with enough space for each figure.
 const ys=e.polygon.map(p=>p[1]),top=Math.min(...ys),height=Math.max(...ys)-top;
 const count=contract?4:Math.min(2+e.id%3,Math.max(0,Math.floor(e.labor??0)));
 return Array.from({length:count},(_,i)=>{
  const seed=e.id*.73+i*1.93,phase=reducedMotion?seed:day*Math.PI*3.2+seed,swing=Math.sin(phase),stride=Math.cos(phase);
  const edge=(i+e.id)%2,side=(Math.floor(i/2)+e.id+edge)%2;
  const y=top+height*((contract?(edge?.69:.31):(edge?.84:.19))+.043*Math.cos(seed*1.4));
  // Use the actual width of this strip: a bounding box can reach across
  // the neighbouring field at the taper of an irregular holding.
  const cuts=[];
  for(let k=0;k<e.polygon.length;k++){
   const a=e.polygon[k],b=e.polygon[(k+1)%e.polygon.length];
   if((a[1]>y)!==(b[1]>y))cuts.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]));
  }
  cuts.sort((a,b)=>a-b);
  let left=e.x,width=0;
  for(let k=1;k<cuts.length;k+=2)if(cuts[k]-cuts[k-1]>width){left=cuts[k-1];width=cuts[k]-left;}
  const x=left+width*((side?.66:.18)+.067*Math.sin(seed*1.7)+(reducedMotion?0:Math.sin(phase*.1)*.036));
  return {id:`estate-${e.id}-worker-${i}`,estate:e.id,tool,x,y,mirror:!!side,bend:tool==='hoe'||tool==='sickle'?2+swing*1.8:swing*.6,arm:swing*4,stride:stride*2.5,tunic:contract?'#a64a2c':['#d9c99e','#ae674b','#f0dfb8','#8e9873'][(e.id+i)%4]};
 });
}
