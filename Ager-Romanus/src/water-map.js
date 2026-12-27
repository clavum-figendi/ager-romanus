import { translate } from './localization.js';
import {townSheet} from './market-map.js';
import {compassRose} from './cartography.js';
import {waterNames} from './watch-waters.js';

export function waterMap(canvas,w,plan,q,wide){
 const m=w.map,site=m.tiles[q?.tile],focus=site?[...q.homes.map(id=>m.tiles[id]),...(q.path??[])]:[...plan.sites.houses,...plan.sites.water];
 if(site)focus.push(site);
 const {c,tiles,xy,s,at}=townSheet(canvas,w,focus,wide);
 const scale=wide?1.4:1;
 const circle=(x,y,r,ink,edge='#fff4c9',width=2)=>{
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=ink;c.fill();c.strokeStyle=edge;c.lineWidth=width;c.stroke();
 };
 const line=(points,ink,width)=>{
  c.beginPath();c.lineJoin='round';for(const p of points)c.lineTo(...p);
  c.strokeStyle=ink;c.lineWidth=width;c.stroke();
 };
 // Hill shade and contour edges follow the same height bands used by the porters.
 for(const t of tiles){
  const [x,y]=xy(t),h=s/2;
  if(wide&&t.terrain!=='water'){
   c.fillStyle=['#528e93','#709887','#8ead8a','#a7b383','#c1bd86','#d7c489','#cca26b','#af844e','#94633b','#805332'][t.elevation];
   c.globalAlpha=.52;c.fillRect(x-h,y-h,s,s);c.globalAlpha=1;
  }
  for(const [a,b] of [[1,0],[0,1]]){
   const n=m.tiles[t.id+a+b*m.width];
   if(!n||Math.abs(n.x-t.x)>1||n.elevation===t.elevation||n.terrain==='water'||t.terrain==='water')continue;
   const shade=c.createLinearGradient(x,y,x+s*a,y+s*b);
   shade.addColorStop(0,'#57412000');shade.addColorStop(.5,n.elevation>t.elevation?'#5e3a2380':'#fff4bf72');shade.addColorStop(1,'#57412000');
   c.fillStyle=shade;c.fillRect(x-h*b,y-h*a,s,s);
   line([[x+h*(a-b),y+h*(b-a)],[x+h,y+h]],'#754c268a',1.2);
  }
  if(plan.lots.get(t.id)?.homes.length){
   c.fillStyle='#ffde7488';c.fillRect(x-s*.32,y-s*.32,s*.64,s*.64);
  }
 }
 if(wide)for(const [name,x,y,angle] of waterNames(w)){
  c.save();c.translate(...xy({x,y}));c.rotate(angle);c.font='italic 18px Ager Serif, Palatino, Georgia';c.textAlign='center';
  c.strokeStyle='#154c56';c.lineWidth=3;c.strokeText(translate(name),0,0);c.fillStyle='#f6ffff';c.fillText(translate(name),0,0);c.restore();
 }
 const route=(path,ink)=>{
  if(!path?.length)return;
  const points=path.map(xy);
  line(points,'#103842',12);line(points,'#fff2bb',8);line(points,ink,5);
 };
 for(const a of plan.active)route(a.path,'#238f95');
 route(q?.path,'#0377bf');
 const added=new Set(q?.homes);
 for(const h of plan.sites.houses){
  const [x,y]=xy(h),gain=added.has(h.id);
  const r=Math.min(s*.27,gain?13:8)*scale;
  circle(x,y,r,gain?'#ffcd49':plan.served.has(h.id)?'#047477':'#a1361f',gain?'#502408':'#fff4c9',wide?1:2);
  if(gain&&!wide){
   line([[x-r*.55,y],[x+r*.55,y]],'#512507',2.4);
   line([[x,y-r*.55],[x,y+r*.55]],'#512507',2.4);
  }
 }
 for(const source of plan.sites.water){
  const [x,y]=xy(source);
  circle(x,y,15,'#12405d','#fff3b7',3);
  c.fillStyle='#b8fafa';c.beginPath();c.moveTo(x,y-11);c.bezierCurveTo(x-25,y+15,x+25,y+15,x,y-11);c.fill();
 }
 for(const t of [...plan.active.map(a=>m.tiles[a.tile]),site].filter(Boolean)){
  const [x,y]=xy(t),selected=t===site;
  circle(x,y,selected?18:12,selected?'#fac647':'#007778','#3a2a19',3);
  circle(x,y,selected?9:5,selected?'#64361b':'#d0fafb');
 }
 if(wide){
  c.textAlign='center';
  for(const [x,rows] of [[125,[['SOURCES',plan.sites.water.length],['SUPPLIED',plan.served.size],['UNSERVED',plan.dry.length]]],[995,[['HEIGHT',9],['',5],['',0]]]]){
   for(const [i,[name,value]] of rows.entries()){
    const y=197+125*i;c.fillStyle='#563319';c.font='bold 19px Ager Serif, Palatino, Georgia';c.fillText(translate(name),x,y);
    c.font='bold 37px Ager Serif, Palatino, Georgia';c.fillText(translate(value),x,y+44);
   }
  }
  c.font='italic 20px Ager Serif, Palatino, Georgia';c.fillText(translate('Relative bands'),995,550);
  const shade=c.createLinearGradient(0,215,0,490);
  shade.addColorStop(0,'#805332');shade.addColorStop(.48,'#d7c489');shade.addColorStop(1,'#528e93');
  c.fillStyle=shade;c.fillRect(945,214,11,282);
  c.fillStyle='#563319';c.fillText(translate('High'),1048,237);c.fillText(translate('Low'),1048,486);
 }
 compassRose(c,wide?125:57,wide?90:58,wide?58:39);
 return at;
}
