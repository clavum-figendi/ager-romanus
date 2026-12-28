import {inflateSync} from '../vendor/fflate.js';
import {unpack} from './compact-blocks.mjs';

// Keep media and the optional simulation core lazy. Only the game code
// needs to be expanded at startup. Preserve synchronous script ordering.
function bytes(block){
 return unpack(block.textContent,Number(block.dataset.bytes));
}
// Supply the exact destination. Estimating from compressed size can involve
// several copies of the entire program, especially after taking the art out.
function expand(block){
 const out=new Uint8Array(Number(block.dataset.expanded));
 return inflateSync(bytes(block),{out});
}
for(const block of document.querySelectorAll('script[data-bytes][data-mime]')){
 block.readBytes=()=>bytes(block);
 block.readBase64=()=>{
  const data=bytes(block);
  if(data.toBase64)return data.toBase64();
  let binary='';
  for(let i=0;i<data.length;i+=16384)
   binary+=String.fromCharCode(...data.subarray(i,i+16384));
  return btoa(binary);
 };
}
const core=document.getElementById('ager-wasm-core');
if(core)core.readCore=()=>expand(core);
for(const id of ['ager-background','ager-sculpt']){
 const worker=document.getElementById(id);
 if(worker)worker.readText=()=>new TextDecoder().decode(expand(worker));
}
const block=document.getElementById('ager-js');
const script=document.createElement('script');
script.textContent=new TextDecoder().decode(expand(block));
block.remove();
document.head.append(script);
script.remove();
