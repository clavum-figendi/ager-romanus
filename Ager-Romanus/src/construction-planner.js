import {getBuildings,validateCommand,command,stateHash,saveWorld,loadWorld} from './sim.js';
import {exportObject,loadObject,placeObject} from './portable.js';
import {trialWorld} from './trial-world.js';
export const ROAD_LIMIT=32;
// Independent orthogonal planning. Existing streets are traversed, never charged.
export function planRoad(world,start,end,type,base){
 const a=world.map.tiles[start],b=world.map.tiles[end],buildings=getBuildings(world),def=buildings[type];
 const fail=message=>({ok:false,message,ids:[],cells:[],cost:{coins:0,timber:0,stone:0},type});
 if(!a||!b||!def?.placeable||!['road','bridge'].includes(def.role))return fail('Choose road endpoints on the map.');
 // A dragged bridge spans the water and lays street on the banks it joins.
 const street=def.role==='bridge'?Object.keys(buildings).find(k=>buildings[k].role==='road'&&buildings[k].placeable):type,kind=id=>world.map.tiles[id].terrain==='water'?type:street;
 const route=[];let x=a.x,y=a.y;
 route.push(y*world.map.width+x);
 while(x!==b.x){x+=Math.sign(b.x-x);route.push(y*world.map.width+x);}
 while(y!==b.y){y+=Math.sign(b.y-y);route.push(y*world.map.width+x);}
 const ids=route.filter(id=>!world.map.tiles[id].road),cost={coins:0,timber:0,stone:0};
 for(const id of ids){const d=buildings[kind(id)];cost.coins+=d.cost;cost.timber+=d.timber;cost.stone+=d.stone;for(const [key,q]of Object.entries(d.materials??{}))cost[key]=(cost[key]??0)+q;}
 const cells=route.map(id=>({id,valid:world.map.tiles[id].road}));
 const result={ok:false,message:'',ids,cells,cost,type,start,end,hash:base??stateHash(world),day:world.day};
 if(ids.length>ROAD_LIMIT)return {...result,message:`At most ${ROAD_LIMIT} new road parcels per plan.`};
 if(!ids.length)return {...result,message:'This route already has streets.'};
 // Evaluate every new cell in route order, even after a failure. Successful
 // hypothetical work consumes only the clone's stocks; failures consume none.
 // Existing streets remain traversable/free, and no later cell inherits an
 // affordability result calculated against the original unspent treasury.
 const candidate=trialWorld(world);let blocker='';
 for(const cell of cells){
  if(world.map.tiles[cell.id].road)continue;
  const cmd={type:'build',building:kind(cell.id),tile:cell.id},checked=validateCommand(candidate,cmd);
  cell.valid=checked.ok;
  if(checked.ok)command(candidate,cmd);else blocker||=checked.message;
 }
 if(blocker)return {...result,message:blocker};
 // Derive dependencies only for an entirely valid candidate, through the
 // public portable APIs. Authoritative spending remains one atomic placement.
 // Reuse the spent trial. The blueprint reads only the selected plots and
 // content definitions, so it needs no second copy of the whole town.
 for(const id of ids)candidate.map.tiles[id].building={type:kind(id)};
 const object=loadObject(exportObject(candidate,ids,'Road plan'),world),minX=Math.min(...ids.map(id=>world.map.tiles[id].x)),minY=Math.min(...ids.map(id=>world.map.tiles[id].y)),anchor=minY*world.map.width+minX;
 return {...result,object,anchor,ok:true,message:'Ready to commission'};
}
export function commissionRoad(world,plan,context){
 if(!plan?.ok||plan.hash!==stateHash(world))return {ok:false,message:'The city changed. Review a fresh road plan.'};
 return commissionRoute(world,plan.start,plan.end,plan.type,context);
}
// A journal carries only the endpoints and work type. Always price and check
// the whole route here. No preview object enters the authority.
export function commissionRoute(world,start,end,type,context){
 if(context.connected)return {ok:false,message:'Shared city: use individual server-authorized road construction.'};
 const fresh=planRoad(world,start,end,type);if(!fresh.ok)return fresh;
 const before=saveWorld(world),validated=loadWorld(before);if(stateHash(validated)!==fresh.hash)return {ok:false,message:'This legacy state must first be loaded as a current save. Use individual road construction meanwhile.'};
 const result=placeObject(world,fresh.object,fresh.anchor);if(!result.ok)return result;
 return {ok:true,undo:{before,after:stateHash(world),day:world.day,campaign:context.campaign,revision:context.revision}};
}
export function canUndoRoad(world,undo,context){return !!undo&&!context.connected&&undo.campaign===context.campaign&&undo.revision===context.revision&&undo.day===world.day&&undo.after===stateHash(world);}
