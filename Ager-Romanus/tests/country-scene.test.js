import test from 'node:test';
import assert from 'node:assert/strict';
import {countryScene} from '../src/landscape-engine.js';

function draw(a,b){
  let n=Math.imul(a*491+113,374761393)^Math.imul(b*719+53,668265263);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967296;
}

test('scene gate, field priority and all crew coordinates survive packing',()=>{
  for(const width of [3,20,43,72,128]){
    const height=width,tiles=Array.from({length:width*height},(_,id)=>({
      id,x:id%width,y:Math.floor(id/width),terrain:id%3?'field':'grass',road:id%11===0
    }));
    const forum=tiles[width+1];
    forum.building={type:'forum',progress:100};
    const distance=t=>Math.hypot(t.x-forum.x,t.y-forum.y);
    const fields=tiles.filter(t=>t.terrain==='field'&&!t.building&&!t.road)
      .sort((a,b)=>distance(a)-distance(b)||a.id-b.id).slice(0,360);
    const expected=tiles.filter(t=>t.road&&(t.x===0||t.y===0||t.x===width-1||t.y===height-1))
      .sort((a,b)=>distance(b)-distance(a)||a.id-b.id)[0];
    const {gate,gangs}=countryScene({width,height,tiles});
    assert.equal(gate,expected);
    assert.equal(gangs.length,216);
    for(let i=0;i<72;i++){
      const group=Math.floor(i/4),tile=fields[Math.floor(draw(group,330)*fields.length)];
      const along=draw(group,333)<.5,off=(i%4-1.5)*.42;
      assert.equal(gangs[3*i],tile.x+.5+(along?0:off)+(draw(i,331)-.5)*.2);
      assert.equal(gangs[3*i+1],tile.y+.5+(along?off:0)+(draw(i,332)-.5)*.2);
      assert.equal(gangs[3*i+2],Number(along));
    }
    for(const t of tiles)t.terrain='water';
    assert.equal(countryScene({width,height,tiles}).gangs.length,0);
  }
});

test('shoreline contours consume every exposed edge once, including diagonal contacts',async()=>{
 const {drawShore}=await import('../src/landscape-engine.js');
 for(let mask=0;mask<512;mask++){
  const tiles=Array.from({length:9},(_,id)=>({terrain:mask&(1<<id)?'water':'grass'}));
  const edges=new Set();
  const edge=(a,b)=>{if(!edges.delete(b+','+a))edges.add(a+','+b);};
  for(let i=0;i<9;i++)if(tiles[i].terrain==='water'){
    const a=i+Math.floor(i/3);
    edge(a,a+1);edge(a+1,a+5);edge(a+5,a+4);edge(a+4,a);
  }
  let first=null,last=null;
  const consume=id=>assert.ok(edges.delete(last+','+id),'boundary '+mask+' at '+last+' to '+id);
  drawShore({width:3,height:3,tiles},{
    moveTo(){assert.equal(first,null);},lineTo(){},
    quadraticCurveTo(x,y){
      const id=(x/36+y/18)/2+4*(y/18-x/36)/2;
      if(first===null)first=id;else consume(id);
      last=id;
    },
    closePath(){consume(first);first=null;}
  });
  assert.equal(first,null);
  assert.equal(edges.size,0);
 }
});

test('road walkers retain projected coordinates at map edges, isolated roads and junctions',async()=>{
 const {roadFrame}=await import('../src/landscape-engine.js');
 for(const width of [3,20,96]){
  const tiles=Array.from({length:width**2},(_,id)=>({
   id,x:id%width,y:Math.floor(id/width),road:id%7<3,building:id%13===0?{type:'road'}:null
  }));
  const {roads,walkers}=countryScene({tiles,width,height:width});
  for(const t of [0,.5,45,1443.79]){
   const expected=[];
   for(let i=0;i<Math.min(90,Math.floor(roads.length/2));i++){
    const tile=roads[Math.floor(draw(i,4)*roads.length)];
    const neighbors=[1,width,-1,-width].map(d=>tiles[tile.id+d]).filter(n=>n&&Math.abs(n.x-tile.x)+Math.abs(n.y-tile.y)===1&&(n.road||n.building?.type==='road'));
    if(!neighbors.length)continue;
    const next=neighbors[i%neighbors.length],speed=.045+draw(i,7)*.025,offset=draw(i,17);
    const phase=(t*speed+offset)%2,f=phase<=1?phase:2-phase;
    const x=tile.x+.5+(next.x-tile.x)*f,y=tile.y+.5+(next.y-tile.y)*f;
    expected.push(i,Math.floor(x),Math.floor(y),(x-y)*36,(x+y)*18,speed,offset);
   }
   assert.deepEqual([...roadFrame(walkers,t)],expected);
  }
 }
});
