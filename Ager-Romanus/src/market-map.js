import {drawRuralBuilding} from './rural-architecture.js';
import {ruralCulture} from './hinterland-detail.js';
import {drawIllustratedTree,TREE,drawCivicSprite} from './city-sprites.js';
import {lookFor,localTrees,treeFor} from './place-look.js';
import {agePaper,compassRose} from './cartography.js';
import {noise} from './scene-model.js';
import {neighbours} from './quarter.js';

export function townSheet(canvas,w,points,wide,from,to){
 const c=canvas.getContext('2d'),{width:W,height:H}=canvas,m=w.map;
 if(wide||!points.length)points=[m.tiles[0],m.tiles.at(-1)];
 const bounds=k=>[Math.min(...points.map(t=>t[k])),Math.max(...points.map(t=>t[k]))];
 const [l,r]=bounds('x'),[u,d]=bounds('y');
 const s=Math.min(67,W/(r-l+7),H/(d-u+6)),half=s/2;
 const xy=t=>[W/2+(t.x-(l+r)/2)*s,H/2+(t.y-(u+d)/2)*s];
 const tiles=m.tiles.filter(t=>{const [x,y]=xy(t);return x>-s&&y>-s&&x<W+s&&y<H+s;});
 const line=(a,b,color,width)=>{
  c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=color;c.lineWidth=width;c.stroke();
 };
 c.fillStyle='#dbc292';c.fillRect(0,0,W,H);c.lineCap='round';
 const culture=ruralCulture(w),look=lookFor(w.geography),extra=localTrees(w.geography);
 for(const t of tiles){
  const [x,y]=xy(t),seed=noise(t.id,4),water=t.terrain==='water';
  c.fillStyle=water?'#528e93':t.terrain==='forest'?'#899052':t.terrain==='hill'?'#b8a488':
   t.ground==='marsh'?'#8aab88':t.building?'#d8b27b':t.fertility>85?'#c2bb74':'#d7c489';
  c.fillRect(x-half,y-half,s+1,s+1);
  c.fillStyle='rgba(102,68,17,'+seed*.12+')';c.fillRect(x-half,y-half,s,s);
  for(let i=0;i<(wide?1:13);i++){
   const a=x+s*(noise(t.id,i+33)-.5),b=y+s*(noise(t.id,i+56)-.5);
   line([a,b],[a+s*(water?.22:.06),b+(water?0:-s*.045)],water?'#cefff987':'#775d363d',s*.025);
  }
  if(t.terrain==='field'||t.building?.type==='farm')for(let i=-4;i<=4;i++)line([x-half,y+i*s/10],[x+half,y+i*s/10],'#91602899',s*.045);
 }
 for(const t of tiles)if(t.terrain==='water'){
  const [x,y]=xy(t);
  for(const n of neighbours(m,t))if(n.terrain!=='water'){
   const dx=n.x-t.x,dy=n.y-t.y;
   for(const [offset,width,ink] of [[.5,.21,'#caaa6d'],[.41,.10,'#eee0ab'],[.25,.04,'#b4e1ce']]){
    const a=x+dx*s*offset,b=y+dy*s*offset;
    line([a+dy*half,b+dx*half],[a-dy*half,b-dx*half],ink,s*width);
   }
  }
 }
 for(const [color,width] of [['#866038',.51],['#ffe1a3',.4],['#cfac76',.065]]){
  for(const t of tiles)if(t.road)for(const n of neighbours(m,t))if(n.road||n.building)line(xy(t),xy(n),color,s*width);
 }
 for(const t of tiles){
  const [x,y]=xy(t),b=t.building;
  if(t.terrain==='forest'&&!wide)drawIllustratedTree(c,{x,y:y+half},TREE[treeFor(look,noise(t.id),extra)]??TREE.pine,s*1.6);
  if(!wide&&t.road&&noise(t.id,11)>.43){
   for(let i=0;i<3;i++){
    const a=x+s*(noise(t.id,i+11)-.5)*.37,h=y+s*(noise(t.id,i+5)-.5)*.65;
    line([a,h],[a+s*.10,h+s*.04],'#402e215c',s*.10);
    line([a,h],[a,h-s*.09],['#812f20','#355b65','#fdf0be'][i],s*.092);
    line([a,h-s*.12],[a,h-s*.13],'#553429',s*.07);
   }
  }
  if(!wide&&!b&&!t.road&&t.terrain==='grass'&&noise(t.id,37)>.69)
   drawIllustratedTree(c,{x,y:y+half},TREE[treeFor(look,noise(t.id),extra)]??TREE.olive,s*(.63+noise(t.id,22)*.66));
  if(!b||b.type==='annex')continue;
  if(wide){c.fillStyle='#934027';c.fillRect(x-half,y-half,s*.9,s*.9);continue;}
  c.save();c.translate(x,y+s*.12);c.scale(s/73,s/73);
  if(b.type==='housing'){
   c.scale(noise(t.id,36)>.5?1:-1,1);
   c.translate(10*noise(t.id,9)-5,10*noise(t.id,6)-5);
   drawRuralBuilding(c,0,0,{culture,rank:Math.min(2,b.level),scale:.56+.34*noise(t.id,72)});
   if(noise(t.id,87)>.45)drawIllustratedTree(c,{x:24,y:16},TREE.cypress,39+noise(t.id,40)*28);
  }else if(!drawCivicSprite(c,b.type,{x:0,y:0},0))drawRuralBuilding(c,0,0,{culture,rank:2,scale:.84});
  if(t===from||t===to){
   for(const u of [-24,5]){
    c.fillStyle='#653a21';c.fillRect(u,11,26,12);
    for(let i=0;i<5;i++){
     c.fillStyle=i%2?'#fce8b6':(u<0?'#9b331f':'#2e6569');
     c.fillRect(u+i*5,6,5,11);
     c.fillStyle='#ebb25c';c.fillRect(u+i*5,19,4,2);
    }
   }
  }
  c.restore();
 }
 agePaper(c,W,H);
 const at=(x,y)=>{
  const col=Math.round((x-W/2)/s+(l+r)/2),row=Math.round((y-H/2)/s+(u+d)/2);
  if(col>=0&&col<m.width&&row>=0&&row<m.height)return m.tiles[row*m.width+col];
 };
 return {c,tiles,xy,s,at,line};
}

export function marketMap(canvas,w,{from,to,path},wide){
 const {c,xy,line}=townSheet(canvas,w,path.length?path:[from,to].filter(Boolean),wide,from,to);
 for(const [color,width] of [['#582816',13],['#fff2ad',8],['#ad3217',4]]){
  c.beginPath();c.lineJoin='round';
  for(const t of path)c.lineTo(...xy(t));
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
 }
 const markers=[];
 for(const [t,label,ink] of [[from,'A','#1a5449'],[to,'B','#9b311f']]){
  if(!t)continue;
  const [x,y]=xy(t),h=y+(label==='A'?-45:45);
  line([x,y],[x,h],ink,6);
  c.beginPath();c.arc(x,h,21,0,Math.PI*2);c.fillStyle=ink;c.fill();c.strokeStyle='#ffebb9';c.lineWidth=4;c.stroke();
  c.fillStyle='#fff7d5';c.textAlign='center';c.font='bold 25px Palatino Linotype, Palatino, Book Antiqua, Georgia';c.fillText(label,x,h+8);
  markers.push({t,x,y:h});
 }
 compassRose(c,60,62,39);
 return markers;
}
