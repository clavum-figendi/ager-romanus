import test from 'node:test';
import assert from 'node:assert/strict';
import {ContentController} from '../src/content-ui.js';
import {EditorController} from '../src/world-editor-ui.js';
import {DEFAULT_CONTENT,resolveContent} from '../src/content.js';
import {immersiveContent} from '../src/immersive-campaign.js';
import {provincialContent} from '../src/provincial-scenario.js';
import {frontierContent} from '../src/frontier-cities.js';
import {expandedContent} from '../src/expansion.js';
import {createWorld,stateHash,validateWorld} from '../src/sim.js';
import {loadWorldPackage} from '../src/portable.js';
import {panelContent} from '../src/panels.js';
import {publicStock} from '../src/logistics.js';

function documentHarness(t){
 const listeners=new Map(),nodes=new Map();
 const element=()=>({value:'',dataset:{},children:[],textContent:'',setAttribute(){},append(...items){this.children.push(...items);for(const item of items)if(item.id)nodes.set('#'+item.id,item);},after(item){if(item.id)nodes.set('#'+item.id,item);},replaceChildren(){this.children=[];this.value='';},addEventListener(type,fn){this[type]=fn;},focus(){}});
 nodes.set('.start-options',element());nodes.set('#world-editor-map',{focus(){}});
 const document={body:element(),createElement:element,querySelector:key=>nodes.get(key),addEventListener(type,fn){const list=listeners.get(type)||[];list.push(fn);listeners.set(type,list);}};
 const old=Object.getOwnPropertyDescriptor(globalThis,'document');Object.defineProperty(globalThis,'document',{value:document,configurable:true});
 t.after(()=>old?Object.defineProperty(globalThis,'document',old):delete globalThis.document);
 return {document,nodes,dispatch(type,event){for(const fn of listeners.get(type)||[])fn(event);}};
}

test('content selection uses the immutable immersive catalogue without changing profiles or custom scenarios',async t=>{
 const dom=documentHarness(t),ui=new ContentController({notify(){},refreshPanel(){}});await ui.ready;
 const custom={...structuredClone(DEFAULT_CONTENT.scenarios.colony),id:'my-world',name:'<b>My world</b>'};
 ui.manager.content=resolveContent([{manifest:{id:'test.scenario',version:'1.0.0',dependencies:{}},content:{scenarios:{'my-world':custom}}}]);
 const raw=ui.manager.content,rawText=JSON.stringify(raw),stateText=JSON.stringify(ui.manager.state);
 assert.equal(ui.content,expandedContent(frontierContent(provincialContent(immersiveContent(raw)))));assert.equal(ui.content.scenarios.colony.initial.mapSize,64);
 assert.deepEqual(ui.content.scenarios['my-world'],custom);
 ui.syncScenarios();const select=dom.nodes.get('#scenario');
 assert.equal(select.children.find(o=>o.value==='colony').textContent,'Ostia · 240 BCE');
 assert.equal(ui.description.textContent,'');select.value='sicily-agyrium';ui.syncDescription();assert.match(ui.description.textContent,/partisan evidence/);
 select.value='my-world';ui.syncScenarios();assert.equal(select.value,'my-world');
 const html=ui.html(createWorld());assert.ok(html.includes('next campaign '+ui.content.hash));assert.match(html,/&lt;b&gt;My world&lt;\/b&gt;/);assert.doesNotMatch(html,/<b>My world<\/b>/);
 assert.equal(JSON.stringify(raw),rawText);assert.equal(JSON.stringify(ui.manager.state),stateText);assert.equal(raw.scenarios.colony.initial.mapSize,undefined);
});

test('pending content changes wait for readiness, run in order and recover after rejection',async t=>{
 const dom=documentHarness(t),notices=[],ui=new ContentController({notify:(...args)=>notices.push(args),refreshPanel(){}});await ui.ready;
 let ready,release;
 ui.ready=new Promise(resolve=>{ready=resolve;});
 const gate=new Promise(resolve=>{release=resolve;}),calls=[];
 const first=ui.perform(async()=>{calls.push('first');await gate;throw new Error('Pack rejected');});
 const second=ui.perform(()=>{calls.push('second');ui.manager.content=resolveContent();},'Second applied');
 assert.equal(ui.pending,second);await Promise.resolve();assert.equal(ui.busy,true);assert.deepEqual(calls,[]);
 ready();await Promise.resolve();await Promise.resolve();assert.deepEqual(calls,['first']);
 release();await first;await second;
 assert.deepEqual(calls,['first','second']);assert.deepEqual(notices,[['Pack rejected',true],['Second applied']]);assert.equal(ui.busy,false);
 assert.equal(ui.content,expandedContent(frontierContent(provincialContent(immersiveContent(ui.manager.content)))));assert.equal(dom.nodes.get('#scenario').children.find(o=>o.value==='colony').textContent,'Ostia · 240 BCE');
 assert.ok(ui.html(createWorld()).includes('next campaign '+ui.content.hash));
});

