import test from 'node:test';
import assert from 'node:assert/strict';
import {RemoteSession} from '../src/network-client.js';
import {createWorld} from '../src/sim.js';
import {VERSION,CONTENT_HASH} from '../src/content.js';
const compatibility={protocol:1,version:VERSION,contentHash:CONTENT_HASH},key='ager-romanus.remote-session',url='http://127.0.0.1:4174';
const view=()=>({ok:true,...compatibility,own:{slot:0,host:true,city:createWorld(),routine:{ration:false,conserve:false}},region:{day:0,paused:true,speed:1,host:0,administrations:[{id:0,name:'A',occupied:true},{id:1,name:'B',occupied:true}],routes:[{id:0,endpoints:[0,1]}],contracts:[]}});
const response=data=>({ok:true,text:async()=>JSON.stringify(data)});
function globals(t,values){for(const [key,value]of Object.entries(values)){const old=Object.getOwnPropertyDescriptor(globalThis,key);Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);}}
function store(){const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};}
function gate(){let release,reached;const pending=new Promise(r=>release=r),requested=new Promise(r=>reached=r);return {release,requested,wait:async()=>{reached();await pending;}};}
for(const operation of ['join','reconnect'])for(const delayedPath of operation==='join'?['/hello','/join','/state']:['/hello','/reconnect'])test(`disconnect cancels ${operation} delayed at ${delayedPath} without storage/view/token commits`,async t=>{
 const storage=store(),saved=JSON.stringify({url,token:'0'.repeat(64)}),delay=gate(),calls=[];
 if(operation==='reconnect')storage.setItem(key,saved);
 globals(t,{sessionStorage:storage,fetch:async target=>{const path=new URL(target).pathname;calls.push(path);if(path===delayedPath)await delay.wait();return response(path==='/hello'?{ok:true,...compatibility}:path==='/join'?{ok:true,token:'1'.repeat(64)}:view());}});
 const remote=new RemoteSession(),attempt=operation==='join'?remote.join(url,'A'):remote.reconnect();
 await delay.requested;remote.disconnect();delay.release();await attempt.catch(()=>{});
 assert.equal(remote.view,null);assert.equal(remote.token,'');assert.equal(remote.joining,false);
 assert.equal(storage.getItem(key),operation==='reconnect'?saved:null,'cancelled attempts must not replace persisted session');
 if(delayedPath==='/hello')assert.deepEqual(calls,['/hello'],'cancelled handshake must not claim a slot');
});
test('same-token reconnect invalidates an older refresh',async t=>{
 const storage=store();storage.setItem(key,JSON.stringify({url,token:'0'.repeat(64)}));const delay=gate();let delayState=false;
 globals(t,{sessionStorage:storage,fetch:async target=>{const path=new URL(target).pathname;if(path==='/state'&&delayState)await delay.wait();return response(path==='/hello'?{ok:true,...compatibility}:view());}});
 const remote=new RemoteSession();await remote.reconnect();delayState=true;
 const pending=remote.refresh();await delay.requested;remote.disconnect();const current=await remote.reconnect();delay.release();
 await assert.rejects(pending,/disconnected|cancelled/);assert.equal(remote.view,current);
});
test('an older attempt cannot clear the newer attempt joining guard',async t=>{
 const storage=store(),old=gate(),current=gate();let hello=0;
 globals(t,{sessionStorage:storage,fetch:async target=>{const path=new URL(target).pathname;if(path==='/hello')await (++hello===1?old:current).wait();return response(path==='/hello'?{ok:true,...compatibility}:path==='/join'?{ok:true,token:'1'.repeat(64)}:view());}});
 const remote=new RemoteSession(),first=remote.join(url,'Old');await old.requested;remote.disconnect();const second=remote.join(url,'New');await current.requested;
 old.release();await first.catch(()=>{});assert.equal(remote.joining,true);current.release();await second;assert.ok(remote.view);assert.equal(remote.joining,false);
});
