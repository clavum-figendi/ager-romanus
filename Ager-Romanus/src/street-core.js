// Shared within each realm. The character worker needs no town or media imports.
import {inflateSync} from 'fflate';
import bytes from './wasm/street.js';

let wasm;
export function streetCore(){
  if(!wasm){
    const data=Uint8Array.fromBase64?Uint8Array.fromBase64(bytes):Uint8Array.from(atob(bytes),c=>c.charCodeAt(0));
    wasm=new WebAssembly.Instance(new WebAssembly.Module(inflateSync(data))).exports;
  }
  return wasm;
}
