import test from 'node:test';
import assert from 'node:assert/strict';
import {trackBuilt,touchBuilt,occupiedOrAll,housingSites,unfinished,roadStamp} from '../src/built.js';
import {personOf} from '../src/polity/state.js';
import {publishSociety} from '../src/society.js';
import {countryScene} from '../src/landscape-engine.js';

test('completed work, demolition and map edits invalidate tick data',()=>{
 const tiles=Array.from({length:10},(_,id)=>({id,building:null,road:false}));
 const w={map:{tiles}},roles=new Map([['house','housing']]);
 tiles[7].building={type:'house',progress:40};
 trackBuilt(w,true);
 assert.deepEqual(housingSites(w,roles),[tiles[7]]);
 assert.deepEqual(occupiedOrAll(w.map),[tiles[7]]);
 assert.deepEqual(unfinished(w),[tiles[7]]);
 tiles[7].building.progress=100;
 assert.deepEqual(unfinished(w),[]);
 assert.equal(roadStamp(w),0);
 tiles[7].building=null;
 tiles[7].road=true;
 touchBuilt(w);
 assert.deepEqual(housingSites(w,roles),[]);
 assert.equal(roadStamp(w),8);
 trackBuilt(w,false);
 assert.equal(occupiedOrAll(w.map),tiles);
 tiles[7].road=false;
 assert.equal(roadStamp(w),0);
});

test('roster lookup follows transfers, reorderings and replacement records',()=>{
 const w={people:[{id:'p1'},{id:'p2'}]};
 assert.equal(personOf(w,'p1'),w.people[0]);
 w.people.reverse();
 assert.equal(personOf(w,'p1'),w.people[1]);
 w.people[1]={id:'p1',name:'new'};
 assert.equal(personOf(w,'p1'),w.people[1]);
 w.people.pop();
 assert.equal(personOf(w,'p1'),null);
});

test('cohort publication weights by headcount and keeps snapshots detached',()=>{
 const group={cohort:0,count:1,wealth:10,debt:2,inventory:3,food:4,health:90};
 const w={options:{},cohorts:[{id:0},{id:1},{id:2},{id:3}],society:{groups:[group,{...group,count:2,food:8,health:70}]}};
 publishSociety(w);
 assert.equal(w.population,3);
 w.cohorts[0].wealth=0;
 assert.deepEqual(w.society.aggregate[0],{id:0,count:3,wealth:20,debt:4,inventory:6,food:6,health:76});
 assert.equal(w.society.aggregate[1].food,0);
});

test('walkers cannot wrap between rows and can walk onto construction roads',()=>{
 const tiles=Array.from({length:12},(_,id)=>({id,x:id%4,y:Math.floor(id/4),road:id===3||id===4}));
 const map={width:4,height:3,tiles};
 assert.equal(countryScene(map).walkers.length,0);
 tiles[3].road=false;
 tiles[5].building={type:'road'};
 const plan=countryScene(map).walkers;
 assert.equal(plan.length,7);
 assert.equal(Math.abs(plan[3]),1);
 assert.equal(plan[4],0);
});
