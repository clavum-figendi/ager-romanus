import test from 'node:test';
import assert from 'node:assert/strict';
import {PLACE_LOOK,DEFAULT_LOOK,lookFor,treeFor} from '../src/place-look.js';
import {TOWNS} from '../src/towns.js';
import {terrainHeights,heightAt} from '../src/scene-model.js';

const SIDES=['n','e','s','w'];
test('every town has a look of its own, and every look is well formed',()=>{
 for(const town of Object.values(TOWNS))assert.ok(Object.hasOwn(PLACE_LOOK,town.place),`${town.place} has a look`);
 assert.ok(Object.hasOwn(PLACE_LOOK,'ostia')&&Object.hasOwn(PLACE_LOOK,'agyrium'));
 for(const [place,look] of Object.entries(PLACE_LOOK)){
  for(const key of ['land','earth','rock','sea','fresh','leaf'])assert.ok(look[key].length===3&&look[key].every(v=>v>0&&v<=1.6),`${place}.${key}`);
  for(const key of ['plaster','roof','stone'])assert.ok(look.tints[key].length===3&&look.tints[key].every(v=>v>.6&&v<1.3),`${place}.tints.${key}`);
  assert.ok(look.arid>=0&&look.arid<=1&&look.altRock[0]<look.altRock[1],place);
  const shares=Object.values(look.trees);assert.ok(shares.every(v=>v>=0)&&Math.abs(shares.reduce((a,b)=>a+b)-1)<1e-9,`${place}: tree shares add to one`);
  assert.ok(look.relief.lift>0&&look.relief.lift<=2.5&&look.relief.ramps.every(([side,height,reach])=>SIDES.includes(side)&&height>0&&height<=4&&reach>0&&reach<=.3),place);
  for(const r of look.ranges){assert.ok(SIDES.includes(r.side)&&r.from>=0&&r.to<=1&&r.from<r.to&&r.height>0&&r.dist>=8&&['range','cone','rock'].includes(r.kind)&&r.tone.length===3,`${place} horizon`);if(r.snow!==undefined)assert.ok(r.snow<r.height,place);}
 }
 // No two places share soil, rock and water all at once.
 const face=look=>JSON.stringify([look.land,look.earth,look.rock,look.sea,look.fresh,look.trees]),faces=Object.values(PLACE_LOOK).map(face);
 assert.equal(new Set(faces).size,faces.length);
});
test('what grows follows the country: no olive in the mountains or on the Po, olives in Apulia and Greece',()=>{
 for(const place of ['alba-fucens','placentia','aquileia','lugdunum','equestris','muranum']){assert.equal(PLACE_LOOK[place].trees.olive,0,place);assert.equal(PLACE_LOOK[place].scrubOlive,false,place);assert.equal(PLACE_LOOK[place].trees.cypress,0,place);}
 for(const place of ['brundisium','corinth','carthage'])assert.ok(PLACE_LOOK[place].trees.olive>=.35,place);
 assert.ok(PLACE_LOOK.sinope.trees.olive>0,'Strabo 12.3.12');
 const count={oak:0,pine:0,cypress:0,olive:0};for(let i=0;i<1000;i++)count[treeFor(PLACE_LOOK.brundisium,i/1000)]++;
 assert.ok(count.olive>550&&count.olive<650&&count.pine>200&&count.cypress>20);
 assert.equal(treeFor(PLACE_LOOK.placentia,.999),'oak');assert.equal(treeFor(null,.1),'oak');
});
test('a place is found by its geography record; a place without a look is drawn with the defaults',()=>{
 assert.equal(lookFor({placeId:'corinth'}),PLACE_LOOK.corinth);assert.equal(lookFor({atlasId:'ostia-castrum'}),PLACE_LOOK.ostia);
 assert.equal(lookFor({placeId:'nowhere'}),DEFAULT_LOOK);assert.equal(lookFor(undefined),DEFAULT_LOOK);assert.equal(lookFor({placeId:'constructor'}),DEFAULT_LOOK);
});

const map=(size,paint)=>({width:size,height:size,tiles:Array.from({length:size*size},(_,id)=>{const x=id%size,y=Math.floor(id/size);return {id,x,y,terrain:paint(x,y),owner:'public',road:false,building:null};})});
test('a hilltop town stands on its plateau, not in a bowl ringed by its own slopes',()=>{
 const ring=(x,y)=>{const d=Math.max(Math.abs(x-12),Math.abs(y-12));return d>=5&&d<=7?'hill':'grass';},m=map(24,ring),heights=terrainHeights(m);
 const top=heightAt(12.5,12.5,m,heights),slope=heightAt(6.5,12.5,m,heights),plain=heightAt(1.5,1.5,m,heights);
 assert.ok(top>1&&Math.abs(top-slope)<.15,'the plateau is as high as the ring');assert.ok(plain<.2,'the country outside stays low');
 // A hill range that reaches the edge shuts nothing in.
 const range=map(24,(x)=>x>=10&&x<=12?'hill':'grass'),open=terrainHeights(range);assert.ok(heightAt(3.5,12.5,range,open)<.2&&heightAt(20.5,12.5,range,open)<.2);
});
test('a place\'s relief shapes wild country only: water lies flat and worked land stays level',()=>{
 const m=map(40,(x,y)=>y>=34?'water':y<12?'forest':x>=16&&x<=24&&y>=18&&y<=26?'field':'grass');
 m.tiles[20*40+6].road=true;
 const flat=terrainHeights(m),alba=terrainHeights(m,{placeId:'alba-fucens'}),before=JSON.stringify(m);
 assert.ok(heightAt(20.5,2.5,m,alba)>heightAt(20.5,2.5,m,flat)+1.5,'the northern mountains rise');
 assert.ok(Math.abs(heightAt(20.5,22.5,m,alba)-heightAt(20.5,22.5,m,flat))<1e-6,'fields keep level ground');
 assert.ok(Math.abs(heightAt(6.5,20.5,m,alba)-heightAt(6.5,20.5,m,flat))<1e-6,'so does a road');
 assert.ok(heightAt(20.5,37.5,m,alba)<0,'water lies flat');
 assert.ok(Math.max(...terrainHeights(m,{placeId:'placentia'}))<.6,'the Po plain is flat');
 assert.equal(JSON.stringify(m),before);assert.deepEqual([...terrainHeights(m,{placeId:'alba-fucens'})],[...alba],'the same map draws the same ground');
});
