import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,stateHash,command,advance,saveWorld,loadWorld,exportReplay,playReplay} from '../src/sim.js';

test('rural actions spend family seed/coins, register rent, transfer title, persist and replay',async()=>{
 const {hinterlandActions}=await import('../src/hinterland-ui.js');
 const w=createWorld(240),pick={kind:'estate',id:3},hash=stateHash(w);
 const actions=hinterlandActions(w,pick);
 assert.equal(stateHash(w),hash);
 const crop=actions.find(a=>a.command.type==='logistics.crop'&&a.enabled);
 assert.ok(crop); const grain=w.estates[3].grain,money=w.society.groups.find(g=>g.id==='g3').wealth;
 assert.deepEqual(command(w,crop.command),{ok:true});
 assert.equal(w.estates[3].grain,grain-20);assert.equal(w.society.groups.find(g=>g.id==='g3').wealth,money-5);
 assert.equal(w.logistics.crops[3].crop,crop.command.crop);
 const lease=hinterlandActions(w,pick).find(a=>a.command.type==='society.lease'&&a.enabled);
 assert.ok(lease);assert.equal(command(w,lease.command).ok,true);
 assert.equal(w.society.tenures[3].tenant,lease.command.tenant);
 advance(w,30);assert.ok(w.society.ledger.rent>=lease.command.rent);
 const buy=hinterlandActions(w,{kind:'estate',id:0}).find(a=>a.command.type==='society.landSale'&&a.enabled);
 assert.ok(buy);const buyer=w.society.groups.find(g=>g.id==='g3').wealth;
 assert.equal(command(w,buy.command).ok,true);assert.equal(w.society.tenures[0].owner,'g3');
 assert.equal(w.society.groups.find(g=>g.id==='g3').wealth,buyer-buy.command.offer);
 assert.equal(stateHash(loadWorld(saveWorld(w))),stateHash(w));
 assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});

test('hamlet actions refer only to members; title and authority rejection remain pure',async()=>{
 const {hinterlandActions}=await import('../src/hinterland-ui.js');
 const w=createWorld(240),before=stateHash(w),a=hinterlandActions(w,{kind:'hamlet',id:'rural-0'});
 assert.ok(a.some(a=>a.command.type==='logistics.crop'));
 assert.ok(a.every(a=>a.estate<5));assert.ok(a.filter(a=>a.command.type!=='build').every(a=>a.command.estate<5));
 assert.ok(!hinterlandActions(w,{kind:'estate',id:0}).some(a=>a.command.type==='logistics.crop'));
 assert.equal(stateHash(w),before);
 for(const o of w.society.offices)o.holder='fabia';
 const lease=hinterlandActions(w,{kind:'estate',id:3}).find(a=>a.command.type==='society.lease');
 assert.equal(lease.enabled,false);const snapshot=stateHash(w);assert.equal(command(w,lease.command).ok,false);assert.equal(stateHash(w),snapshot);
 const bad={type:'logistics.crop',estate:0,crop:'barley'};assert.equal(command(w,bad).ok,false);assert.equal(stateHash(w),snapshot);
});

test('rural public crew and haul descriptors change real labour, stores, freight and cargo',async()=>{
 const {hinterlandActions}=await import('../src/hinterland-ui.js');
 const w=createWorld(240),tile=13*28+2;
 assert.equal(command(w,{type:'build',tile,building:'forester'}).ok,true);advance(w,15);
 let a=hinterlandActions(w,{kind:'hamlet',id:'rural-0'}).find(a=>a.command.type==='logistics.extract'&&a.command.tile===tile&&a.enabled);
 // The nearest real estate belongs to one of the four hamlet clusters.
 if(!a)for(let i=1;i<4;i++)a??=hinterlandActions(w,{kind:'hamlet',id:'rural-'+i}).find(a=>a.command.type==='logistics.extract'&&a.command.tile===tile&&a.enabled);
 assert.ok(a);assert.equal(command(w,a.command).ok,true);assert.equal(w.logistics.workers[tile],a.command.workers);
 advance(w,16);const store=w.logistics.stores.find(s=>s.goods.timber>0);assert.ok(store);
 for(const [x,y] of [[3,13],[4,13],[3,12]])assert.equal(command(w,{type:'build',building:'road',tile:y*28+x}).ok,true);
 advance(w,4);let haul;
 for(let i=0;i<4;i++)haul??=hinterlandActions(w,{kind:'hamlet',id:'rural-'+i}).find(a=>a.command.type==='logistics.haul'&&a.command.tile===store.tile&&a.enabled);
 assert.ok(haul);const cash=w.treasury,stock=store.goods.timber;assert.equal(command(w,haul.command).ok,true);
 assert.equal(store.goods.timber,stock-haul.command.quantity);assert.ok(w.treasury<cash);assert.ok(w.logistics.shipments.some(s=>s.quantity===haul.command.quantity&&s.commodity==='timber'));
 const persisted=loadWorld(saveWorld(w));assert.equal(stateHash(persisted),stateHash(w));assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
 const pub=w.timber;advance(w,8);assert.ok(w.timber>=pub+haul.command.quantity);
});

