import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stances} from '../src/town-circuit.js';
import {streetSites, streetMesh, footingTexture} from '../src/street-detail.js';
import {streetPlan} from '../src/town-streets.js';
import {headGeometry} from '../src/stage/face-mesh.js';
import {streetHair} from '../src/stage/heads.js';
import {STREET_MEDIA} from '../src/street-media.js';
import {CLIPS} from '../src/city-sounds.js';
import {Soundscape} from '../src/audio.js';
import {streetSources} from '../src/sound-routing.js';

function town(){
  const tiles=Array.from({length:49},(_,id)=>({id,x:id%7,y:Math.floor(id/7),terrain:'grass'}));
  for (const id of [3,10,17,24,31,38,45]) tiles[id].road=true;
  tiles[23].building={type:'housing',progress:100};
  tiles[25].building={type:'market',progress:100};
  tiles[32].building={type:'temple',progress:42};
  tiles[26].terrain='water';
  return {seed:14,day:0,map:{tiles,width:7,height:7}};
}

test('the street follows occupied parcels, keeps clear of building sites and leaves the save alone',()=>{
  const world=town(),before=structuredClone(world),plan=streetPlan(world.map);
  const rows=streetSites(world,{},{plan,stand:stances(world.map)},()=>0,3,3,true);
  assert.ok(rows.some(([kind])=>kind===3));
  assert.ok(!rows.some(([kind])=>kind===4));
  const front=rows.find(([kind])=>kind===1);
  assert.ok(Math.abs(front[5])<1e-6 && front[6]>.999,'front faces east');
  assert.ok(rows.some(([kind])=>kind===7),'reeds by water');
  assert.deepEqual(world,before);
});

test('the shipped Wasm stays in the draw buffers, with no dangling indices after growth',()=>{
  const rows=Array.from({length:2048},(_,i)=>[i%9+1,i+5,3,0,4,0,1]);
  const draw=fine=>{
    const {vertices,indices}=streetMesh(rows,fine,0), n=vertices.length/9,cap=fine?60000:24000;
    assert.ok(n<=cap && n>cap*.85 && vertices.every(Number.isFinite));
    assert.ok(indices.length<=cap*6 && indices.length%3===0 && indices.every(i=>i<n));
    return vertices.slice();
  };
  const small=draw(false), large=draw(true);
  assert.ok(large.length>small.length);
  assert.deepEqual(draw(false),small);
  assert.equal(streetMesh([],false,1).indices.length,0);
  const texture=footingTexture();
  assert.equal(texture.image.data.length,256*256*4);
  texture.dispose();
});

test('each portrait stays within its own atlas cell and the silhouette is cached',()=>{
  for(let i=0;i<6;i++){
    const g=headGeometry(i,true,{street:true}),uv=g.attributes.uv;
    for(let n=0;n<uv.count;n++){
      assert.equal(Math.floor(uv.getX(n)*3),i%3);
      assert.equal(Math.floor((1-uv.getY(n))*2),Math.floor(i/3));
    }
    g.dispose();
  }
  assert.equal(streetHair('girl',.013),streetHair('girl',.013));
});

test('the lazy media entries match their masters and the three effects use the sound bank',()=>{
  for(const [key,data] of Object.entries(STREET_MEDIA)){
    const ext=data.startsWith('data:image/webp')?'webp':'mp3';
    assert.deepEqual(Buffer.from(data.split(',')[1],'base64'),readFileSync(new URL('../assets/street/'+key+'.'+ext,import.meta.url)));
  }
  assert.deepEqual(Object.keys(STREET_MEDIA).sort(), ['cart','ceramic','doves','emblems','frescoes','masonry','portraits']);
  for(const [clip,key] of [['cart','cart'],['doves','doves'],['clay','ceramic']])assert.equal(CLIPS['street-'+clip](),STREET_MEDIA[key]);
});

test('the listener follows a passing cart, then hears the market, with no bleed indoors or after dark',async()=>{
  const {map}=town(),camera={afoot:true,center:{x:3.5,z:3.5},span:9,right:{x:1,z:0}};
  const cart={stock:'cart',moving:true,matrix:{elements:{12:3,14:3.5}}};
  // Builders and beasts near by are heard too (street-calls.test.js); here only the cart and the market.
  const scan=()=>streetSources(map,camera,[cart]).filter(s=>s.clip.startsWith('street-'));
  assert.deepEqual(streetSources(map,{...camera,afoot:false},[cart]),[]);
  const sound=new Soundscape(),played=[];
  sound.setScene('city');
  sound.ctx={currentTime:0};
  sound.sample=async(key,options)=>{played.push([key,options.pan]);return true;};
  const listen=props=>sound.setAmbience({camera,nearby:scan(),paused:false,...props});
  listen(); sound.street(0);
  assert.equal(played[0][0],'street-cart');assert.ok(played[0][1]<0);
  let pan;
  sound.detail.pan={setTargetAtTime:value=>pan=value};
  cart.matrix.elements[12]=4;
  listen(); assert.ok(pan>0);
  cart.moving=false;
  listen(); assert.equal(sound.detail,null);
  sound.street(2); assert.equal(played.length,1);
  sound.street(12); assert.equal(played[1][0],'street-clay');
  for(const off of [{hour:{night:1}},{hour:null,roofed:true},{roofed:false,paused:true},{weather:'storm'}]){
    listen(off); assert.equal(sound.detail,null); assert.deepEqual(sound.nearby,[]);
  }
});
