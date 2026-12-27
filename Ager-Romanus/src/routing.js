// Packed host boundary for rust/ager-core/src/routing.rs. Only read parcels
// actually visited by a search, especially when examining delivery addresses.
import bytes from './wasm/routing.js';
let engine, tiles, loaded;
const types = {road:1, river:2, sea:4};
function parcel(id) {
  const t=tiles[id], kind=t.building?.type;
  return (t.elevation<<8) | (t.road?1:0) | (t.terrain==='water'?2:0) | (t.ground==='marsh'?4:0)
    | (t.building?8:0) | (kind==='housing'?16:0) | (kind==='wall'?32:0)
    | (t.owner==='public'?64:0) | (t.estateId!==undefined?128:0);
}
function core() {
  if(!engine){
    const code=Uint8Array.fromBase64 ? Uint8Array.fromBase64(bytes) : Uint8Array.from(atob(bytes),c=>c.charCodeAt(0));
    engine=new WebAssembly.Instance(new WebAssembly.Module(code),{map:{parcel}}).exports;
  }
  return engine;
}
export const ROADS=0, PAVE=1, PATROL=2, BEAT=3, CARRY=4;
export function search(map,mode,starts,targets=[],limit=0){
  const x=core(), n=starts.length+targets.length;
  const ptr=x.buffer(n), input=new Int32Array(x.memory.buffer,ptr,n);
  input.set(starts); input.set(targets,starts.length);
  tiles=map.tiles;
  try {
    const count=x.search(mode,map.width,tiles.length,limit,starts.length);
    const out=new Int32Array(x.memory.buffer,x.result(),count);
    if(mode===ROADS)return new Set(out);
    if(mode===PAVE||mode===PATROL)return Array.from(out);
    const cost=new Map(), prev=new Map();
    for(let i=0;i<count;i+=3){
      cost.set(out[i],out[i+1]);
      if(mode===CARRY&&out[i+2]>=0)prev.set(out[i],tiles[out[i+2]]);
    }
    return mode===BEAT ? cost : {cost,prev};
  } finally {tiles=null;}
}
export function graphIndex(graph) {
  const ids=new Map(graph.nodes.map((n,i)=>[n.id,i]));
  // Each origin owns a contiguous slice. The priority queue breaks equal
  // cost/day ties using the exact ASCII edge names, including prefixes.
  const edges=graph.edges.slice().sort((a,b)=>ids.get(a.from)-ids.get(b.from));
  return {ids,edges};
}
function upload(x,index) {
  const {ids,edges}=index;
  let size=0;
  for(const e of edges)size+=1+e.id.length;
  const words=edges.length*12, ptr=x.buffer(words+Math.ceil(size/4));
  const a=new Int32Array(x.memory.buffer,ptr,words), names=new Uint8Array(x.memory.buffer,ptr+words*4,size);
  let i=0,k=0;
  for(const e of edges){
    a[i++]=ids.get(e.from); a[i++]=ids.get(e.to); a[i++]=e.open?types[e.type]:0;
    a[i++]=e.days; a[i++]=e.cost; a[i++]=e.capacity; a[i++]=e.security;
    a[i++]=e.seasonStart??0; a[i++]=e.seasonEnd??359; a[i++]=e.waterMin??0; a[i++]=e.waterMax??200;
    a[i++]=k; names[k++]=e.id.length;
    for(let j=0;j<e.id.length;j++)names[k++]=e.id.charCodeAt(j);
  }
  x.index(ids.size,edges.length);
  loaded=index;
}
export function freight(index,from,to,opts,used) {
  const x=core(), {ids,edges}=index;
  if(!ids.has(from)||!ids.has(to))throw Error('Unknown route endpoint');
  if(loaded!==index)upload(x,index);
  const ptr=x.buffer(edges.length), input=new Int32Array(x.memory.buffer,ptr,edges.length);
  for(let i=0;i<edges.length;i++)input[i]=used[edges[i].id]||0;
  let allowed=0;
  for(const type of opts.allowedTypes)allowed|=types[type];
  const n=x.route(ids.get(from),ids.get(to),opts.day,opts.quantity,opts.waterLevel,opts.minSecurity,allowed);
  if(!n&&from!==to)return null;
  const output=new Int32Array(x.memory.buffer,ptr,n);
  const route={nodes:[from],edges:[],legs:[],cost:0,days:0,risk:0,from,to};
  for(const i of output){
    const e=edges[i], cost=Math.ceil(opts.quantity*e.cost/100), days=route.days+e.days;
    route.nodes.push(e.to); route.edges.push(e.id);
    route.legs.push({edge:e.id,from:e.from,to:e.to,departOffset:route.days,arrivalOffset:days,cost});
    route.cost+=cost; route.days=days; route.risk=Math.max(route.risk,10000-e.security);
  }
  return route;
}
