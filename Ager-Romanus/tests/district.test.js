import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {ancientWater, marshAt} from '../src/ancient-coast.js';
import {ATLAS_PLACES} from '../src/atlas-data.js';
import {artModelFor, createArtResources} from '../src/scene-art.js';
import {forumCourt} from '../src/scene-civic.js';
import {advance, command, loadWorld, saveWorld, stateHash, exportReplay, playReplay} from '../src/sim.js';
import {foodSummary} from '../src/food-summary.js';
import {houseCapacity} from '../src/settlement.js';
import {districtNote} from '../src/district.js';
import {startCampaign} from '../tools/start-campaign.mjs';

test('Fregenae lies on the strand between the sea and the lagoon', () => {
  const {lon,lat}=ATLAS_PLACES.find(p=>p.id==='fregenae');
  assert.equal(ancientWater(lon,lat),false);
  assert.equal(marshAt(lon,lat),null);
  assert.equal(ancientWater(lon-.025,lat),true);
  assert.equal(ancientWater(12.26,41.76),true);
});

test('Greek houses intercept rays across both storeys below the roof', () => {
  const art=createArtResources('economy',{culture:'hellenic',loadTextures:false});
  try {
    for(const id of [0,1]) {
      const mesh=new THREE.Mesh(art.geometries[artModelFor('housing',id,'hellenic')]);
      for(const y of [.1,.35]){
        let hits=0;
        for(let i=-8;i<=8;i++){
          const ray=new THREE.Raycaster(new THREE.Vector3(i*.045,y,1),new THREE.Vector3(0,0,-1));
          if(ray.intersectObject(mesh).length)hits++;
        }
        assert.ok(hits>=14);
      }
      mesh.material.dispose();
    }
  } finally { art.dispose(); }
});

test('the square changes with place and the founding of Junonia', () => {
  const shapes=(place,camp=false)=>{
    const list=[];
    forumCourt((shape,material)=>list.push(shape+'/'+material),0,0,0,false,place,camp);
    return list;
  };
  assert.ok(shapes('corinth').includes('doric/hewn'));
  assert.ok(shapes('ostia').includes('effigy/bronze'));
  assert.ok(shapes('carthage',true).includes('awning/linen'));
  assert.ok(!shapes('carthage',true).includes('box/door'));
  assert.ok(shapes('carthage').includes('box/door'));
});

test('the district register reconciles from day zero and survives a vote, save and replay', () => {
  const w=startCampaign('placentia-218');
  assert.equal(w.housing,128*houseCapacity(w,1));
  assert.match(districtNote(w),/counts 480 residents/);
  assert.equal(stateHash(loadWorld(saveWorld(w))),stateHash(w));
  advance(w,390);
  const poll=w.society.elections.find(p=>p.office===w.society.primaryOffice);
  assert.ok(!poll.ballots.slice(0,2).some(b=>b.actor===w.society.player));
  assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});

test('the reserve buys food through the lean months and seasonal feasts change', () => {
  const w=startCampaign('colony'),idle=startCampaign('colony'),feasts=[];
  assert.ok(command(w,{type:'ration',enabled:true}).ok);
  for(let i=1;i<=24;i++){
    advance(w,30);
    if(i<=4)advance(idle,30);
    for(const d of [...w.decisions]){
      if(d.kind==='festival')feasts.push([w.day,d.title]);
      assert.ok(d.choices.some(c=>command(w,{type:'decide',id:d.id,choice:c.id}).ok),d.kind);
    }
    if(i===3)assert.ok(foodSummary(w)>foodSummary(idle));
  }
  assert.ok(w.stats.grainLedger.rations>0);
  assert.deepEqual(feasts,[[90,'A feast before reaping'],[600,'The last sheaf']]);
});

test('dated openings use the reviewed paintings', async () => {
  const {campaignPainting} = await import('../src/campaign-art.js');
  const {CITY_MEDIA} = await import('../src/city-media.js');
  for (const [scenario,place,years] of [
    ['alba-fucens-303','alba-fucens',[209,167,91]],
    ['brundisium-244','brundisium',[200]],
    ['placentia-218','placentia',[190]],
    ['carthage-122','carthage',[122,44]],
    ['colony','ostia',[null]],
    ['wartime-218','ostia',[null]]
  ]) for (const year of years) {
    const key = 'scene-' + place + '-' + (year ?? scenario);
    const image = campaignPainting(scenario,place,year);
    assert.ok(image && image === CITY_MEDIA[key==='scene-carthage-44'?'scene-carthage-122':key],key);
  }
});
