// The engines written in Rust (rust/ager-core) travel deflated inside the script, so that one file plays without a network.
import { inflateSync } from 'fflate';

export const bytesOf = text => Uint8Array.fromBase64?.(text) ?? Uint8Array.from(atob(text), c => c.charCodeAt(0));
export const moduleOf = text => new WebAssembly.Module(inflateSync(bytesOf(text)));
export const engineOf = (text, imports) => new WebAssembly.Instance(moduleOf(text), imports).exports;