test('escaped inspector labels and detached rural descriptors are safe to consume',async()=>{
 const {hinterlandActions,inspectorHTML}=await import('../src/hinterland-ui.js');const {hinterlandModel}=await import('../src/hinterland-model.js');
 const w=createWorld(240);w.estates[3].name='<img src=x onerror=alert(1)>';w.society.groups[3].name='<script>owner</script>';
 const before=stateHash(w),html=inspectorHTML(w,{kind:'estate',id:3});assert.ok(!html.includes('<img src=x onerror=alert(1)>'));assert.ok(!html.includes('<script>'));assert.ok(html.includes('&lt;img'));
 const m=hinterlandModel(w);m.estates[3].tenure.owner='forged';m.estates[3].polygon[0][0]=100000;m.estates[3].products.wool=999;
 const a=hinterlandActions(w,{kind:'estate',id:3});a[0].command.crop='forged';assert.equal(stateHash(w),before);
});

test('Canvas adapter exposes typed selection, independent camera and lifecycle',async()=>{
 const {HinterlandView}=await import('../src/hinterland-view.js');
 const operations=[],ctx=new Proxy({},{get:(_,key)=>key==='measureText'?()=>({width:20}):(...args)=>operations.push([key,...args]),set:()=>true});
 const events={},canvas={clientWidth:1100,clientHeight:800,width:1100,height:800,getContext:()=>ctx,addEventListener:(k,f)=>events[k]=f,removeEventListener:k=>delete events[k],getBoundingClientRect:()=>({left:0,top:0,width:1100,height:800})};
 let selected;const v=new HinterlandView(canvas,{onSelect:s=>selected=s});v.setWorld(createWorld(240));v.setVisible(true);
 const point=v.screenForEntity({kind:'estate',id:3});assert.ok(point.x>0&&point.y>0);
 events.pointerdown({clientX:point.x,clientY:point.y,pointerId:1});events.pointerup({clientX:point.x,clientY:point.y,pointerId:1});assert.deepEqual(selected,{kind:'estate',id:3});
 assert.ok(operations.filter(o=>o[0]==='fill').length>30);
 const z=v.getViewContext().zoom;v.zoomBy(1.2);assert.ok(v.getViewContext().zoom>z);
 v.focusEntity({kind:'hamlet',id:'rural-0'});assert.equal(v.getViewContext().selection.kind,'hamlet');
 v.resize(390,700);v.resetCamera();v.setReducedMotion(true);v.destroy();assert.equal(Object.keys(events).length,0);
});

test('hinterland is a pure local estate projection with non-duplicating hamlet membership',async()=>{
 const {hinterlandModel}=await import('../src/hinterland-model.js');
 const w=createWorld(240),before=stateHash(w),m=hinterlandModel(w);
 assert.equal(m.estates.length,w.estates.length);
 assert.deepEqual(m.hamlets.flatMap(h=>h.members).sort((a,b)=>a-b),w.estates.map(e=>e.id));
 assert.ok(m.estates.every(e=>e.polygon.length>=4&&e.tile!==undefined));
 assert.ok(new Set(m.estates.map(e=>JSON.stringify(e.polygon.map(p=>[Math.round(p[0]-e.x),Math.round(p[1]-e.y)])))).size>10,'Fields must have distinct coherent shapes, not repeated hexagonal tokens');
 const coverage=m.estates.reduce((n,e)=>n+Math.abs(e.polygon.reduce((a,p,i)=>{const q=e.polygon[(i+1)%e.polygon.length];return a+p[0]*q[1]-q[0]*p[1];},0))/2,0);
 assert.ok(coverage>700000,'Field domains must occupy a coherent rural extent');
 assert.ok(m.hamlets.every(h=>!('population' in h)&&!('grain' in h)));
 assert.equal(m.provenance.historicalParcels,false);
 assert.ok(!JSON.stringify(m.provenance).includes('Ostia'));
 assert.equal(stateHash(w),before);
});