for(const size of [64,28])test(`${size}-tile editor reaches its outer parcel through UI, exports and plays without changing the campaign`,t=>{
 const dom=documentHarness(t),world=createWorld(240,size===64?{content:immersiveContent(DEFAULT_CONTENT)}:{}),original=stateHash(world),errors=[],downloads=[],starts=[];
 const ui=new EditorController({getWorld:()=>world,notify:(...args)=>errors.push(args),refresh(){},download:(...args)=>downloads.push(args),start:w=>starts.push(w)});
 let html=ui.html();assert.match(html,new RegExp(`viewBox="0 0 ${size*20} ${size*20}"`));
 const tileIDs=[...html.matchAll(/data-editor-tile="(\d+)"/g)].map(match=>Number(match[1]));
 assert.deepEqual(tileIDs,Array.from({length:size*size},(_,id)=>id));
 assert.ok(html.includes(`aria-rowcount="${size}" aria-colcount="${size}"`));
 const last=size*size-1;ui.selected=last-1;
 const key=key=>dom.dispatch('keydown',{target:{id:'world-editor-map'},key,preventDefault(){}});
 key('ArrowRight');assert.equal(ui.selected,last);key('ArrowRight');assert.equal(ui.selected,last);key('ArrowDown');assert.equal(ui.selected,last);
 key('ArrowUp');assert.equal(ui.selected,last-size);key('ArrowDown');assert.equal(ui.selected,last);
 dom.dispatch('change',{target:{dataset:{editorBrush:'terrain'},value:'forest'}});key('Enter');
 assert.equal(ui.draft.preview.map.tiles[last].terrain,'forest');assert.equal(ui.draft.scenario.initial.parcels.at(-1).tile,last);
 html=ui.html();assert.match(html,new RegExp(`Selected ${size-1}, ${size-1}:`));assert.ok(html.includes(`/${size===64?4096:128} customized parcels`));
 const action=name=>dom.dispatch('click',{target:{closest:selector=>selector==='[data-editor-action]'?{dataset:{editorAction:name}}:null}});
 action('export');assert.equal(downloads.length,1);assert.equal(downloads[0][1],'Authored-world.rworld');const restored=loadWorldPackage(downloads[0][0]);assert.equal(restored.map.tiles[last].terrain,'forest');assert.equal(validateWorld(restored),true);
 action('play');assert.equal(starts.length,1);assert.equal(starts[0].map.tiles[last].terrain,'forest');assert.equal(starts[0].map.width,size);assert.equal(stateHash(world),original);assert.deepEqual(errors,[]);
 action('undo');assert.equal(ui.draft.scenario.initial.parcels?.some(p=>p.tile===last)||false,false);
 ui.selected=0;key('ArrowLeft');key('ArrowUp');assert.equal(ui.selected,0);
});

test('resource illustrations and landscape meters report actual stocks and deposits, keeping advanced controls accessible',()=>{
 const world=createWorld(240,{content:immersiveContent(DEFAULT_CONTENT)}),before=stateHash(world),html=panelContent(world,'resources');
 for(const id of ['timber','stone','ore']){
  const deposits=world.logistics.deposits.filter(d=>d.commodity===id),remaining=deposits.reduce((s,d)=>s+d.remaining,0),capacity=deposits.reduce((s,d)=>s+d.capacity,0);
  assert.ok(html.includes(`data-resource="${id}"`));assert.ok(html.includes(`aria-valuenow="${remaining}" aria-valuemax="${capacity}"`));assert.ok(html.includes(`data-public-stock="${publicStock(world,id)}"`));
 }
 for(const control of ['data-logistics-command="crop"','data-logistics-command="trade"','data-policy="conserve"','data-tool="quarry"'])assert.ok(html.includes(control));
 assert.equal(stateHash(world),before);
});

test('normal panel prose keeps play and data ownership clear without historical boilerplate',()=>{
 const world=createWorld();
 for(const name of ['economy','people','council','credits','howto']){
  const html=panelContent(world,name);
  assert.doesNotMatch(html,/historical opinion poll|modern analytical view|Not reconstructed Roman music|perfect historical reconstruction|historical fidelity limits|household-group totals, not individual balances/);
 }
 const diagnostics=panelContent(world,'diagnostics',{hash:'<img src=x>'});
 assert.ok(diagnostics.includes('data-action="step"'));assert.match(diagnostics,/&lt;img src=x&gt;/);
 assert.match(panelContent(world,'economy'),/private|families|estates/i);
});
