import test from 'node:test';
import assert from 'node:assert/strict';
import {foundingCeremony} from '../src/founding-ui.js';
test('changing the plot after drawing lots resets the existing button, not a missing element',async()=>{
 const listeners={},btn={dataset:{found:'lots'}},lots={scrollIntoView(){}};
 const dialog={setAttribute(){},addEventListener(k,f){listeners[k]=f;},showModal(){},close(){},remove(){},querySelector(q){
  if(q==='.found-lots')return lots;
  if(q==='.found-actions .cta')return btn;
  if(q==='[data-found="lots"]')return btn.dataset.found==='lots'?btn:null;
  return {value:q.includes('charter')?'citizen':q.includes('rite')?'terrain':q.includes('auspices')?'wait':'vale'};
 }};
 globalThis.document={createElement:()=>dialog,body:{append(){}}};
 try{
  const result=foundingCeremony(3),click=()=>listeners.click({target:{closest:()=>btn}});
  click();assert.equal(btn.dataset.found,'found');listeners.change();assert.equal(btn.dataset.found,'lots');
  click();click();assert.equal((await result).landscape,'vale');
 }finally{delete globalThis.document;}
});
