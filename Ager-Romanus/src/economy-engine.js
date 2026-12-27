import bytes from './wasm/economy.js';
const data=Uint8Array.fromBase64?Uint8Array.fromBase64(bytes):Uint8Array.from(atob(bytes),c=>c.charCodeAt(0));
export const economy=new WebAssembly.Instance(new WebAssembly.Module(data)).exports;
