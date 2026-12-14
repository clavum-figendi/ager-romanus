import test from 'node:test';
import assert from 'node:assert/strict';
import {pack,unpack} from '../tools/compact-blocks.mjs';
import {mediaBlocks} from '../tools/lean-media.mjs';

test('packed blocks preserve every byte and residual bit count in raw HTML',()=>{
 for(const size of [...Array(40).keys(),256,65537]){
  const bytes=Uint8Array.from({length:size},(_,i)=>i*37);
  const text=pack(bytes);
  assert.doesNotMatch(text,/[<"\\\s]/);
  assert.equal(text.length,2*Math.ceil(size*8/13));
  assert.deepEqual(unpack(text,size),bytes);
 }
 assert.throws(()=>unpack('!!',16));
 assert.throws(()=>unpack('<<',1));
});

test('compact media keeps provenance and reconstructs the original data URL bytes',()=>{
 const bytes=Buffer.from(Array.from({length:1000},(_,i)=>i%256));
 const item={id:'test',mime:'audio/ogg',base64:bytes.toString('base64'),bytes:bytes.length,uses:['music']};
 const media=new Map([[item.id,item]]);
 const html=mediaBlocks(media,true);
 const [,size,data]=html.match(/data-bytes="(\d+)" data-mime="audio\/ogg">([^<]*)/);
 assert.deepEqual(Buffer.from(unpack(data,Number(size))),bytes);
 assert.equal(html.slice(html.indexOf('application/json')),mediaBlocks(media).slice(mediaBlocks(media).indexOf('application/json')));
});
