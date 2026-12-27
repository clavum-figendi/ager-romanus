import bytes from './wasm/economy.js';
const data=Uint8Array.fromBase64?Uint8Array.fromBase64(bytes):Uint8Array.from(atob(bytes),c=>c.charCodeAt(0));
// Synchronous binding for the queue currently being sifted. The ordering
// key lives on the Wasm stack. Payloads stay attached to their JS records.
let queue;
const timeline={
 read_key(i,ptr){
  const e=queue[i],k=ptr>>>3;
  words[k]=e.day;words[k+1]=e.phase;words[k+2]=e.priority;words[k+3]=e.seq;
 },
 copy_event(from,to){queue[to]=queue[from];}
};
export const economy=new WebAssembly.Instance(new WebAssembly.Module(data),{timeline}).exports;
const words=new Float64Array(economy.memory.buffer);
function sift(heap,insert){
 const outer=queue,n=heap.length-1,last=heap[n];
 queue=heap;
 try{heap[economy.sift_event(n,insert)]=last;}
 finally{queue=outer;}
}
export function pushEvent(heap,event){
 heap.push(event);
 if(heap.length>1)sift(heap,true);
}
export function popEvent(heap){
 if(!heap.length)return null;
 const first=heap[0];
 if(heap.length>1)sift(heap,false);
 heap.pop();
 return first;
}
