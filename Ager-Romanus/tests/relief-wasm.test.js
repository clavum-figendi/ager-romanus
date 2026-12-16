import test from 'node:test';
import assert from 'node:assert/strict';
import {coastDistances,shadeRaster} from '../src/relief-kernel.js';
test('Rust coastline distances and final RGBA agree byte for byte with JS',()=>{
 for(const [w,h] of [[1,1],[1,21],[15,1],[97,63],[900,510]]){
  const seed=Float32Array.from({length:w*h},(_,i)=>i%73?1e9:0), d=seed.slice();
  assert.equal(coastDistances(d,w,h),true);
  coastDistances(seed,w,h,false);assert.deepEqual(d,seed);
  const heights=d.map((v,i)=>v?i%2048:-1);
  for(const fade of [true,false]){
   const a=new Uint8ClampedArray(4*d.length),b=a.slice(),args=[heights,w,h,4,43,.013,.024,1.4,fade];
   assert.equal(shadeRaster(a,...args),true);shadeRaster(b,...args,false);
   assert.ok(Buffer.from(a).equals(Buffer.from(b)));
  }
 }
});
