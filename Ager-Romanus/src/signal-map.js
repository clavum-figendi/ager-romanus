import {townSheet} from './market-map.js';
import {compassRose,mapName} from './cartography.js';
import {waterNames} from './watch-waters.js';
import {sight} from './signals.js';

export function drawSignalMap(canvas,w,net,preview,site,wide,focus){
 const map=w.map,frame=[net.forum,site,focus,...net.posts].filter(Boolean);
 if(site)frame.push({x:site.x-11,y:site.y-10},{x:site.x+11,y:site.y+10});
 const {c,tiles,xy,s,at,line}=townSheet(canvas,w,frame,wide);
 const W=canvas.width,H=canvas.height;
 c.fillStyle='#061d39a1';c.fillRect(0,0,W,H);
 const dot=(x,y,r,fill,edge)=>{
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
  if(edge){c.strokeStyle=edge;c.lineWidth=2;c.stroke();}
 };
 for(const t of tiles){
  const [x,y]=xy(t),half=s/2;
  const wet=t.terrain==='water',old=net.seen(t),gain=!old&&preview.seen(t);
  c.fillStyle=old?'#22bdae67':gain?'#ffc45955':wet?'#064a6b80':'#15162922';
  c.fillRect(x-half,y-half,s+.5,s+.5);
  for(const [a,b] of [[1,0],[0,1]]){
   const n=map.tiles[t.id+a+b*map.width];
   if(!n||Math.abs(n.x-t.x)>1)continue;
   const coast=wet!==(n.terrain==='water');
   if(coast||n.elevation!==t.elevation){
    line([x+half*(a-b),y+half*(b-a)],[x+half,y+half],coast?'#99ece9ce':n.elevation>t.elevation?'#17152a90':'#ffe6a972',coast?2:1.2);
   }
  }
  if(t.building&&t.building.type!=='annex')dot(x,y,wide?1.4:2.2,'#ffd895');
 }
 if(wide){
  for(const [name,x,y,angle] of waterNames(w))mapName(c,name,...xy({x,y}),{size:18,color:'#d0edfa',halo:'#133548',spacing:1,angle});
  c.textAlign='center';c.fillStyle='#ffe2a5';c.font='bold 22px Palatino Linotype, Palatino, Book Antiqua, Georgia';c.fillText('ESTATES',110,269);
  c.font='bold 54px Palatino Linotype, Palatino, Book Antiqua, Georgia';c.fillText(String(preview.estates.size),110,329);
  c.font='italic 20px Palatino Linotype, Palatino, Book Antiqua, Georgia';c.fillText('in sight',110,362);
  c.fillText('Posts linked',W-110,269);c.font='bold 44px Palatino Linotype, Palatino, Book Antiqua, Georgia';c.fillText(preview.live.length+' / 3',W-110,329);
 }
 for(const [a,b] of preview.edges){
  line(xy(a),xy(b),'#322033',7);line(xy(a),xy(b),b===site?'#ffcd5c':'#67ffe6',3);
 }
 if(site&&!preview.live.includes(site)&&net.forum){
  c.setLineDash([6,8]);line(xy(net.forum),xy(site),'#ff7053',3);c.setLineDash([]);
 }
 for(const f of net.fields){
  const [x,y]=xy(f),covered=net.estates.has(f.estateId),gain=!covered&&preview.estates.has(f.estateId);
  if(gain&&site&&sight(map,site,f,18,f.elevation+1)){
   c.setLineDash([4,7]);line(xy(site),[x,y],'#fff4bbaf',2);c.setLineDash([]);
  }
  if(focus===f)dot(x,y,16,'#552416bb','#ffec99');
  dot(x,y,wide?6:9,covered?'#2cd3b3':gain?'#ffd253':'#c44c36','#fff1ca');
 }
 if(focus){
  const [x,y]=xy(focus);
  mapName(c,w.estates[focus.estateId].name.replace(/ \(schematic\)$/,''),Math.min(W-150,Math.max(150,x)),y-37,{size:23,color:'#fff5cc',halo:'#351c1b',spacing:0,alpha:1});
 }
 for(const port of net.ports){
  const [x,y]=xy(port);dot(x,y,11,'#19465e','#d1fcff');
  line([x-6,y+2],[x+6,y+2],'#fff4c2',4);line([x,y-6],[x,y+1],'#fff4c2',2);
  line([x+1,y-5],[x+4,y-2],'#fff4c2',2);
 }
 for(const t of preview.posts){
  const [x,y]=xy(t),lit=preview.live.includes(t);
  const glow=c.createRadialGradient(x,y,0,x,y,55);
  glow.addColorStop(0,lit?'#ff9b23ee':'#a63829');glow.addColorStop(1,'#da741400');
  c.fillStyle=glow;c.fillRect(x-55,y-55,110,110);
  dot(x,y,17,'#372534',t===site?'#fff6bb':'#90e4de');
  for(let i=0;i<3;i++){
   c.beginPath();c.moveTo(x-11+i*5,y+7);c.quadraticCurveTo(x-6+i*4,y-8,x-9+i*7,y-10-(i%2)*5);
   c.quadraticCurveTo(x+2+i*4,y-6,x+2+i*4,y+7);c.fillStyle=lit?['#ff8633','#ffdf77','#ffd347'][i]:'#c07465';c.fill();
  }
 }
 if(net.forum){
  const [x,y]=xy(net.forum);dot(x,y,14,'#482a24','#ffe5ac');c.fillStyle='#fff7d5';c.textAlign='center';c.font='bold 21px Palatino Linotype, Palatino, Book Antiqua, Georgia';c.fillText('F',x,y+7);
 }
 compassRose(c,wide?110:60,wide?121:60,wide?69:41);
 return at;
}
