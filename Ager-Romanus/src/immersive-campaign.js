// Small authoritative layout; deliberately does not import the coastline atlas.
// Historical anchors/provenance: atlas-data.js OSTIA_CITY_MAP (Salomon et al.
// 2018). Private parcels, mineral cells and roads between anchors are authored
// gameplay geometry, not surveyed ancient holdings or a reconstructed shoreline.
import {DEFAULT_CONTENT,validateContent,deepFreeze} from './content.js';
import {canonicalHash,roll} from './kernel.js';
const cache=new WeakMap();
const immutable=v=>!v||typeof v!=='object'||Object.isFrozen(v)&&Object.values(v).every(immutable);
const names={colony:'Ostia · 240 BCE',harbor:'Ostia · River and sea','wartime-218':'Ostia · 218 BCE'};
export function immersiveContent(baseContent=DEFAULT_CONTENT){
 if(cache.has(baseContent))return cache.get(baseContent);
 validateContent(baseContent);
 const db=structuredClone(baseContent);
 for(const [id,name] of Object.entries(names)){
  const s=db.scenarios[id];if(!s)continue;
  s.name=name;s.geography='Ostia, Tiber delta · Latium';
  s.initial={...s.initial,mapSize:64,atlasId:'ostia-castrum'};
  // The stock harbor pack placed its starting landing on legacy tile 387.
  // Relocate that exact inherited parcel only; keep profile-authored edits.
  if(id==='harbor')s.initial.parcels=(s.initial.parcels??[]).map(p=>canonicalHash(p)===canonicalHash(DEFAULT_CONTENT.scenarios.harbor.initial.parcels[0])?{...p,tile:24*64+32}:p);
  const previous=new Map((s.initial.routes??[]).map(r=>[r.id,r]));
  s.initial.routes=Array.from({length:8},(_,id)=>({id,capacity:id===7?1350:500+(id%4)*100,travelDays:6+(id%4)*3,closedUntil:0,...previous.get(id),type:id===7?'river':'road'}));
 }
 delete db.hash;db.hash=canonicalHash(db);validateContent(db);deepFreeze(db);
 if(immutable(baseContent))cache.set(baseContent,db);
 cache.set(db,db);return db;
}
// Engine entry point, not a campaign constructor. Keep createWorld as the sole
// constructor so authored origins, custom scenarios and network use one path.
export function makeOstiaMap(w){
 const size=64,tiles=[];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const bank=23+Math.floor((32-x)/8);
  let terrain=y>=bank-1&&y<=bank||x<10&&y>53+x?'water':'grass';
  if((x>=47&&x<=54&&y>=39&&y<=46)||(x>=16&&x<=23&&y>=43&&y<=50)||(x>=2&&x<=7&&y>=8&&y<=15))terrain='forest';
  // Small extraction cells on the inland margin: no mountain-ringed delta.
  if(x>=55&&x<=58&&y>=48&&y<=50)terrain='hill';
  if(x>=36&&x<=56&&y>=37&&y<=55&&terrain==='grass')terrain='field';
  const owner=terrain==='field'?'private':'public',id=y*size+x;
  tiles.push({id,x,y,terrain,owner,road:false,building:null,fertility:75+roll(w,'soil',id,25)});
 }
 w.map={width:size,height:size,tiles};
 const at=(x,y)=>tiles[y*size+x];
 // Bearing 62° clockwise from north: ENE is +x/-y. Perpendicular is ESE.
 const local=(u,v)=>[32+Math.round((883*u+469*v)/1000),32+Math.round((-469*u+883*v)/1000)];
 const lane=(a,b)=>{let [x,y]=a;const [ex,ey]=b,dx=Math.abs(ex-x),dy=Math.abs(ey-y),sx=x<ex?1:-1,sy=y<ey?1:-1;let error=dx-dy;
  const mark=()=>{const t=at(x,y);if(t.terrain!=='water'){t.road=true;t.owner='public';if(t.terrain==='field')t.terrain='grass';}};
  mark();while(x!==ex||y!==ey){const e=2*error;if(e>-dy&&x!==ex){error-=dy;x+=sx;mark();}if(e<dx&&y!==ey){error+=dx;y+=sy;mark();}}
 };
 lane(local(-6,0),local(6,0));lane(local(0,-4),local(0,4));
 lane([32,32],[32,24]);lane([37,29],[61,24]);lane([34,36],[43,61]);
 lane([38,46],[55,47]);
 const put=(x,y,type,owner='public')=>{const t=at(x,y);t.owner=owner;t.terrain=type==='farm'?'field':'grass';t.building={type,progress:100,level:1,condition:100};};
 put(32,32,'forum');put(...local(-2,2),'granary');put(...local(2,2),'market');put(...local(0,2),'well');put(...local(0,-2),'temple','sacred');
 const houses=[[-5,-3],[-3,-3],[-1,-3],[1,-3],[3,-3],[5,-3],[-5,3],[-3,3],[-1,3],[1,3],[3,3],[5,3],[-7,-1],[-7,1],[7,-1],[7,1],[-4,5],[4,5]];
 for(const p of houses)put(...local(...p),'housing','private');
 for(let i=0;i<6;i++)put(40+(i%3)*3,42+Math.floor(i/3)*4,'farm','private');
 // Estate identity is independent of its tile ID, always exactly 0..19.
 for(let i=0;i<20;i++){const t=at(38+i%10,39+Math.floor(i/10));t.terrain='field';t.owner='private';t.estateId=i;}
 // Serviced private frontage on the eastern approach, outside the civic
 // learning space. Ownership alone changes: roads, sacred sites and farms stay.
 for(const [x,y] of [[40,27],[41,27],[42,27],[43,27],[44,27],[45,26],[46,26],[47,26],[48,26],[42,29],[44,29],[46,28]]){
  const t=at(x,y);if(t.owner==='public'&&t.terrain==='grass'&&!t.road&&!t.building&&t.estateId===undefined)t.owner='private';
 }
}
