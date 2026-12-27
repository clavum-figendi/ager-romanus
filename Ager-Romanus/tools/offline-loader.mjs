import {inflateSync} from '../vendor/fflate.js';
import {unpack} from './compact-blocks.mjs';

// Keep media and the optional simulation core lazy. Only the game code
// needs to be expanded at startup. Preserve synchronous script ordering.
function bytes(block){
 return unpack(block.textContent,Number(block.dataset.bytes));
}
for(const block of document.querySelectorAll('script[data-bytes][data-mime]')){
 block.readBytes=()=>bytes(block);
 block.readBase64=()=>{
  const data=bytes(block);
  let binary='';
  for(let i=0;i<data.length;i+=16384)
   binary+=String.fromCharCode(...data.subarray(i,i+16384));
  return btoa(binary);
 };
}
const core=document.getElementById('ager-wasm-core');
if(core)core.readCore=()=>inflateSync(bytes(core));
for(const id of ['ager-background','ager-sculpt']){
 const worker=document.getElementById(id);
 if(worker)worker.readText=()=>new TextDecoder().decode(inflateSync(bytes(worker)));
}
const block=document.getElementById('ager-js');
const script=document.createElement('script');
script.textContent=new TextDecoder().decode(inflateSync(bytes(block)));
block.remove();
document.head.append(script);
script.remove();
