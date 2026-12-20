import {command,validateWorld,validateAuthored,upgradeWorld,getBuildings,getContent} from './sim.js';
import {canonicalHash} from './kernel.js';
import {DEFAULT_CONTENT,deepFreeze} from './content.js';
const MAX_BYTES=16000000;
function record(value,keys,optional=''){const required=keys.split(' '),allowed=[...required,...optional.split(' ')];if(!value||typeof value!=='object'||Array.isArray(value)||required.some(k=>!Object.hasOwn(value,k))||Object.keys(value).some(k=>!allowed.includes(k)))throw new Error('Invalid portable schema');}
function safeTree(value,depth=0,budget={left:1000000}){
 if(depth>30||--budget.left<0)throw new Error('Invalid portable metadata complexity');
 if(value&&typeof value==='object'){for(const [key,v]of Object.entries(value)){if(['__proto__','constructor','prototype'].includes(key))throw new Error('Invalid portable metadata key');safeTree(v,depth+1,budget);}}
}
function bounded(text){if(typeof text!=='string'||text.length>MAX_BYTES)throw new Error('Portable package is too large');let p;try{p=JSON.parse(text);}catch{throw new Error('Invalid portable JSON');}safeTree(p);return p;}
function checked(p,kind,content){record(p,'format version contentHash hash data');if(p.format!==kind||p.version!==2||(content&&p.contentHash!==content.hash)||p.hash!==canonicalHash(p.data))throw new Error('Invalid, incompatible content or damaged package');return p.data;}
function envelope(kind,data,content=DEFAULT_CONTENT){return JSON.stringify({format:kind,version:2,contentHash:content.hash,hash:canonicalHash(data),data});}
function dbOf(world){return world?.buildings?world:getContent(world);}
function dependencies(items,db){
 const buildings={},assets={};for(const i of items){const d=db.buildings[i.type];if(!d?.placeable)throw new Error('Invalid blueprint building content');buildings[i.type]=canonicalHash(d);if(d.asset)assets[d.asset]=canonicalHash(db.assets[d.asset]);}
 return {buildings,assets};
}
export function exportObject(world,ids,title='Public works blueprint'){
 if(!Array.isArray(ids)||ids.length<1||ids.length>32||new Set(ids).size!==ids.length)throw new Error('Select between 1 and 32 unique public works');
 const tiles=ids.map(id=>world.map.tiles[id]),db=getContent(world);
 if(tiles.some(t=>!t||t.owner!=='public'||!getBuildings(world)[t.building?.type]?.placeable))throw new Error('Only public building works can become blueprints');
 const x=Math.min(...tiles.map(t=>t.x)),y=Math.min(...tiles.map(t=>t.y));
 const items=tiles.map(t=>({dx:t.x-x,dy:t.y-y,type:t.building.type}));
 return envelope('robject',{title:String(title).slice(0,80),origin:'ager-romanus.core',items,dependencies:dependencies(items,db)},db);
}
export function loadObject(text,world){
 const db=dbOf(world),d=checked(bounded(text),'robject',db);
 const maxSize=Math.max(...Object.values(db.scenarios).map(s=>s.initial.mapSize??28));
 const width=world?.map?.width??maxSize,height=world?.map?.height??maxSize;
 record(d,'title origin items dependencies');if(d.origin!=='ager-romanus.core')throw new Error('Invalid blueprint origin');
 if(typeof d.title!=='string'||d.title.length>80||!Array.isArray(d.items)||d.items.length<1||d.items.length>32)throw new Error('Invalid blueprint');
 const spots=new Set();for(const i of d.items){
  record(i,'dx dy type');if(!Number.isInteger(i.dx)||!Number.isInteger(i.dy)||i.dx<0||i.dy<0||i.dx>=width||i.dy>=height||!Object.hasOwn(db.buildings,i.type)||!db.buildings[i.type].placeable)throw new Error('Invalid blueprint item content');
  const key=`${i.dx},${i.dy}`;if(spots.has(key))throw new Error('Blueprint overlaps itself');spots.add(key);
 }
 record(d.dependencies,'buildings assets');if(canonicalHash(d.dependencies)!==canonicalHash(dependencies(d.items,db)))throw new Error('Invalid blueprint content/asset dependencies');
 return structuredClone(d);
}
export function placeObject(world,object,tileId){
 const anchor=world.map.tiles[tileId];if(!anchor)return {ok:false,message:'Choose a parcel on the map.'};
 let verified;try{verified=loadObject(envelope('robject',object,getContent(world)),world);}catch(e){return {ok:false,code:'CONTENT',message:e.message};}
 const candidate=structuredClone(world);candidate.content=world.content;
 for(const i of verified.items){
  const x=anchor.x+i.dx,y=anchor.y+i.dy;if(x>=world.map.width||y>=world.map.height)return {ok:false,message:'The blueprint extends beyond your land.'};
  const result=command(candidate,{type:'build',building:i.type,tile:y*world.map.width+x});if(!result.ok)return result;
 }
 // Atomic candidate execution: no partial spending or build if any item failed.
 Object.assign(world,candidate);return {ok:true};
}
export function exportWorld(world,title='Valle del Sole'){
 validateWorld(world);const state=structuredClone(world);delete state.origin;state.journal=[];
 return envelope('rworld',{title:String(title).slice(0,80),seed:state.seed,options:state.options,description:'Authored starting state: terrain, parcels, buildings, people, inventories, regional routes and clock.',state},state.content);
}
export function loadWorldPackage(text){
 const p=bounded(text),d=checked(p,'rworld');record(d,'title seed options description state');record(d.options,'historyMode climate scenario','rules evidenceProfile contractRevision populationRevision governanceRevision economyRevision chronicleRevision hazardRevision settlementRevision difficulty information founding era civicRevision fiscalRevision');
 if(typeof d.title!=='string'||d.title.length>80||typeof d.description!=='string'||d.description.length>500||!Number.isSafeInteger(d.seed))throw new Error('Invalid world metadata');
 const w=d.state;if(!w||w.origin||w.journal?.length||w.seed!==d.seed||canonicalHash(w.options)!==canonicalHash(d.options)||w.contentHash!==p.contentHash)throw new Error('Invalid authored world metadata');
 upgradeWorld(w);validateAuthored(w);w.origin={state:structuredClone(w)};deepFreeze(w.content);return w;
}
