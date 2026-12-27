// Transfer only visible, already escaped fields. A length prefix keeps custom
// content independent of separators. No credentials cross this boundary.
import bytes from './wasm/panel.js';
let module, last;
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{ignoreBOM:true});
export const renderNetwork=(online,values)=>render(+online,values);
export const renderTrade=values=>render(2,values);
export const renderPrices=values=>render(3,values);
export const renderWater=values=>render(4,values);
function render(mode,values){
 module??=new WebAssembly.Module(Uint8Array.fromBase64?Uint8Array.fromBase64(bytes):Uint8Array.from(atob(bytes),c=>c.charCodeAt(0)));
 let x=last?.deref();
 if(!x){x=new WebAssembly.Instance(module).exports;last=new WeakRef(x);}
 const fields=values.map(v=>typeof v==='boolean'?String(+v):String(v));
 const capacity=fields.reduce((n,v)=>n+4+3*v.length,0);
 const ptr=x.fields(capacity),data=new Uint8Array(x.memory.buffer,ptr,capacity);
 const lengths=new DataView(data.buffer,ptr,capacity);
 let offset=0;
 for(const value of fields){
  const {written}=encoder.encodeInto(value,data.subarray(offset+4));
  lengths.setUint32(offset,written,true);
  offset+=4+written;
 }
 const output=x.render(mode,offset);
 return decoder.decode(new Uint8Array(x.memory.buffer,output,x.html_size()));
}
