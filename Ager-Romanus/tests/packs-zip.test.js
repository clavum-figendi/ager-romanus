import test from 'node:test';import assert from 'node:assert/strict';
import * as packs from '../src/packs.js';
import {zipSync,strToU8,unzipSync,strFromU8} from 'fflate';
const pack={manifest:{id:'example.empty',version:'1.0.0',dependencies:{}},content:{}};
test('real ZIP packs round-trip without runtime code and preserve exact JSON',()=>{
 assert.equal(typeof packs.writeContentPack,'function');const bytes=packs.writeContentPack(pack);
 assert.deepEqual([...bytes.slice(0,4)],[80,75,3,4]);assert.deepEqual(packs.readContentPack(bytes),pack);
 const files=unzipSync(bytes);assert.deepEqual(Object.keys(files).sort(),['content.json','manifest.json']);assert.deepEqual(JSON.parse(strFromU8(files['manifest.json'])),pack.manifest);
});
test('ZIP parser rejects traversal, executables, oversized inflation, corruption, prototype keys and duplicate files before use',()=>{
 const encode=(manifest=pack.manifest,content=pack.content,extra={})=>zipSync({'manifest.json':strToU8(JSON.stringify(manifest)),'content.json':strToU8(JSON.stringify(content)),...extra});
 for(const name of ['../escape.json','/tmp/evil','run.js'])assert.throws(()=>packs.readContentPack(encode(undefined,undefined,{[name]:strToU8('evil')})),/ZIP/);
 const oversized=zipSync({'manifest.json':strToU8(JSON.stringify(pack.manifest)),'content.json':strToU8(' '.repeat(4*1024*1024+1))});assert.throws(()=>packs.readContentPack(oversized),/size limit/);
 const unsafe=zipSync({'manifest.json':strToU8(JSON.stringify(pack.manifest)),'content.json':strToU8('{"__proto__":{"polluted":true}}')});assert.throws(()=>packs.readContentPack(unsafe),/unsafe/);assert.equal({}.polluted,undefined);
 const damaged=encode();damaged[40]^=255;assert.throws(()=>packs.readContentPack(damaged),/ZIP/);
 const duplicate=encode();const view=new DataView(duplicate.buffer);for(let i=0;i<duplicate.length-12;i++)if(view.getUint32(i,true)===0x02014b50&&strFromU8(duplicate.subarray(i+46,i+58))==='content.json')duplicate.set(strToU8('manifest.jso'),i+46);
 assert.throws(()=>packs.readContentPack(duplicate),/ZIP/);
 const bomb=zipSync({'manifest.json':strToU8(JSON.stringify(pack.manifest)),'content.json':strToU8('{}'+' '.repeat(300000))});let crc=0xffffffff;for(const b of strToU8('{}')){crc^=b;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}crc=(crc^0xffffffff)>>>0;
 const bv=new DataView(bomb.buffer);for(let i=0;i<bomb.length-46;i++){const sig=bv.getUint32(i,true);if(sig===0x02014b50&&strFromU8(bomb.subarray(i+46,i+58))==='content.json'){bv.setUint32(i+24,2,true);bv.setUint32(i+16,crc,true);}if(sig===0x04034b50&&strFromU8(bomb.subarray(i+30,i+42))==='content.json'){bv.setUint32(i+22,2,true);bv.setUint32(i+14,crc,true);}}assert.throws(()=>packs.readContentPack(bomb),/inflated|length|CRC/);
 assert.throws(()=>packs.writeContentPack({...pack,script:'alert(1)'}),/fields/);
});
