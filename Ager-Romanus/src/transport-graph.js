import {occupiedOrAll} from './built.js';
import {search,ROADS,PAVE,graphIndex,freight} from './routing.js';
// Deterministic directed transport graph. Costs are whole coins per 100 cargo units.
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const identifier=s=>typeof s==='string'&&/^[a-zA-Z0-9_.:-]{1,80}$/.test(s)&&!['__proto__','constructor','prototype'].includes(s);

export function validateGraph(graph){
 if(!graph||!Array.isArray(graph.nodes)||!Array.isArray(graph.edges)||graph.nodes.length<1||graph.nodes.length>4126||graph.edges.length>8192)throw new Error('Invalid transport graph bounds');
 const nodes=new Set(),edges=new Set();for(const n of graph.nodes){if(!identifier(n.id)||nodes.has(n.id))throw new Error('Invalid transport node');nodes.add(n.id);}
 for(const e of graph.edges){if(!identifier(e.id)||edges.has(e.id)||!nodes.has(e.from)||!nodes.has(e.to)||e.from===e.to||!['road','river','sea'].includes(e.type)||!integer(e.days,1,360)||!integer(e.cost,0,1000000)||!integer(e.capacity,1,1000000000)||typeof e.open!=='boolean'||!integer(e.security,0,10000))throw new Error('Invalid transport edge');
  for(const k of ['seasonStart','seasonEnd'])if(e[k]!==undefined&&!integer(e[k],0,359))throw new Error('Invalid route season');
  for(const k of ['waterMin','waterMax'])if(e[k]!==undefined&&!integer(e[k],0,200))throw new Error('Invalid navigability');
  if(e.waterMin!==undefined&&e.waterMax!==undefined&&e.waterMin>e.waterMax)throw new Error('Invalid water window');edges.add(e.id);
 }
 return true;
}
export function edgeAvailable(edge,{day,quantity,waterLevel=100,minSecurity=0,allowedTypes=['road','river','sea']},used={}){
 if(!edge.open||!allowedTypes.includes(edge.type)||edge.security<minSecurity||edge.capacity-(used[edge.id]||0)<quantity)return false;
 const season=day%360,start=edge.seasonStart??0,end=edge.seasonEnd??359;
 if(start<=end?(season<start||season>end):(season<start&&season>end))return false;
 return edge.type!=='river'||waterLevel>=(edge.waterMin??0)&&waterLevel<=(edge.waterMax??200);
}
export function connectedRoads(map,starts=null){
 if(!map||!integer(map.width,1,128)||!integer(map.height,1,128)||!Array.isArray(map.tiles)||map.tiles.length!==map.width*map.height)throw new Error('Invalid urban map');
 const W=map.width,H=map.height,tiles=map.tiles;
 const neighbors=id=>{const x=id%W,y=(id-x)/W,out=[];if(x>0)out.push(id-1);if(x<W-1)out.push(id+1);if(y>0)out.push(id-W);if(y<H-1)out.push(id+W);return out;};
 const origins=starts||occupiedOrAll(map).filter(t=>t.building?.type==='forum'||t.building?.role==='forum').flatMap(t=>[t.id,...neighbors(t.id)]);
 return search(map,ROADS,Array.from(origins).filter(id=>integer(id,0,tiles.length-1)));
}
export function hasRoadAccess(map,tileId,reached=connectedRoads(map)){
 const t=map.tiles[tileId];if(!t)return false;if(reached.has(tileId))return true;
 const W=map.width;return (t.x>0&&reached.has(tileId-1))||(t.x<W-1&&reached.has(tileId+1))||(t.y>0&&reached.has(tileId-W))||(t.y<map.height-1&&reached.has(tileId+W));
}
/** The street that is missing: the shortest run of open public ground from the streets that are there to the nearest of `targets` that has none, as parcel ids to be paved in order. */
export function missingStreet(map,targets,reached=connectedRoads(map)){
 return search(map,PAVE,[...reached],targets);
}
const indexed=new WeakMap();
/** Indexes a graph that will not change again, so every plan on it shares one validation and one bucketing. */
export function indexGraph(graph){indexed.set(graph,graphIndex(graph));return graph;}
export function planRoute(graph,from,to,options,used={}){
 let index=indexed.get(graph);
 if(!index){validateGraph(graph);index=graphIndex(graph);}
 const opts={waterLevel:100,minSecurity:0,allowedTypes:['road','river','sea'],...options};
 if(!integer(opts.day,0,1000000000)||!integer(opts.quantity,1,1000000)||!integer(opts.waterLevel,0,200)||!integer(opts.minSecurity,0,10000)||!Array.isArray(opts.allowedTypes)||opts.allowedTypes.some(t=>!['road','river','sea'].includes(t))||Object.values(used).some(n=>!integer(n,0,1000000000)))throw new Error('Invalid route request');
 return freight(index,from,to,opts,used);
}
