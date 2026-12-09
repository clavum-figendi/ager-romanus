import test from 'node:test';import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';
const m=await import('../src/content-manager.js').catch(()=>({}));
class Store{data=null;async read(){return structuredClone(this.data);}async write(data){this.data=structuredClone(data);}}
test('installed ZIP mods activate through persistent isolated profiles with atomic dependency failures',async()=>{
 assert.equal(typeof m.ContentManager,'function');const store=new Store(),manager=new m.ContentManager(store);await manager.ready();
 const original=manager.content.hash;const patch=await manager.install(new Uint8Array(await readFile(new URL('../content/examples/efficient-clayworks.rmod',import.meta.url))));
 await assert.rejects(manager.enable(patch.key,true),/depend|missing/i);assert.equal(manager.content.hash,original);
 const base=await manager.install(new Uint8Array(await readFile(new URL('../content/examples/clayworks.rmod',import.meta.url))));await manager.enable(base.key,true);await manager.enable(patch.key,true);assert.notEqual(manager.content.hash,original);
 const hash=manager.content.hash;await manager.newProfile('Unmodified');assert.equal(manager.content.hash,original);await manager.switchProfile('default');assert.equal(manager.content.hash,hash);
 const restored=new m.ContentManager(store);await restored.ready();assert.equal(restored.content.hash,hash);assert.equal(restored.list().length,2);
});
