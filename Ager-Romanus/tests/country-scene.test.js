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
