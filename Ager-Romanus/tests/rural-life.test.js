import test from 'node:test';
import assert from 'node:assert/strict';
import * as detail from '../src/hinterland-detail.js';
import {HinterlandView} from '../src/hinterland-view.js';
import {createWorld,stateHash} from '../src/sim.js';

const estate={id:3,x:100,y:100,crop:'grain',labor:2,grazing:[],polygon:[[0,0],[200,0],[200,200],[0,200]]};
function adapter(){
 const operations=[],events={},ctx=new Proxy({},{get:(_,key)=>key==='measureText'?()=>({width:90}):(...args)=>{operations.push([key,...args]);},set:()=>true});
 const canvas={style:{},clientWidth:1100,clientHeight:800,getContext:()=>ctx,addEventListener:(k,f)=>events[k]=f,removeEventListener:k=>delete events[k],getBoundingClientRect:()=>({left:0,top:0}),setAttribute(){}};
 return {view:new HinterlandView(canvas),operations,events};
}
test('recorded field labour produces deterministic articulated work, not decorative extra people',()=>{
 assert.equal(typeof detail.ruralWorkers,'function');
 const a=detail.ruralWorkers(estate,12.1),b=detail.ruralWorkers(estate,12.2);
 assert.equal(a.length,2);assert.deepEqual(a,detail.ruralWorkers(estate,12.1));assert.notDeepEqual(a,b);
 assert.equal(detail.ruralWorkers({...estate,labor:0},12).length,0);
 assert.equal(detail.ruralWorkers({...estate,labor:.8},12).length,0);
 assert.ok(detail.ruralWorkers({...estate,labor:100},12).length<=6);
 assert.equal(a[0].tool,'hoe');assert.equal(detail.ruralWorkers(estate,70)[0].tool,'sickle');
 assert.equal(detail.ruralWorkers({...estate,grazing:[{count:4}]},70)[0].tool,'staff');
 assert.deepEqual(detail.ruralWorkers(estate,12.1,{reducedMotion:true}),detail.ruralWorkers(estate,12.9,{reducedMotion:true}));
});
test('regional farm architecture has genuinely different roof forms and wealth-scaled detail',()=>{
 assert.equal(typeof detail.ruralArchitecture,'function');
 const italic=detail.ruralArchitecture('italic',3),greek=detail.ruralArchitecture('hellenic',3),punic=detail.ruralArchitecture('punic',3),gallic=detail.ruralArchitecture('gallic',0),iberian=detail.ruralArchitecture('iberian',1);
 assert.equal(italic.roofForm,'pitched');assert.equal(punic.roofForm,'terrace');assert.equal(gallic.roofForm,'thatch');assert.equal(iberian.roofForm,'terrace');
 assert.ok(greek.columns>0);assert.notEqual(greek.wall,italic.wall);assert.ok(italic.wings>detail.ruralArchitecture('italic',0).wings);
 assert.deepEqual(detail.ruralArchitecture('unknown',0),detail.ruralArchitecture('italic',0));
});
test('legacy Sicilian worlds without geography still use Hellenic rural architecture',async()=>{
 const {provincialContent}=await import('../src/provincial-scenario.js'),w=createWorld(240,{scenario:'sicily-agyrium',content:provincialContent()}),{view}=adapter();view.setWorld(w);assert.equal(view.getViewContext().architectureCulture,'hellenic');view.destroy();
});
test('canvas renders jointed recorded workers and regional masonry rather than static farm sprites',()=>{
 const {view,operations}=adapter(),w=createWorld(240);view.setWorld(w);operations.length=0;
 view.setPresentationTime({dayFraction:.1,paused:false});const a=JSON.stringify(operations);operations.length=0;
 view.setPresentationTime({dayFraction:.2,paused:false});const b=JSON.stringify(operations);
 assert.notEqual(a,b,'continuous pose change reaches actual Canvas calls');
 assert.equal(view.getViewContext().architectureCulture,'italic');
 assert.ok(view.getViewContext().workerCount>0);view.setReducedMotion(true);operations.length=0;
 view.setPresentationTime({dayFraction:.4,paused:false});assert.equal(operations.length,0,'reduced motion does not redraw at sub-day frequency');
 view.destroy();
});
test('fractional journeys remain continuous without changing city/rural ownership or inventing cargo',async()=>{
 const journey=await import('../src/rural-journeys.js').catch(()=>({}));assert.equal(typeof journey.ruralTravellers,'function');assert.equal(typeof journey.ruralFreight,'function');
 const w=createWorld(240);w.queue.push({type:'errand',seq:991,day:w.day+20,data:{sent:w.day-4,command:{type:'diplomacy',neighbor:0}}});
 const before=stateHash(w),a=journey.ruralTravellers(w,w.day),b=journey.ruralTravellers(w,w.day+.5);
 assert.ok(a.some(t=>t.id==='errand-991'));assert.deepEqual(a.map(t=>t.id),b.map(t=>t.id));assert.ok(b.find(t=>t.id==='errand-991').k>a.find(t=>t.id==='errand-991').k);
 const m={city:{x:200,y:0},hamlets:[{id:'h',x:100,y:0}],estates:[{...estate,hamlet:'h',x:0,y:0,haul:{days:3},shipments:[{id:7,status:'transit',edge:'estate3:haul',depart:0,due:3,quantity:8,commodity:'grain',path:[]},{id:8,status:'arrived',edge:'estate3:haul',depart:0,due:3,path:[]},{id:9,status:'transit',edge:'other:haul',due:3,path:[]},{id:10,status:'held',edge:'estate3:haul',depart:0,due:3,quantity:8,path:[]}]}]};
 const f=journey.ruralFreight(m,1,1.5);assert.deepEqual(f.map(x=>x.id),[7]);assert.equal(f[0].quantity,8);assert.ok(Number.isFinite(f[0].heading));assert.notDeepEqual([f[0].x,f[0].y],journey.ruralFreight(m,1,1).map(x=>[x.x,x.y])[0]);assert.equal(journey.ruralFreight(m,2,2.5).length,0);
 assert.equal(stateHash(w),before);
});
test('canvas traffic interpolates real journeys and paused frames keep their exact positions',()=>{
 const {view}=adapter(),w=createWorld(240);w.queue.push({type:'errand',seq:991,day:w.day+20,data:{sent:w.day-4,command:{type:'diplomacy',neighbor:0}}});view.setWorld(w);
 view.setPresentationTime({dayFraction:.1,paused:false});const a={...view.partyPositions.get('errand-991')};assert.ok(Number.isFinite(a.x));
 view.setPresentationTime({dayFraction:.5,paused:false});const b={...view.partyPositions.get('errand-991')};assert.notDeepEqual(a,b);
 view.setPresentationTime({dayFraction:.9,paused:true});view.draw();assert.deepEqual(view.partyPositions.get('errand-991'),b);view.destroy();
});
test('clock resets fractional residue at committed day changes, including in-place world advance',()=>{
 const {view}=adapter(),w=createWorld(240);view.setWorld(w);view.setPresentationTime({dayFraction:.9});w.day++;view.setWorld(w);
 assert.equal(view.presentationDay,w.day,'new day must not inherit the previous day interpolation');view.destroy();
});
test('smoothed lanes retain endpoints, finite headings and small continuous steps',async()=>{
 const {ruralRoutePoint}=await import('../src/rural-journeys.js'),route=[[0,0],[100,0],[100,100]];
 assert.deepEqual(ruralRoutePoint(route,0),{x:0,y:0,heading:0});const end=ruralRoutePoint(route,1);assert.equal(end.x,100);assert.equal(end.y,100);
 let previous=ruralRoutePoint(route,0);for(let n=1;n<=100;n++){const point=ruralRoutePoint(route,n/100);assert.ok(Math.hypot(point.x-previous.x,point.y-previous.y)<2.1);assert.ok(Number.isFinite(point.heading));previous=point;}
});
test('city ownership stays exclusive at every outbound and returning fractional gate crossing',async()=>{
 const {ruralTravellers}=await import('../src/rural-journeys.js'),{nearTown,territoryTravellers}=await import('../src/travellers.js'),w=createWorld(240);
 w.queue.push({type:'errand',seq:991,day:24,data:{sent:0,command:{type:'diplomacy',neighbor:0}}});
 for(let day=0;day<24;day++){w.day=day;const city=new Set(nearTown(w).map(t=>t.id)),rural=territoryTravellers(w).map(t=>t.id);for(const fraction of [0,.25,.99]){const sample=ruralTravellers(w,day+fraction);assert.deepEqual(sample.map(t=>t.id),rural);assert.ok(sample.every(t=>!city.has(t.id)));}}
});
test('overland routing is a stable path across shore bends, not per-frame bearing jumps',async()=>{
 const journey=await import('../src/rural-journeys.js');assert.equal(typeof journey.ruralRoadRoute,'function');
 const water=(x,y)=>x>35&&x<70&&Math.abs(y)<12,route=journey.ruralRoadRoute({x:0,y:0},100,0,water);
 assert.deepEqual(route,journey.ruralRoadRoute({x:0,y:0},100,0,water));assert.ok(route.some(p=>Math.abs(p[1])>=12));
 let previous=journey.ruralRoutePoint(route,0);for(let n=1;n<=200;n++){const p=journey.ruralRoutePoint(route,n/200);assert.ok(Math.hypot(p.x-previous.x,p.y-previous.y)<2);previous=p;}
});
test('only actual local freight gets a detailed moving cart with rotating wheels',async()=>{
 const life=await import('../src/rural-life.js');assert.equal(typeof life.drawRuralCart,'function');
 const operations=[],c=new Proxy({},{get:(_,key)=>(...args)=>operations.push([key,...args]),set:()=>true}),cargo={id:7,x:80,y:40,heading:0,quantity:8,commodity:'grain'};
 life.drawRuralCart(c,cargo,1.1);const a=JSON.stringify(operations);operations.length=0;life.drawRuralCart(c,cargo,1.2);assert.notEqual(JSON.stringify(operations),a);
 operations.length=0;life.drawRuralCart(c,cargo,1.1,{reducedMotion:true});const reduced=JSON.stringify(operations);operations.length=0;life.drawRuralCart(c,cargo,1.2,{reducedMotion:true});assert.equal(JSON.stringify(operations),reduced);
});
test('rural clock consumes simulation fractions, freezes on pause and never changes the world',()=>{
 const {view}=adapter(),w=createWorld(240),before=stateHash(w);view.setWorld(w);
 assert.equal(typeof view.setPresentationTime,'function');
 view.setPresentationTime({dayFraction:.25,paused:false});assert.equal(view.presentationDay,w.day+.25);
 view.setPresentationTime({dayFraction:.8,paused:true});assert.equal(view.presentationDay,w.day+.25);
 view.setPresentationTime({dayFraction:.8,paused:false});assert.equal(view.presentationDay,w.day+.8);
 view.setReducedMotion(true);assert.equal(view.presentationDay,w.day);
 view.setPresentationTime({dayFraction:.95,paused:false});assert.equal(view.presentationDay,w.day);
 assert.equal(stateHash(w),before);view.destroy();
});
test('farm crews work distinct strips and stay inside their holding rather than repeating an identical parade',()=>{
 const patterns=new Set();for(let id=0;id<20;id++){
  const workers=detail.ruralWorkers({...estate,id,labor:40},90.25);
  assert.ok(workers.length>=2&&workers.length<=6);
  assert.ok(workers.some(w=>w.y<80)&&workers.some(w=>w.y>125));
  for(const w of workers)assert.ok(w.x>=12&&w.x<=188&&w.y>=12&&w.y<=188);
  patterns.add(workers.map(w=>[Math.floor(w.x/10),Math.floor(w.y/10)].join(':')).join('/'));
 }assert.ok(patterns.size>=12);
});
import {inRing} from '../src/ancient-coast.js';
import {hinterlandModel} from '../src/hinterland-model.js';
test('crews stay on their own strips in irregular Sicilian and legacy fields throughout a work cycle',async()=>{
 const {provincialContent}=await import('../src/provincial-scenario.js');
 const {bundledContent}=await import('../src/bundled-content.js');
 const {frontierContent}=await import('../src/frontier-cities.js');
 const {expandedContent}=await import('../src/expansion.js');
 const {enlargedContent}=await import('../src/enlarged-content.js');
 const scenario='sicily-agyrium',content=enlargedContent(expandedContent(frontierContent(bundledContent())));
 for(const w of [createWorld(240),createWorld(240,{scenario,content:provincialContent()}),createWorld(240,{scenario,content,rules:'living',contractRevision:'contracts-v1',settlementRevision:'settlement-v6'})]){
  const h=hinterlandModel(w),before=stateHash(w);
  if(w.settlement)assert.equal(h.geo.irregular,true);
  let samples=0;
  for(const e of h.estates)for(let k=0;k<64;k++){
   const crew=detail.ruralWorkers(e,90+k/8);
   for(const a of crew){
    assert.ok(inRing(a.x,a.y,e.polygon),`estate ${e.id} at step ${k}: outside its boundary`);
    if(h.geo)assert.ok(h.geo.onLand(...h.geo.unproject(a.x,a.y)));
    samples++;
   }
  }
  assert.ok(samples>=64*h.estates.length);assert.equal(stateHash(w),before);
 }
});
