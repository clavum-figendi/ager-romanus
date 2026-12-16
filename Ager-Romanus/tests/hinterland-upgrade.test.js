import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,stateHash,command} from '../src/sim.js';
import {HinterlandView} from '../src/hinterland-view.js';
import {hinterlandActions,inspectorHTML} from '../src/hinterland-ui.js';
import {hinterlandModel} from '../src/hinterland-model.js';
import * as rural from '../src/hinterland-model.js';
test('freight uses the same articulated farm lane as the map, including the hamlet junction',()=>{
 const w=createWorld(240),m=hinterlandModel(w),e=m.estates[0],h=m.hamlets.find(h=>h.id===e.hamlet);
 assert.equal(typeof rural.estateLane,'function');const lane=rural.estateLane(m,e);assert.deepEqual(lane[0],[e.x,e.y]);assert.ok(lane.some(p=>p[0]===h.x&&p[1]===h.y));assert.deepEqual(lane.at(-1),[m.city.x,m.city.y]);
 e.shipments=[{id:1,status:'transit',edge:`estate${e.id}:haul`,due:3,path:[]}];assert.deepEqual(rural.localFreight(m,0)[0].route,lane);
});
import * as detail from '../src/hinterland-detail.js';
test('estate freight hands off only the final day of a multi-day haul',()=>{
 const m=hinterlandModel(createWorld(240)),e=m.estates[0];e.haul={days:3};e.shipments=[{id:1,status:'transit',edge:`estate${e.id}:haul`,depart:0,due:3,path:[]}];assert.equal(rural.localFreight(m,1).length,1);assert.equal(rural.localFreight(m,2).length,0);e.haul.days=1;e.shipments[0].depart=2;assert.equal(rural.localFreight(m,2).length,1);
});
test('threat focus uses the exact last rendered point and ignores absent encounters',()=>{
 const {view}=adapter(),w=createWorld(240);w.settlement??={};w.settlement.world??={};w.settlement.world.threats=[{id:'raid-1',kind:'raiders',target:'estate',site:0,from:0,arrives:w.day+20,strength:24},{id:'city-1',kind:'raiders',target:'town',from:0,arrives:w.day+4,strength:24}];view.setWorld(w);assert.equal(typeof view.focusThreat,'function');assert.equal(view.focusThreat('missing'),false);assert.equal(view.focusThreat('city-1'),false,'city renderer owns near-town encounter');const point={...view.threatPositions.get('raid-1')};assert.ok(Number.isFinite(point.x));assert.equal(view.focusThreat('raid-1'),true);assert.deepEqual(view.center,point);view.destroy();
});
test('rural detail is deterministic, labour-aware and aggregates only actual member stocks',()=>{
 const w=createWorld(240),before=stateHash(w),m=hinterlandModel(w),e=m.estates[3];
 assert.equal(typeof detail.estateScene,'function');assert.equal(typeof detail.hamletSummary,'function');
 const scene=detail.estateScene(e,w.day);assert.deepEqual(scene,detail.estateScene(e,w.day));assert.ok(scene.workers<=e.labor);assert.ok(scene.activity);assert.equal(scene.fields.length,3);assert.ok(scene.fields.every(f=>f.length===4));
 assert.equal(detail.estateScene({...e,labor:0},w.day).workers,0);
 const h=m.hamlets[0],members=m.estates.filter(e=>h.members.includes(e.id)),summary=detail.hamletSummary(m,h);
 assert.equal(summary.grain,members.reduce((n,e)=>n+e.grain,0));assert.equal(summary.connected,members.filter(e=>e.connected).length);assert.equal(summary.holdings,members.length);assert.equal(stateHash(w),before);
});
test('map shows named estates, work, hamlet access and keyboard exploration without touching simulation',()=>{
 const w=createWorld(240),hash=stateHash(w),{view,events,labels,canvas}=adapter();view.setWorld(w);view.focusEntity('estate',3);
 assert.ok(labels.includes(view.model.estates[3].name),'named farm at inspection zoom');assert.ok(labels.includes(detail.estateScene(view.model.estates[3],w.day).activity));
 assert.ok(!labels.includes(view.model.estates[4].name),'unselected neighbours do not cover the inspection');
 const grain=view.model.estates.find(e=>detail.estateScene(e,w.day).activity==='Hoeing young grain');
 view.focusEntity('estate',grain.id);assert.ok(labels.includes('Hoeing young grain'));view.focusEntity('estate',3);
 assert.equal(canvas.tabIndex,0);assert.equal(typeof events.keydown,'function');let prevented=false;
 events.keydown({key:'ArrowRight',preventDefault(){prevented=true;}});assert.equal(prevented,true);assert.equal(view.selection.kind,'estate');assert.equal(view.selection.id,4);
 const p=view.screenForEntity('hamlet','rural-0');events.pointermove({clientX:p.x,clientY:p.y});assert.equal(canvas.style.cursor,'pointer');assert.equal(view.hover.kind,'hamlet');
 assert.match(inspectorHTML(w,{kind:'hamlet',id:'rural-0'}),/Member reserves/);assert.ok(inspectorHTML(w,{kind:'estate',id:3}).includes(detail.estateScene(view.model.estates[3],w.day).activity));
 assert.equal(stateHash(w),hash);view.destroy();
});
function adapter(onCommand=()=>{}){
 const events={},labels=[],ctx=new Proxy({},{get:(_,key)=>key==='measureText'?()=>({width:90}):(...args)=>{if(key==='fillText')labels.push(args[0]);},set:()=>true});
 const canvas={style:{},clientWidth:1100,clientHeight:800,getContext:()=>ctx,addEventListener:(k,f)=>events[k]=f,removeEventListener:k=>delete events[k],getBoundingClientRect:()=>({left:0,top:0}),setAttribute(){}};
 const view=new HinterlandView(canvas,{onCommand});return {view,events,canvas,labels};
}
test('canvas farm-track dispatch executes every validated road parcel, not just its first',()=>{
 const w=createWorld(240);let action,pick;
 for(const e of w.estates){pick={kind:'estate',id:e.id};action=hinterlandActions(w,pick).find(a=>a.enabled&&a.commands?.length>1);if(action)break;}
 assert.ok(action,'fixture has a multi-parcel track');const sent=[],{view}=adapter(c=>sent.push(c));view.setWorld(w);view.selection=pick;
 assert.equal(view.dispatchAction(action.id),true);assert.deepEqual(sent,action.commands);
 for(const c of sent)assert.equal(command(w,c).ok,true);
 assert.equal(view.dispatchAction(action.id),false,'stale action is recomputed');view.destroy();
});
