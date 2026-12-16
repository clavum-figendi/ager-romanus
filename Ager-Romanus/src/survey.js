// Four fictional foundations. Work in local survey coordinates; turn the plan
// with the seed. Paths grow back to an existing street, never through water.
import {roll} from './kernel.js';
export const landscapes=Object.freeze({ridge:'Ridge · quarry and mine',vale:'River bend · landing and pasture',headland:'Headland · quay and woodland',plain:'Open plain · smithy and pasture'});
export const surveys=Object.keys(landscapes).map(key=>'survey-'+key);
export const suggestedLandscape=seed=>Object.keys(landscapes)[roll({seed},'survey-site',0,4)];

export function survey(w, m, kind) {
 const r=(key,n,id=0)=>roll(w,'survey-'+key,id,n);
 const cx=29+r('centre',6),cy=29+r('height',6),turn=r('turn',2),sx=r('east',2)?1:-1,sy=r('south',2)?1:-1;
 const site=(u,v)=>m.at(cx+sx*(turn?v:u),cy+sy*(turn?u:v));
 const coords=t=>{const x=(t.x-cx)*sx,y=(t.y-cy)*sy;return turn?[y,x]:[x,y];};
 const near=t=>[m.at(t.x+1,t.y),m.at(t.x,t.y+1),m.at(t.x-1,t.y),m.at(t.x,t.y-1)].filter(Boolean);
 const bank=new Map([[0,7+r('water',3)]]);
 for(const sign of [-1,1])for(let n=1;n<=36;n++){
  const i=sign*n;
  // Two wet cells and at most one step per row keep the river contiguous.
  const bend=kind==='headland'&&n>4&&n<16?-r('bluff',2,i+40):r('bend',3,i+40)-1;
  bank.set(i,Math.max(kind==='headland'&&n>10?1:6,Math.min(14,bank.get(i-sign)+bend)));
 }
 const wet=kind==='vale'||kind==='headland';
 for(const t of m.tiles){
  const [u,v]=coords(t),x=bank.get(v),d=u*u+v*v;
  const crag=(u+12)**2+(v+5)**2,wood=(u+10)**2+(v-7)**2;
  if(wet&&u>=x&&(kind==='headland'||u<x+2))t.terrain='water';
  else if(crag<25+r('rocks',14,t.id)||kind==='ridge'&&Math.abs(v+Math.round(u/3))<3&&Math.abs(u)<16)t.terrain='hill';
  else if(wood<20+r('trees',15,t.id)||d>480&&r('groves',10,Math.floor(t.x/4)*16+Math.floor(t.y/4))<4)t.terrain='forest';
  else if(d>=65&&d<580&&r('field',10,Math.floor(t.x/3)*22+Math.floor(t.y/3))<8)t.terrain='field';
 }
 const put=(u,v,name,owner='public',terrain)=>{const t=site(u,v);m.put(t.x,t.y,name,owner,terrain);return t;};
 const civic=[put(0,0,'forum'),put(-2,-2,'temple','sacred',kind==='ridge'?'hill':'grass'),put(2,-1,'granary'),put(2,2,'market'),put(-1,2,'well')];
 const works=[],reserve=new Set();
 if(wet)works.push(put(bank.get(0)-1,0,'landing'));
 if(kind==='headland'){
  works.push(put(-8,6,'forester'));
  for(const u of [-9,-10]){const tree=site(u,6);tree.terrain='forest';reserve.add(tree);}
 }
 if(kind==='ridge')works.push(put(-10,-5,'quarry','public','hill'),put(-13,-3,'mine','public','hill'));
 if(kind==='plain')works.push(put(-4,2,'smithy'));
 if(kind==='vale'||kind==='plain')works.push(put(3,10,'pasture','public','field'));
 for(const [u,v] of [[-5,-12],[2,-10],[-16,1],[-13,11],[-4,13],[1,15]])works.push(put(u,v+r('farm',3,u+20),'farm','private'));
 // A door starts a search on its dry neighbours. Reserve work sites and
 // woodland before surveying roads so that neither can be overwritten.
 const open=t=>t&&!t.building&&t.terrain!=='water'&&!reserve.has(t);
 const connect=(target,door=false)=>{
  const q=door?near(target).filter(open):[target].filter(open),prev=new Map(q.map(t=>[t,null]));
  for(let i=0;i<q.length;i++){
   const t=q[i];
   if(t.road){for(let step=prev.get(t);step;step=prev.get(step))m.mark(step);return;}
   for(const n of near(t))if(open(n)&&!prev.has(n)){prev.set(n,t);q.push(n);}
  }
  if(door)throw new Error('No dry street to '+target.building.type);
 };
 // A ring round the public square, then distinct long axes and spurs.
 for(const u of [-1,0,1])for(const v of [-1,0,1])if(u||v)m.mark(site(u,v));
 const arms={ridge:[[-8,3],[8,-3],[3,4],[-5,-2]],vale:[[4,-8],[4,8],[-4,4],[-3,-5]],headland:[[5,0],[3,6],[-5,5],[-4,-4]],plain:[[-7,0],[7,0],[0,-7],[0,7],[5,-4],[-5,4]]};
 for(const [u,v] of arms[kind])connect(site(u,v));
 for(const t of [...civic,...works])connect(t,true);
 // Fill connected frontages from the civic core outwards; slight variation
 // leaves pockets of public ground and private infill sites for later growth.
 const score=t=>{const [u,v]=coords(t);return (kind==='ridge'?Math.abs(3*v+u)+Math.abs(u):kind==='vale'?Math.abs(u-2)*3+Math.abs(v):Math.abs(u)*2+Math.abs(v)*2)+r('front',7,t.id);};
 const plots=m.tiles.filter(t=>open(t)&&!t.road&&near(t).some(n=>n.road)&&t.terrain!=='forest').map(t=>[score(t),t]).sort((a,b)=>a[0]-b[0]);
 for(const [i,[,t]] of plots.slice(0,46).entries()){
  if(i<36)m.put(t.x,t.y,'housing','private');
  else if(i%2===0){t.owner='private';t.terrain='grass';}
 }
 m.estates((x,y)=>{const [u,v]=coords(m.at(x,y));return !wet||u<bank.get(v);});
}
