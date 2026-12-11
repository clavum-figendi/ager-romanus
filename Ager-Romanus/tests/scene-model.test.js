import test from 'node:test';
import assert from 'node:assert/strict';
import {sceneSignature,visualFor,terrainHeights,heightAt,placementHint,roadSegments,noise} from '../src/scene-model.js';
const map=(w=5,h=3)=>({width:w,height:h,tiles:Array.from({length:w*h},(_,id)=>({id,x:id%w,y:Math.floor(id/w),terrain:'grass',owner:'public',road:false,building:null}))});
test('scene signature ignores the simulation clock but observes structural changes on arbitrary maps',()=>{const w={map:map(),day:0};const a=sceneSignature(w);w.day=8;assert.equal(sceneSignature(w),a);w.map.tiles[14].building={type:'custom',progress:30};assert.notEqual(sceneSignature(w),a);assert.equal(visualFor('custom',{custom:{visual:'well'}}),'well');});
test('relief and road adjacency respect rectangular dimensions without mutating inputs',()=>{const m=map();m.tiles[6].terrain='hill';m.tiles[4].road=m.tiles[5].road=true;const before=JSON.stringify(m);const heights=terrainHeights(m);assert.ok(heightAt(1.5,1.5,m,heights)>0);assert.equal(heights.length,(m.width+1)*(m.height+1));assert.equal(roadSegments(m).length,2);assert.equal(JSON.stringify(m),before);assert.equal(noise(3,4),noise(3,4));});
test('placement hint is conservative and explicitly not command validation',()=>{const m=map();assert.equal(placementHint(m.tiles[0],'well',m),'eligible');m.tiles[0].owner='sacred';assert.equal(placementHint(m.tiles[0],'well',m),'blocked');m.tiles[0].owner='public';m.tiles[0].terrain='water';assert.equal(placementHint(m.tiles[0],'well',m),'blocked');assert.equal(placementHint(m.tiles[1],'quarry',m),'blocked');});
test('Ostia geography uses low alluvial relief, while generic maps retain hills',()=>{const m=map();for(const t of m.tiles)t.terrain='hill';const generic=terrainHeights(m),ostia=terrainHeights(m,{atlasId:'ostia-castrum'});assert.ok(Math.max(...generic)>.5);assert.ok(Math.max(...ostia)<.18);assert.notEqual(sceneSignature({map:m}),sceneSignature({map:m,geography:{atlasId:'ostia-castrum'}}));});

test('the sky of the day is drawn within the year\'s outlook: wet spells, dry summers, no change to the rules',async()=>{
 const {skyOf}=await import('../src/scene-model.js');
 const share=(weather,from,to,seed=7)=>{const count={fair:0,dry:0,rain:0,storm:0};for(let day=from;day<to;day++)count[skyOf({weather,day,seed})]++;return count;};
 const years=40*360,fair=share('fair',0,years),wet=share('rain',0,years),stormy=share('storm',0,years),dry=share('dry',0,years);
 assert.ok(fair.rain+fair.storm>years*.1&&fair.rain+fair.storm<years*.22,'an ordinary year has rain on a day in six or so');
 assert.ok(wet.rain+wet.storm>(fair.rain+fair.storm)*1.6,'a wet year has more');assert.ok(wet.fair>years*.6,'and is still mostly fair');
 assert.ok(stormy.storm>wet.storm*3,'a year of storms has more storms');assert.ok(dry.rain+dry.storm<years*.09&&dry.dry>years*.2&&dry.dry<years*.26&&fair.dry===0,'a dry year has little rain and a parched summer');
 let summer=0,winter=0;for(let y=0;y<40;y++){const s=share('fair',y*360+90,y*360+180),w=share('fair',y*360+270,y*360+360);summer+=s.rain+s.storm;winter+=w.rain+w.storm;}
 assert.ok(winter>summer*4,'summers are nearly dry');
 const world={weather:'rain',day:123,seed:3},frozen=JSON.stringify(world);assert.equal(skyOf(world),skyOf(world));assert.equal(JSON.stringify(world),frozen);
 assert.equal(skyOf({weather:'rain',day:120,seed:3}),skyOf({weather:'rain',day:122,seed:3}),'a spell lasts three days');
 assert.equal(skyOf(null),skyOf({}));assert.ok(['fair','rain','storm'].includes(skyOf({weather:'nonsense',day:5})));
});
