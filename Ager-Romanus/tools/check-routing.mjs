// Deterministic differential test against an earlier Ager-Romanus checkout.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
async function rules(root){
  const load=name=>import(pathToFileURL(resolve(root,'src',name+'.js')));
  return Object.assign({},...await Promise.all(['transport-graph','water-service','street-business','quarter'].map(load)));
}
const before=await rules(process.argv[2]), now=await rules('.');
let seed=240;
function next(bound){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return (seed>>>8)%bound;
}
for(let i=0;i<250;i++){
  const width=3+next(27),height=3+next(26), n=width*height;
  const tiles=Array.from({length:n},(_,id)=>({
    id,x:id%width,y:Math.floor(id/width),elevation:next(6)-1,
    road:next(2)===0, terrain:next(14)?'grass':'water',ground:next(9)?'land':'marsh',
    owner:next(5)?'public':'private', building:next(6)?null:{type:['wall','housing','well'][next(3)]}
  }));
  tiles[0].building={type:'forum'};
  const map={width,height,tiles}, from=next(n),to=next(n),goals=[to,next(n),next(n)];
  const src=goals.map(k=>tiles[k]), limit=5+next(44);
  for(const [name,...args] of [
    ['connectedRoads'],['connectedRoads',[from,to]],['missingStreet',goals],
    ['patrolPath',from,to],['beat',from],['paths',src,limit]
  ]){
    const a=before[name](map,...args),b=now[name](map,...args);
    if(name==='paths'){
      assert.deepEqual([...a.cost],[...b.cost]);assert.deepEqual([...a.prev],[...b.prev]);
    }else assert.deepEqual([...a],[...b],name+' '+i);
  }
  const nodes=Array.from({length:12},(_,k)=>({id:'n'+k})),edges=[];
  for(let j=0;j<65;j++){
    const from=next(12),to=(from+1+next(11))%12;
    edges.push({id:'e'+j,from:'n'+from,to:'n'+to,days:1+next(4),cost:next(7),
      open:!!next(6),security:next(10001),type:['river','sea','road'][next(3)],
      capacity:next(300)+1,seasonStart:next(45),seasonEnd:300+next(60),waterMin:30,waterMax:180});
  }
  const graph={nodes,edges};
  for(let j=0;j<10;j++){
    const args=[graph,'n'+next(12),'n'+next(12),{day:next(1000),quantity:1+next(100),waterLevel:next(201)}, {e2:120}];
    assert.deepEqual(now.planRoute(...args),before.planRoute(...args),'freight '+i);
  }
}
console.log('250 urban maps and 2500 freight queries matched');
