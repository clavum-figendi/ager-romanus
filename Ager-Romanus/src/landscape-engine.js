import bytes from './wasm/landscape.js';
import {lookFor} from './place-look.js';
let engine,compiled;
function instance(){
  if(!compiled){
    const data=Uint8Array.fromBase64?Uint8Array.fromBase64(bytes):Uint8Array.from(atob(bytes),c=>c.charCodeAt(0));
    compiled=new WebAssembly.Module(data);
  }
  return new WebAssembly.Instance(compiled).exports;
}
function core(){
  return engine??=instance();
}
function parameters(x,n){
  const ptr=x.params(n);
  return new Float64Array(x.memory.buffer,ptr,n);
}
export function terrainHeights({width,height,tiles},geography={}){
  const x=core(),n=width*height,ptr=x.tiles(n);
  const flags=new Uint8Array(x.memory.buffer,ptr,n);
  for(let i=0;i<n;i++){
    const t=tiles[i];
    flags[i]=t?1|(t.terrain==='water'?2:t.terrain==='hill'?4:t.terrain==='forest'?8:0)
      |(t.terrain==='field'||t.road||t.building||t.owner!=='public'?16:0):0;
  }
  const {lift,wood,inland,roll,ramps}=lookFor(geography).relief;
  const p=parameters(x,4+3*ramps.length);
  p.set([lift,wood,inland,roll]);
  let i=4;
  for(const [side,h,reach] of ramps){p[i++]=side.charCodeAt(0);p[i++]=h;p[i++]=reach;}
  const out=x.heights(width,height);
  // Meshes and previews can outlive the next terrain build.
  return new Float32Array(x.memory.buffer,out,(width+1)*(height+1)).slice();
}
export function labelSpot(m,w,taken,width,height,priority){
  const engine=core(),p=parameters(engine,2+taken.length*4);
  let i=2;
  for(const b of taken){p[i++]=b[0];p[i++]=b[1];p[i++]=b[2];p[i++]=b[3];}
  if(!engine.label(m.x,m.y,m.hitWidth,m.hitHeight,w,width,height,!!priority))return null;
  const x=p[0],y=p[1];
  taken.push([x,y,x+w,y+23]);
  return {x,y,w,h:23};
}

// Large regional grids are occasional. Use a collectible instance to keep
// their high-water mark out of the town's permanent memory.
let grid;
export function traceCourse(ok,cols,goals,starts,at,from,cell,km,cos,height){
  let x=grid?.deref();
  if(!x){x=instance();grid=new WeakRef(x);}
  const ptr=x.tiles(ok.length),flags=new Uint8Array(x.memory.buffer,ptr,ok.length);
  flags.set(ok);
  for(const id of goals)flags[id]|=2;
  if(height){
    const h=x.elevations(height.length);
    new Float32Array(x.memory.buffer,h,height.length).set(height);
  }
  const p=parameters(x,Math.max(ok.length,starts.length*2));
  let k=0;
  for(const id of starts){
    const [u,v]=at(id);
    p[k++]=id;p[k++]=Math.hypot(u-from[0],v-from[1])/cell;
  }
  const offset=p.byteOffset;
  const n=x.course(cols,starts.length,km,Math.abs(cos),Math.hypot(cos,1),!!height);
  if(!n)return null;
  const result=[from],step=Math.max(1,Math.round(n/14));
  const path=new Float64Array(x.memory.buffer,offset,n);
  for(let i=0;i<n;i+=step)result.push(at(path[n-1-i]));
  result.push(at(path[0]));
  return result;
}

const circle=Array.from({length:16},(_,j)=>(j%2?Math.sin:Math.cos)((j>>1)*Math.PI/4));
export function patchBuilder(){
  const x=core(),p=parameters(x,48);
  p.set(circle);
  return (t,angle)=>{
    x.patches(t.id,t.x,t.y,Math.cos(angle),Math.sin(angle));
    return p;
  };
}

export function initialCamera(width,height,w,h){
  const x=core(),p=parameters(x,3);
  x.camera_reset(width,height,w,h);
  return {zoom:p[2],x:p[0],y:p[1]};
}
export function zoomCamera(c,anchor,factor){
  const x=core(),p=parameters(x,3);
  x.camera_zoom(c.x,c.y,c.zoom,anchor.x,anchor.y,factor);
  c.x=p[0];c.y=p[1];c.zoom=p[2];
}
export function canvasPick(sx,sy,map,c){
  return core().pick_tile(c.x,c.y,c.zoom,sx,sy,map.width,map.height);
}

const modes=['none','ownership','food','access','resources','density'];
// A caller consumes this view synchronously, before the next map pass.
export function layerClasses(map,name,canvas,definitions){
  const x=core(),n=map.tiles.length,ptr=x.tiles(n),mode=modes.indexOf(name);
  const data=new Uint8Array(x.memory.buffer,ptr,n);
  for(let i=0;i<n;i++){
    const t=map.tiles[i],type=t.building?.type;
    if(mode===3)data[i]=t.road||type==='road'?1:0;
    else if(mode===1)data[i]=t.owner==='private'?1:t.owner==='sacred'?2:0;
    else if(mode===4){
      const k=t.terrain;
      data[i]=(k==='forest'?1:k==='hill'?2:k==='field'?3:k==='water'?4:0)|(type==='mine'?8:0);
    }else{
      const home=canvas?type==='housing'||type==='house'||type==='villa'||type==='insula':(definitions?.[type]?.visual||type)==='housing';
      data[i]=(t.building?1:0)|(home?2:0);
    }
  }
  const out=x.overlay(map.width||n||1,mode,canvas);
  return new Uint8Array(x.memory.buffer,out,n);
}
export function foodShare(world){
  let count=0,food=0;
  for(const c of world.cohorts??[]){count+=c.count;food+=c.count*c.food;}
  return count?Math.min(1,Math.max(0,food/count/100)):null;
}

// Ground generation does not retain a rendering instance in a worker or server.
// Only the input bytes and the final packed elevation and ground codes cross.
let survey;
const kinds=[null,'sea','marsh','shore'];
export function surveyGround(w,pooled){
  let x=survey?.deref();
  if(!x){x=instance();survey=new WeakRef(x);}
  const {width,tiles}=w.map,n=tiles.length,ptr=x.tiles(n);
  const a=new Uint8Array(x.memory.buffer,ptr,n);
  let forum=n;
  for(let i=0;i<n;i++){
    const t=tiles[i],k=t.terrain;
    if(forum===n&&t.building?.type==='forum')forum=i;
    a[i]=(k==='water'?1:0)|(k==='hill'?2:4)|(k==='forest'?8:0)
      |(t.owner==='public'&&k==='grass'?16:0)
      |(!t.building&&!t.road&&t.estateId===undefined?32:0)|(t.ground==='sea'?64:0);
  }
  const prefix=JSON.stringify([w.seed,pooled?'wetland':'marsh',0]);
  let h=2166136261;
  for(let i=0;i<prefix.length-2;i++)h=Math.imul(h^prefix.charCodeAt(i),16777619);
  x.prepare_ground(width,forum,pooled,h);
  const result=new Uint8Array(x.memory.buffer,ptr,n);
  for(let i=0;i<n;i++){
    const value=result[i],t=tiles[i];
    t.elevation=value&15;
    if(value>>4)t.ground=kinds[value>>4];
  }
}
