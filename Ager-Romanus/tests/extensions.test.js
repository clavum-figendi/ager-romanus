import test from 'node:test';import assert from 'node:assert/strict';
const m=await import('../src/extensions.js').catch(()=>({}));
test('read-only extension snapshots cannot mutate authoritative nested state',()=>{
 assert.equal(typeof m.ExtensionHost,'function');const world={treasury:100,cohorts:[{name:'Laborers',food:40}]};let calls=0;
 const host=new m.ExtensionHost({read:()=>world,dispatch:cmd=>{calls++;return {ok:false,code:'AUTHORITY'};}});
 let api;host.registerTrusted({id:'test.inspector',version:'1.0.0',apiVersion:1,name:'Inspector',setup:a=>{api=a;}});
 const view=api.snapshot();assert.throws(()=>view.cohorts[0].food=100,TypeError);assert.equal(world.cohorts[0].food,40);
 assert.deepEqual(api.command({type:'tax',rate:9}),{ok:false,code:'AUTHORITY'});assert.equal(calls,1);assert.equal(world.treasury,100);
});
test('declarative extension adds live statistics and a parcel overlay without executable content',()=>{
 assert.equal(typeof m.parseExtension,'function');const world={treasury:100,cohorts:[{name:'A',debt:30},{name:'B',debt:20}],map:{tiles:[{id:0,building:{progress:40}},{id:1,building:null}]}};
 const host=new m.ExtensionHost({read:()=>world,dispatch:()=>({ok:false})});
 const pack={id:'test.budget',name:'Budget lens',version:'1.0.0',apiVersion:1,panels:[{id:'accounts',title:'Accounts',description:'Public accounts',metrics:[{label:'Coins',path:'treasury'},{label:'Debt',path:'cohorts',aggregate:'sum',field:'debt'}]}],overlays:[{id:'works',label:'Work progress',path:'map.tiles',value:'building.progress',colors:[{upto:50,color:'#cc8844',label:'Underway'},{upto:100,color:'#558844',label:'Complete'}]}]};
 host.registerDeclarative(m.parseExtension(JSON.stringify(pack)));
 assert.deepEqual(host.panels()[0].metrics.map(x=>x.value),[100,50]);world.treasury=90;assert.equal(host.panels()[0].metrics[0].value,90);
 assert.equal(host.overlays()[0].cells[0].color,'#cc8844');assert.equal(host.overlays()[0].cells.length,1);
 const hostile=structuredClone(pack);hostile.panels[0].metrics[0].path='constructor.prototype';assert.throws(()=>m.parseExtension(JSON.stringify(hostile)),/path/);
 const code=structuredClone(pack);code.script='alert(1)';assert.throws(()=>m.parseExtension(JSON.stringify(code)),/schema/);
 host.remove(pack.id);assert.equal(host.panels().length,0);
});
test('failed trusted setup removes its subscriptions and rejects invalid identities',()=>{
 const host=new m.ExtensionHost({read:()=>({}),dispatch:()=>({ok:true})});let calls=0;
 assert.throws(()=>host.registerTrusted({id:undefined,name:'Invalid',version:'1.0.0',apiVersion:1,setup:()=>{}}),/metadata/);
 assert.throws(()=>host.registerTrusted({id:'test.broken',name:'Broken',version:'1.0.0',apiVersion:1,setup:api=>{api.subscribe(()=>calls++);throw new Error('broken');}}),/broken/);
 host.publish();assert.equal(calls,0);assert.equal(host.list().length,0);
});
test('extension panel HTML escapes labels and values instead of executing markup',async()=>{
 const ui=await import('../src/extension-ui.js').catch(()=>({}));assert.equal(typeof ui.renderExtensionPanels,'function');
 const html=ui.renderExtensionPanels({panels:()=>[{title:'<script>bad</script>',description:'<img src=x>',metrics:[{label:'<b>',value:'<svg onload=x>'}],table:null,chart:null}],list:()=>[],overlays:()=>[]});
 assert.ok(!html.includes('<script>'));assert.ok(!html.includes('<img'));assert.ok(html.includes('&lt;script&gt;'));
});
test('publishing with nobody subscribed does not even read the view',()=>{
 let reads=0,calls=0;const host=new m.ExtensionHost({read:()=>(reads++,{day:1}),dispatch:()=>({ok:true})});
 assert.deepEqual(host.publish(),[]);assert.equal(reads,0);
 host.registerTrusted({id:'test.listener',version:'1.0.0',apiVersion:1,name:'Listener',setup:api=>{api.subscribe(()=>calls++);}});reads=0;calls=0;
 assert.deepEqual(host.publish(),[]);assert.equal(reads,1);assert.equal(calls,1);
});
